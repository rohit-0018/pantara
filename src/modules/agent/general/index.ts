// The Studio's general tools (design/31): what any capable assistant has, beside Pantara's own reads and acts. Each is offered only while
// its switch is on (core/agent/switches), in every conversation, and runs before the catalogue's Pantara rules, which do not apply to it.
import { studioTools, type StudioTools } from "@/core/agent/switches";
import type { Source } from "@/core/ports/engine";
import type { Actor } from "@/core/session";
import type { Doc } from "@/core/documents";
import { WEB_FETCH_SPEC, webFetch } from "./fetch";
import { RUN_CODE_SPEC, runCode, type CodeBox, type Output } from "./code";
import { MEMORY_SAVE_SPEC, MEMORY_FORGET_SPEC, memoryLine, memorySave, memoryForget } from "./memory";
import { memoriesOf } from "../queries";

export const GENERAL = new Set([WEB_FETCH_SPEC.name, RUN_CODE_SPEC.name, MEMORY_SAVE_SPEC.name, MEMORY_FORGET_SPEC.name]);
export type GeneralSpec = { name: string; description: string; input_schema: Record<string, unknown> };

/** What one turn carries for these tools: its files, its sandbox, the pages it has read. */
export type GeneralTurn = { documents?: Doc[]; code: CodeBox; pages: { n: number }; tools: StudioTools; threadId: string; memory: { on: boolean; rows: { id: string; body: string }[] } };
export const generalTurn = async (actor: Actor, threadId: string, documents?: Doc[]): Promise<GeneralTurn> => ({
  documents, code: { runs: 0 }, pages: { n: 0 }, tools: await studioTools(), threadId,
  memory: await memoriesOf(actor).catch(() => ({ on: false, rows: [] })),
});

export function generalSpecs(g: GeneralTurn): GeneralSpec[] {
  const t = g.tools;
  return [...(t.fetch ? [WEB_FETCH_SPEC] : []), ...(t.code ? [RUN_CODE_SPEC] : []), ...(g.memory.on ? [MEMORY_SAVE_SPEC, MEMORY_FORGET_SPEC] : [])];
}

/** What the system prompt says of them, only of the ones on, and what the Studio remembers. */
export function generalLine(g: GeneralTurn): string {
  const t = g.tools;
  return [
    g.memory.on ? memoryLine(g.memory.rows) : "",
    t.fetch ? "When the member gives a link, or a page a search found matters in full, read it with web_fetch before answering about it." : "",
    t.code ? "For any figure that needs working out (sums, forecasts, a model, statistics, the member's own spreadsheet or CSV), and for any chart of data the member gave or you found, use run_code: never do that arithmetic in your head, and never draw a chart in text. A spreadsheet, CSV or document the member asks for is made with run_code and saved in /home/user/out/, then said in one line. Pantara's own figures (their money, score, plans, prices on Pantara) still come from their own tools." : "",
  ].filter(Boolean).join("\n");
}

export type GeneralResult = { text: string; sources: Source[]; outputs: Output[]; ok: boolean; line: string };

export async function runGeneral(name: string, input: Record<string, unknown>, actor: Actor, turn: GeneralTurn): Promise<GeneralResult> {
  if (name === MEMORY_SAVE_SPEC.name || name === MEMORY_FORGET_SPEC.name) {
    if (!turn.memory.on) return { ok: false, text: "Not done: this member has memory off.", sources: [], outputs: [], line: "" };
    const r = name === MEMORY_SAVE_SPEC.name ? await memorySave(input, actor, turn.threadId) : await memoryForget(input, actor);
    return { ok: !r.text.startsWith("Not"), text: r.text, sources: [], outputs: [], line: r.line };
  }
  if (name === WEB_FETCH_SPEC.name) {
    if (!turn.tools.fetch) return { ok: false, text: "Not read: reading links is off on Pantara right now.", sources: [], outputs: [], line: "" };
    const r = await webFetch(input, turn.pages);
    return { ...r, outputs: [], line: r.ok ? `read ${r.sources[0]?.label ?? "the page"}` : "could not read the page" };
  }
  if (!turn.tools.code) return { ok: false, text: "Not run: running code is off on Pantara right now. Answer without it.", sources: [], outputs: [], line: "" };
  const r = await runCode(input, { actor, documents: turn.documents, code: turn.code });
  return { ...r, sources: [], line: r.ok ? `ran code${r.outputs.length ? ` · made ${r.outputs.length} file${r.outputs.length === 1 ? "" : "s"}` : ""}` : "ran code · it stopped with an error" };
}
