// assistant.ask — SPEC §The assistant · 1, 2, 4, 5, 6, 8, 9, 10, 11, U1–U6. Metered; sources on every answer; thin record → refusal.
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { engine, metered } from "@/core/ports/engine";
import { isHelpQuestion, isCutQuestion, isDraftQuestion, draftBrief, answerByRules } from "@/core/engine/answer-rules";
import { TOOLS, toolByName, draftJobFor, type ToolResult } from "../tools";

const WRITES = new Set(["draft_job", "cut_objective"]); // text from other companies reaches the model through search and company; it must not be able to spend or write
import { AskInput } from "../schema";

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
    const history = threadId ? await tx.selectFrom("assistant_turns").select(["role", "body"]).where("thread_id", "=", threadId).orderBy("created_at").limit(20).execute() : [];
    const eng = await engine();
    // the wrapper meters outside this transaction: a refusal below still keeps the engine_calls row and refunds the credits
    // a question about the screen is help, not the record: no credit_prices row for "help", so it costs nothing
    const kind = isHelpQuestion(input.question, screen) ? "help" : isCutQuestion(input.question) ? "cut" : isDraftQuestion(input.question) ? "draft" : "answer";
    // a cut is a write the model is never allowed: the member's own phrasing goes straight to the Studio through the rules, whichever engine answers (QA row 34)
    // a draft is a write too: the member's description goes to the engine's drafter (the model's structured output, or the rules) and
    // is saved through the posting form's draft act; no tool call of the model's can reach it (SPEC §The assistant · 7)
    const answer: typeof eng.answer = kind === "cut" ? answerByRules : kind === "draft" ? (req) => draftJobFor(draftBrief(input.question), actor, req.signal) : eng.answer;
    const read: (ToolResult | null)[] = [];
    const m = await metered({ companyId: actor.companyId!, personId: actor.personId }, kind, { q: input.question, screen, adapter: kind === "cut" ? "rules" : eng.name }, async (signal) => {
      const r = await answer({
        question: input.question, screen, history: history.map((h) => ({ role: h.role as "member" | "assistant", body: h.body })), signal,
        tools: TOOLS.filter((t) => !WRITES.has(t.name)).map((t) => ({ name: t.name, description: t.description, input_schema: t.input_schema })), // the model reads; writes (a draft, a cut) answer only to the member's own phrasing
        call: async (name, args) => { const t = toolByName(name); const out = t ? await t.run(args, actor) : null; read.push(out); return out; },
      });
      // decided inside the meter, so a refusal is refunded (SPEC §Assistant · 4, U6): an "answer" with nothing behind it, or one drawn only
      // from records too thin to say anything ("too thin… I won't estimate" from one or two rows), is a refusal and costs nothing
      if (r.outcome !== "answered") return r;
      if (r.sources.length === 0) return { outcome: "refused" as const, reason: "The record is too thin to answer that.", usage: r.usage };
      if (read.length > 0 && read.every((x) => !x || x.thin)) return { outcome: "refused" as const, reason: r.text || "The record is too thin to answer that.", usage: r.usage };
      return r;
    });
    const result = m.result;
    if (result.outcome !== "answered") throw new Refused(result.outcome === "refused" ? result.reason : "No answer was reached, and nothing was made up. Try again or ask it differently.", "cannot-answer");
    if (!threadId) {
      threadId = uuidv7();
      await tx.insertInto("assistant_threads").values({ id: threadId, company_id: actor.companyId!, person_id: actor.personId, title: input.question.slice(0, 80), screen }).execute();
    }
    await tx.insertInto("assistant_turns").values([
      { id: uuidv7(), thread_id: threadId, role: "member", body: input.question },
      { id: uuidv7(), thread_id: threadId, role: "assistant", body: result.text, sources: JSON.stringify(result.sources), engine_call_id: m.callId, credits: m.credits },
    ]).execute();
    await emit({ name: "assistant.answered", subjectType: "assistant_thread", subjectId: threadId, data: { adapter: eng.name, sources: result.sources.length, credits: m.credits } });
    // the status line is plain text (ActForm prints it as is): one short line, the answer's markdown rendered only in the thread (verify-CD D-SHOULD-7)
    return did(`${statusLine(result.text)}${m.credits ? ` (${m.credits} credit${m.credits === 1 ? "" : "s"}; ${m.balance} left)` : ""}`, { href: `/assistant/${threadId}`, shows: { threadId, sources: result.sources, text: result.text } });
  },
});
