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
import { FILES_READ_SPEC, filesLine, filesRead } from "./files";
import { INLINE_CHARS } from "@/core/doc-parts";
import { SHOW_RESULTS_SPEC, showResults, type ResultsPart } from "./results";
import { threadFiles, threadDoc, type ThreadFile } from "@/core/agent/thread-files";
import type { ToolReply } from "@/core/ports/engine";
import { db } from "@/core/db/client";
import { planFor } from "@/core/plans";
import { TERMINAL_SPEC, WRITE_FILE_SPEC, HANDOVER_SPEC, WORKSPACE_TOOLS, WORKSPACE_LINE, WORKSPACE_PLAN_LINE, runWorkspace, type WorkspaceBox, type TerminalPart, type PreviewPart } from "./workspace";

export const GENERAL = new Set([WEB_FETCH_SPEC.name, RUN_CODE_SPEC.name, MEMORY_SAVE_SPEC.name, MEMORY_FORGET_SPEC.name, FILES_READ_SPEC.name, SHOW_RESULTS_SPEC.name, ...WORKSPACE_TOOLS]);
export type GeneralSpec = { name: string; description: string; input_schema: Record<string, unknown> };

/** What one turn carries for these tools: its files, its sandbox, the pages it has read. */
export type GeneralTurn = { documents?: Doc[]; code: CodeBox; /** the code workspace: "on" on a plan that has it, "plan" when only the plan lacks it, "off" (design/31 G11) */ workspace: "on" | "plan" | "off"; box: WorkspaceBox; actor: Actor; pages: { n: number }; tools: StudioTools; threadId: string; memory: { on: boolean; rows: { id: string; body: string }[] };
  /** files kept from earlier messages of this conversation (this message's own are in `documents`) */ files: ThreadFile[] };
export async function generalTurn(actor: Actor, threadId: string, documents?: Doc[]): Promise<GeneralTurn> {
  const now = new Set((documents ?? []).map((d) => d.name));
  const kept = await threadFiles(threadId, actor).catch(() => []);
  // this message's files were just kept too: they are this turn's documents, not "earlier"
  const earlier = kept.filter((f, i) => !(now.has(f.name) && i >= kept.length - now.size));
  const tools = await studioTools();
  const workspace = !tools.workspace || !actor.companyId ? "off" : (await planFor(db(), actor.companyId).catch(() => null))?.features.code_workspace ? "on" : "plan";
  return { documents, code: { runs: 0 }, workspace, box: { runs: 0 }, actor, pages: { n: 0 }, tools, threadId, memory: await memoriesOf(actor).catch(() => ({ on: false, rows: [] })), files: earlier };
}

/** Everything a code run's sandbox gets: the conversation's earlier files, then this message's (a later name wins). */
export async function sandboxDocs(g: GeneralTurn): Promise<Doc[]> {
  const earlier = (await Promise.all(g.files.map((f) => threadDoc(f).catch(() => null)))).filter((d): d is Doc => !!d);
  return [...earlier, ...(g.documents ?? [])];
}

export function generalSpecs(g: GeneralTurn): GeneralSpec[] {
  const t = g.tools;
  return [...(t.fetch ? [WEB_FETCH_SPEC, SHOW_RESULTS_SPEC] : []), ...(t.code ? [RUN_CODE_SPEC] : []), ...(g.workspace === "on" ? [TERMINAL_SPEC, WRITE_FILE_SPEC, HANDOVER_SPEC] : []), ...(g.memory.on ? [MEMORY_SAVE_SPEC, MEMORY_FORGET_SPEC] : []), ...(g.files.length || (g.documents ?? []).some((d) => d.kind === "text" && d.data.length > INLINE_CHARS) ? [FILES_READ_SPEC] : [])]; // a long file sent now is read in parts this turn too
}

/** What the system prompt says of them, only of the ones on, and what the Studio remembers. */
export function generalLine(g: GeneralTurn): string {
  const t = g.tools;
  return [
    g.memory.on ? memoryLine(g.memory.rows) : "",
    g.workspace === "on" ? WORKSPACE_LINE : g.workspace === "plan" ? WORKSPACE_PLAN_LINE : "",
    filesLine(g.files),
    t.fetch ? "When the member gives a link, or a page a search found matters in full, read it with web_fetch before answering about it." : "",
    t.fetch ? "When a search finds things the member may pick from (premises, venues, products, suppliers, companies, people, listings), always show 2 to 8 of them with show_results, each with its own page: never as a plain list of names without links. When the search only gives a portal's results page (Zoopla, Rightmove, a directory), read it with web_fetch: its listings' own links are in its text, as \"words (address)\"; show those. When the listings' own pages cannot be reached, show the best portal pages themselves with show_results, each with what it holds. Then say in one or two plain lines which fits them best and why." : "",
    t.code ? "For any figure that needs working out (sums, forecasts, a model, statistics, the member's own spreadsheet or CSV), and for any chart of data the member gave or you found, use run_code: never do that arithmetic in your head, and never draw a chart in text. A spreadsheet, CSV or document the member asks for is made with run_code and saved in /home/user/out/, then said in one line. Pantara's own figures (their money, score, plans, prices on Pantara) still come from their own tools." : "",
  ].filter(Boolean).join("\n");
}

export type GeneralResult = { text: string | ToolReply; sources: Source[]; outputs: Output[]; ok: boolean; line: string; /** a card to draw (show_results) */ part?: ResultsPart; /** the workspace's terminal and preview (design/31 G11) */ parts?: (TerminalPart | PreviewPart)[] };

export async function runGeneral(name: string, input: Record<string, unknown>, actor: Actor, turn: GeneralTurn): Promise<GeneralResult> {
  if (WORKSPACE_TOOLS.has(name)) {
    if (turn.workspace !== "on") return { ok: false, text: turn.workspace === "plan" ? "Not run: the code workspace comes with the Operator and House plans. Write the code in your reply." : "Not run: the code workspace is off on Pantara right now.", sources: [], outputs: [], line: "" };
    const r = await runWorkspace(name, input, { actor, threadId: turn.threadId, box: turn.box });
    return { ok: r.ok, text: r.text, sources: [], outputs: r.outputs, line: r.line, parts: r.parts };
  }
  if (name === MEMORY_SAVE_SPEC.name || name === MEMORY_FORGET_SPEC.name) {
    if (!turn.memory.on) return { ok: false, text: "Not done: this member has memory off.", sources: [], outputs: [], line: "" };
    const r = name === MEMORY_SAVE_SPEC.name ? await memorySave(input, actor, turn.threadId) : await memoryForget(input, actor);
    return { ok: !r.text.startsWith("Not"), text: r.text, sources: [], outputs: [], line: r.line };
  }
  if (name === FILES_READ_SPEC.name) {
    const r = await filesRead(input, turn.files, turn.documents);
    const part = typeof input.find === "string" && input.find.trim() ? ` for "${input.find.trim().slice(0, 40)}"` : input.part ? `, part ${String(input.part).slice(0, 12)}` : "";
    return { ok: r.ok, text: r.reply, sources: [], outputs: [], line: r.ok ? `read ${String(input.name ?? "the file")}${part}` : "" };
  }
  if (name === SHOW_RESULTS_SPEC.name) {
    if (!turn.tools.fetch) return { ok: false, text: "Not shown: reading pages is off on Pantara right now; list them in words with their links.", sources: [], outputs: [], line: "" };
    const r = await showResults(input);
    return { ok: r.ok, text: r.text, sources: r.sources, outputs: [], line: "", ...(r.part && { part: r.part }) };
  }
  if (name === WEB_FETCH_SPEC.name) {
    if (!turn.tools.fetch) return { ok: false, text: "Not read: reading links is off on Pantara right now.", sources: [], outputs: [], line: "" };
    const r = await webFetch(input, turn.pages);
    return { ...r, outputs: [], line: r.ok ? `read ${r.sources[0]?.label ?? "the page"}` : "could not read the page" };
  }
  if (!turn.tools.code) return { ok: false, text: "Not run: running code is off on Pantara right now. Answer without it.", sources: [], outputs: [], line: "" };
  const r = await runCode(input, { actor, documents: () => sandboxDocs(turn), code: turn.code });
  return { ...r, sources: [], line: r.ok ? `ran code${r.outputs.length ? ` · made ${r.outputs.length} file${r.outputs.length === 1 ? "" : "s"}` : ""}` : "ran code · it stopped with an error" };
}
