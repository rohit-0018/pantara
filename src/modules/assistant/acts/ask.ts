// assistant.ask — SPEC §The assistant · 1, 2, 4, 5, 6, 8, 9, 10, 11, U1–U6. Metered; sources on every answer; thin record → refusal.
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { tx as runTx } from "@/core/db/client";
import { engine, metered } from "@/core/ports/engine";
import { NO_ANSWER } from "@/core/engine/claude";
import { isHelpQuestion, isCutQuestion, isDraftQuestion, draftBrief, answerByRules } from "@/core/engine/answer-rules";
import { TOOLS, toolByName, draftJobFor, type ToolResult, type Source } from "../tools";

/** How long one question may take, model and lookups together, before it is stopped, said plainly and not charged (25 T-18). A cut runs
 *  the Studio's own act, which allows a model cut longer. A test may shorten them. */
export const ASK_LIMITS = { answer: 45_000, cut: 100_000 };
/** Sources once per row, in the order first read. */
export const unique = (sources: Source[]) => sources.filter((s, i) => sources.findIndex((x) => x.table === s.table && x.id === s.id) === i);

const WRITES = new Set(["draft_job", "cut_objective"]); // text from other companies reaches the model through search and company; it must not be able to spend or write
import { AskInput } from "../schema";
import type { ChartData } from "@/core/agent/turns";

/** The charts this answer's reads drew (design/09 §Charts), each once, at most three: built from the rows read, never from the model's words. */
export const chartsOf = (read: (ToolResult | null)[]): ChartData[] => read.flatMap((r) => r?.chart && !r.thin ? [r.chart] : [])
  .filter((c, i, all) => all.findIndex((x) => JSON.stringify(x) === JSON.stringify(c)) === i).slice(0, 3);

/** Per kind of row, the most any read counted, for the working panel. */
export const countedOf = (read: (ToolResult | null)[]) => [...read.reduce((m, r) => (r?.counted ? m.set(r.counted.table, Math.max(m.get(r.counted.table) ?? 0, r.counted.n)) : m), new Map<string, number>())]
  .map(([table, n]) => ({ type: "read" as const, table, n }));

/** "Answered: <the answer's first sentence, markdown stripped>", short enough for the status line; the whole answer is in the thread. */
export function statusLine(text: string): string {
  const heading = (l: string) => /^\s*#+\s/.test(l) || /^\s*\*\*[^*]+\*\*:?\s*$/.test(l); // a heading says what follows, not the answer
  const strip = (l: string) => l.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*\*|__|`/g, "").replace(/^\s*(?:#+|[-*•]|\d+\.)\s+/, "").trim();
  const raw = text.split("\n").filter((l) => l.trim());
  const lines = raw.map(strip).filter(Boolean);
  const body = raw.filter((l) => !heading(l)).map(strip).filter(Boolean);
  const lead = body[0] ?? lines[0] ?? "";
  let first = (lead.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? lead).trim();
  if (!first) return "Answered; see the thread.";
  if (first.length > 140) first = `${first.slice(0, 139).replace(/\s+\S*$/, "")}…`;
  else if (!/[.!?…]$/.test(first)) first = `${first.replace(/:$/, "")}.`;
  return `Answered: ${first}${first === lines.join(" ") ? "" : " The rest is in the thread."}`;
}

/** A reply that says it cannot answer is no answer, whichever engine wrote it, so it is refused and costs nothing (tester on live 2026-12-12:
 *  "I can't answer that" took 1 credit, since a lookup had returned rows). The model marks one with NO_ANSWER (engine/claude.ts); a reply
 *  whose first sentence says so in words is caught too, kept tight to "I can't answer / tell / help with / say" and "I don't have the data"
 *  so an answer that merely mentions something it cannot find is still an answer. Gives the reason to show, or null for an answer. */
const CANNOT = /^(?:sorry[,.]?\s*|unfortunately,?\s*)?I\s*(?:can(?:no|['’]|\s+no)t|am unable to|['’]m unable to|am not able to|['’]m not able to)\s+(?:answer|tell you|help (?:you )?with|say)\b|^(?:sorry[,.]?\s*)?I\s*(?:do not|don['’]t) have (?:the |any |enough )?(?:data|information|records?|access)\b/i;
export function cannotAnswer(text: string): string | null {
  const t = text.trim();
  if (t.startsWith(NO_ANSWER)) return t.slice(NO_ANSWER.length).trim() || "I cannot answer that from the record.";
  const first = t.replace(/^[*_#>\s]+/, "");
  return CANNOT.test(first) ? t : null;
}

export const ask = defineAct({
  name: "assistant.ask",
  input: AskInput,
  requires: "company",
  rate: { gate: "assistant.ask", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    let threadId = input.threadId ?? null;
    let screen = input.screen ?? null;
    if (threadId) {
      const t = await tx.selectFrom("assistant_threads").select(["id", "screen"]).where("id", "=", threadId).where("company_id", "=", actor.companyId!).where("person_id", "=", actor.personId).executeTakeFirst();
      if (!t) throw new Refused("No such conversation.", "not-found");
      screen = screen ?? t.screen; // a follow-up stays about the screen the conversation started from
    }
    // the last twenty turns, each answer with the rows it read, so the model knows its earlier figures came from lookups (25 T-17)
    const history = threadId ? (await tx.selectFrom("assistant_turns").select(["role", "body", "sources", "created_at"]).where("thread_id", "=", threadId).orderBy("created_at", "desc").orderBy("id", "desc").limit(20).execute()).reverse() : [];
    const eng = await engine();
    // the wrapper meters outside this transaction: a refusal below still keeps the engine_calls row and refunds the credits
    // a question about the screen is help, not the record: no credit_prices row for "help", so it costs nothing
    const kind = isHelpQuestion(input.question, screen) ? "help" : isCutQuestion(input.question) ? "cut" : isDraftQuestion(input.question) ? "draft" : "answer";
    // a cut is a write the model is never allowed: the member's own phrasing goes straight to the Studio through the rules, whichever engine answers (QA row 34)
    // a draft is a write too: the member's description goes to the engine's drafter (the model's structured output, or the rules) and
    // is saved through the posting form's draft act; no tool call of the model's can reach it (SPEC §The assistant · 7)
    const answer: typeof eng.answer = kind === "cut" ? answerByRules : kind === "draft" ? (req) => draftJobFor(draftBrief(input.question), actor, req.signal) : eng.answer;
    const read: (ToolResult | null)[] = [];
    const limit = kind === "cut" ? ASK_LIMITS.cut : ASK_LIMITS.answer;
    const m = await metered({ companyId: actor.companyId!, personId: actor.personId }, kind, { q: input.question, screen, adapter: kind === "cut" ? "rules" : eng.name }, async (signal) => {
      const r = await answer({
        question: input.question, screen, history: history.map((h) => ({ role: h.role as "member" | "assistant", body: h.body, ...(h.role === "assistant" ? { sources: (h.sources ?? []) as Source[] } : {}) })), signal,
        tools: TOOLS.filter((t) => !WRITES.has(t.name)).map((t) => ({ name: t.name, description: t.description, input_schema: t.input_schema })), // the model reads; writes (a draft, a cut) answer only to the member's own phrasing
        call: async (name, args) => { const t = toolByName(name); const out = t ? await t.run(args, actor) : null; read.push(out); return out; },
      });
      // decided inside the meter, so a refusal is refunded (SPEC §Assistant · 4, U6): an "answer" with nothing behind it, or one drawn only
      // from records too thin to say anything ("too thin… I won't estimate" from one or two rows), is a refusal and costs nothing
      if (r.outcome !== "answered") return r;
      // an answer with no words is no answer: never kept as an empty bubble, never charged (status report 2026-12-11, B02)
      if (!r.text.trim()) return { outcome: "refused" as const, reason: "I read your record but no answer was written. Ask again.", usage: r.usage };
      if (r.sources.length === 0) return { outcome: "refused" as const, reason: "The record is too thin to answer that.", usage: r.usage };
      const no = cannotAnswer(r.text); // "I can't answer that" after a lookup is still no answer: not charged (tester 2026-12-12)
      if (no) return { outcome: "refused" as const, reason: no, usage: r.usage };
      if (read.length > 0 && read.every((x) => !x || x.thin)) return { outcome: "refused" as const, reason: r.text || "The record is too thin to answer that.", usage: r.usage };
      return r;
    }, limit);
    const result = m.result;
    const isNew = !threadId;
    const id = threadId ?? uuidv7();
    /** The question and what was said back, kept in the conversation: an answer in this transaction, a refusal after it rolls back. */
    const keep = async (t: typeof tx, body: string, sources: Source[], credits: number, charts: ChartData[] = [], counted: ReturnType<typeof countedOf> = []) => {
      if (isNew) await t.insertInto("assistant_threads").values({ id, company_id: actor.companyId!, person_id: actor.personId, title: input.question.slice(0, 80), screen }).execute();
      const at = Date.now(); // the answer is stamped after its question: in one transaction both would read the same now(), and the order of a pair would be a coin toss
      await t.insertInto("assistant_turns").values([
        { id: uuidv7(), thread_id: id, role: "member", body: input.question, created_at: new Date(at) },
        { id: uuidv7(), thread_id: id, role: "assistant", body, sources: JSON.stringify(sources), parts: charts.length || counted.length ? JSON.stringify([...charts.map((chart) => ({ type: "chart", chart })), ...counted]) : null, engine_call_id: m.callId, credits, created_at: new Date(at + 1) },
      ]).execute();
    };
    if (result.outcome !== "answered") {
      // every reply shown is kept in the conversation, a refusal too, and a refusal is never charged: the metered wrapper refunded it. Two
      // replies were shown and lost on reload, because a refusal (a thin record, a job the asker may not see) rolled the whole act back (25 T-18)
      const timedOut = (result as { outcome: string; reason?: string }).reason === "timeout" && (result as { outcome: string }).outcome === "error";
      const said = result.outcome === "refused" ? result.reason : timedOut ? `No answer came within ${Math.max(1, Math.round(limit / 1000))} seconds, so I stopped.` : "No answer was reached, and nothing was made up.";
      const free = m.price > 0 ? " No credit was taken." : "";
      const again = result.outcome === "refused" ? "" : " Try again, or ask something narrower.";
      throw new Refused(`${said}${free}${again}`, timedOut ? "timeout" : "cannot-answer", { afterRollback: () => runTx((t) => keep(t, `${said}${free}${again}`, [], 0)), href: `/assistant/${id}` });
    }
    threadId = id;
    const sources = unique(result.sources); // one chip per row, however many tool calls read it (25 T-17)
    const charts = chartsOf(read);
    await keep(tx, result.text, sources, m.credits, charts, countedOf(read));
    await emit({ name: "assistant.answered", subjectType: "assistant_thread", subjectId: threadId, data: { adapter: eng.name, sources: sources.length, credits: m.credits } });
    // the status line is plain text (ActForm prints it as is): one short line, the answer's markdown rendered only in the thread (verify-CD D-SHOULD-7)
    return did(`${statusLine(result.text)}${m.credits ? ` (${m.credits} credit${m.credits === 1 ? "" : "s"}; ${m.balance} left)` : ""}`, { href: `/assistant/${threadId}`, shows: { threadId, sources, text: result.text, charts } });
  },
});
