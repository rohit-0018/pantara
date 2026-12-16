// The brief a cut reads: every question asked and the member's own answer, read back from the stored turns, never the model's rewording (QA 2026-11-14).
import type { BriefItem } from "@/core/ports/engine";
import { ALL_OF_THESE, DONT_KNOW, DONT_KNOW_SAID, SKIP_ASK, SKIP_BEFORE, RECOMMENDED } from "./ask";

export type BriefTurn = { role: string; body: string; parts?: unknown };
const Q_MAX = 300, A_MAX = 1000, ITEMS_MAX = 40;
const fit = (s: string, n: number) => { if (s.length <= n) return s; const c = s.slice(0, n + 1); const i = c.lastIndexOf(" "); return (i > n * 0.6 ? c.slice(0, i) : s.slice(0, n)).trimEnd(); };
const UNKNOWN = /^i (?:don['’]?t|do not) know[.!]?$/i;
const ATTACHED = /\n\n\(Attached to this message(?:, read once and not kept)?: [^\n]*\)$/; // core/documents attachedLine

/** Where a question's own words open an answer: at the start of the message or straight after the gap that closes the answer before (a
 *  blank line since 2026-11-25, "; " before it; both two characters). */
function opens(message: string, q: string, from: number): number {
  for (let i = message.indexOf(q, from); i >= 0; i = message.indexOf(q, i + 1)) if (i === 0 || message.slice(i - 2, i) === "; " || message.slice(i - 2, i) === "\n\n") return i;
  return -1;
}

/** The options shown and not in the answer: what the member declined, so the cut adds no job for them unasked (QA 2026-11-14). */
function declined(x: { options?: string[] }, a: string): string[] | undefined {
  if (/^all of these\b/i.test(a)) return undefined;
  const not = (x.options ?? []).map((o) => (o.endsWith(RECOMMENDED) ? o.slice(0, -RECOMMENDED.length) : o)).filter((o) => o !== ALL_OF_THESE && o !== DONT_KNOW && !a.toLowerCase().includes(o.toLowerCase())).slice(0, 8); // the mark on a recommended option is not part of its words
  return not.length ? not : undefined;
}

/** One asked round and the member's next message, split on the questions' own words: an option may hold commas and semicolons. */
export function roundBrief(questions: { q: string; options?: string[] }[], message: string): BriefItem[] {
  const qs = questions.map((x) => x.q.trim()).filter(Boolean); const said = message.replace(ATTACHED, "").trim();
  if (!qs.length) return [];
  if (said === SKIP_ASK || said === SKIP_BEFORE) return qs.map((q) => ({ q: fit(q, Q_MAX), a: "", state: "skipped" as const }));
  const at: number[] = []; let from = 0;
  for (const q of qs) { const i = opens(said, q, from); at.push(i); if (i >= 0) from = i + q.length; }
  if (at.every((i) => i < 0)) return [{ q: fit(`Reply to: ${qs.join(" / ")}`, Q_MAX), a: fit(said, A_MAX), state: "answered" }];
  return qs.map((q, k): BriefItem => {
    if (at[k]! < 0) return { q: fit(q, Q_MAX), a: "", state: "skipped" };
    const next = at.slice(k + 1).find((i) => i >= 0);
    const a = (next === undefined ? said.slice(at[k]! + q.length) : said.slice(at[k]! + q.length, next - 2)).trim();
    if (!a) return { q: fit(q, Q_MAX), a: "", state: "skipped" };
    if (a === DONT_KNOW_SAID || UNKNOWN.test(a)) return { q: fit(q, Q_MAX), a: DONT_KNOW, state: "unknown" };
    const off = declined(questions.find((x) => x.q.trim() === q) ?? {}, a);
    return { q: fit(q, Q_MAX), a: fit(a, A_MAX), state: "answered", ...(off && { offered: off }) };
  });
}

/** The questions an assistant turn asked: its `ask` part, or for an older turn kept without parts the "Asked: a / b" line of its body. */
function askedIn(t: BriefTurn): { q: string; options?: string[] }[] | null {
  const ask = Array.isArray(t.parts) ? (t.parts as { type?: string; questions?: { q?: unknown; options?: unknown }[] }[]).find((p) => p?.type === "ask") : null;
  if (ask) return (ask.questions ?? []).map((x) => ({ q: String(x?.q ?? ""), ...(Array.isArray(x?.options) && { options: x.options.map(String) }) }));
  const line = Array.isArray(t.parts) ? null : /^Asked: (.+)$/m.exec(t.body)?.[1];
  return line ? line.split(" / ").map((q) => ({ q })) : null;
}
const cutMade = (t: BriefTurn) => Array.isArray(t.parts) && (t.parts as { type?: string; act?: string; ok?: boolean }[]).some((p) => p?.type === "did" && p.ok && p.act === "studio.decompose");

/** The brief from a conversation's turns, oldest first, since its last cut; `current` answers a last round the turns do not hold yet. */
export function briefOf(turns: BriefTurn[], current?: string): BriefItem[] {
  let items: BriefItem[] = []; let open: { q: string; options?: string[] }[] | null = null;
  for (const t of turns) {
    if (t.role !== "member") { if (cutMade(t)) items = []; open = askedIn(t); continue; }
    if (open) items.push(...roundBrief(open, t.body));
    open = null;
  }
  if (open && current) items.push(...roundBrief(open, current));
  return items.slice(-ITEMS_MAX);
}

/** The most questions one goal is asked, every round together and the server's own included (Checklist 27: "no more than about five"). */
export const QUESTION_CAP = 5;

/** How many questions the rounds just before now asked: counted back from the newest turn, stopping at a reply of the Studio's that asked
 *  nothing or made a cut, so a piece's earlier question or another goal's round is not this goal's. */
export function askedSince(turns: BriefTurn[]): number {
  let n = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i]!;
    if (t.role === "member") continue;
    const asked = cutMade(t) ? null : askedIn(t);
    if (!asked) break;
    n += asked.length;
  }
  return n;
}

/** What the member first asked for since the last cut: the floor's objective, when no model wrote one. */
export function firstAsk(turns: BriefTurn[]): string | null {
  let first: string | null = null;
  for (const t of turns) { if (t.role !== "member") { if (cutMade(t)) first = null; continue; } first ??= t.body; }
  return first;
}
