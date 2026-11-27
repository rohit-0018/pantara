// run_code (design/31 G1): the model runs Python in a sandbox, as Claude does to analyse a spreadsheet, do the sums and draw a chart.
// One sandbox a turn, opened on the first run with the turn's attached files in FILES_DIR, closed when the turn ends. What the code drew
// and the files it wrote under OUT_DIR are kept as the person's studio_output files and drawn in the conversation; the model reads the
// output inside <record> tags.
import { Buffer } from "node:buffer";
import { tx } from "@/core/db/client";
import { keepOutput } from "@/core/files";
import { log } from "@/core/log";
import { within } from "@/core/rate";
import type { Actor } from "@/core/session";
import type { Doc } from "@/core/documents";
import { FILES_DIR, OUT_DIR, RUN_MS, sandbox, type SandboxSession } from "@/core/ports/sandbox";

/** Runs one turn may make. */
export const RUNS_A_TURN = 6;
/** What the model reads back of a run's output. */
const OUT_CHARS = 8_000;

export const RUN_CODE_SPEC = {
  name: "run_code",
  description: `Run Python 3 in a sandbox and get its output. Use it whenever an answer needs real computation: sums, a forecast, a financial model, statistics, converting or cleaning data, reading the member's spreadsheet or CSV, or a chart. Never do arithmetic that matters in your head. Every file the member attached in this conversation is in ${FILES_DIR}/ (list them with os.listdir). pandas, numpy, matplotlib, openpyxl, python-docx and the usual data libraries are installed; there is no internet, so never pip install. A chart: draw it with matplotlib and call plt.show(); it is shown to the member. A file for the member (an .xlsx with formulas, a .csv, a .docx): save it in ${OUT_DIR}/ with a clear name; it is handed to them to download. Variables persist between runs in this turn. Each run stops after ${RUN_MS / 1000} s.`,
  input_schema: { type: "object", properties: { code: { type: "string", description: "The Python to run" } }, required: ["code"] },
};

/** The turn's sandbox, opened on first use. */
export type CodeBox = { session?: SandboxSession; opening?: Promise<SandboxSession>; runs: number };

export type Output = { fileId: string; name: string; mime: string; bytes: number; image: boolean };
export type CodeRan = { text: string; outputs: Output[]; ok: boolean };

const cap = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}\n[cut at ${n} characters]` : s);

async function open(box: CodeBox, docs: () => Promise<Doc[]>): Promise<SandboxSession> {
  if (box.session) return box.session;
  box.opening ??= (async () => {
    const s = await sandbox()!.open();
    for (const d of await docs()) await s.write(`${FILES_DIR}/${d.name.replace(/[\\/]/g, "_")}`, d.kind === "text" ? d.data : Buffer.from(d.data, "base64"));
    box.session = s;
    return s;
  })();
  return box.opening;
}

/** One run for the model. Refusals and failures come back as a sentence the model can act on, never thrown. */
export async function runCode(input: Record<string, unknown>, ctx: { actor: Pick<Actor, "personId" | "companyId">; /** read only when a sandbox opens */ documents: () => Promise<Doc[]>; code: CodeBox; /** a Pantara AI piece checking its figures: nothing it draws or writes is kept */ keep?: boolean }): Promise<CodeRan> {
  const code = String(input.code ?? "");
  if (!code.trim()) return { ok: false, outputs: [], text: "Not run: send the Python to run in `code`." };
  if (code.length > 100_000) return { ok: false, outputs: [], text: "Not run: the program is over 100,000 characters." };
  if (!sandbox()) return { ok: false, outputs: [], text: "Not run: running code is off on Pantara right now. Answer without it." };
  if (ctx.code.runs >= RUNS_A_TURN) return { ok: false, outputs: [], text: `Not run: one turn runs code at most ${RUNS_A_TURN} times. Answer from what you have.` };
  const gate = await within("studio.code", ctx.actor.companyId ?? ctx.actor.personId);
  if (!gate.ok) return { ok: false, outputs: [], text: `Not run: this company has run as much code today as Pantara allows. ${gate.says}` };
  ctx.code.runs++;
  let out;
  try {
    out = await (await open(ctx.code, ctx.documents)).run(code);
  } catch (e) {
    log.warn({ err: String((e as Error)?.message ?? e).slice(0, 300) }, "studio code run failed");
    return { ok: false, outputs: [], text: "Not run: the sandbox did not answer. Try once more, or answer without it." };
  }
  // what the code drew and wrote, kept as the person's own files (design/31 rule 4)
  const outputs: Output[] = [];
  const made = [...out.pictures.map((p, i) => ({ name: `chart-${ctx.code.runs}${out.pictures.length > 1 ? `-${i + 1}` : ""}.${p.mime === "image/png" ? "png" : "jpg"}`, bytes: p.bytes })), ...out.files];
  if (made.length && ctx.actor.companyId && ctx.keep !== false) {
    try {
      await tx(async (t) => { for (const m of made) { const k = await keepOutput(t, m.bytes, { name: m.name, personId: ctx.actor.personId, companyId: ctx.actor.companyId! }); outputs.push({ fileId: k.id, name: k.name, mime: k.mime, bytes: k.bytes, image: k.image }); } });
    } catch (e) { log.error({ err: String(e) }, "studio code output not kept"); outputs.length = 0; }
  }
  const said = [
    out.stdout && `stdout:\n${cap(out.stdout, OUT_CHARS)}`,
    out.stderr && `stderr:\n${cap(out.stderr, 2_000)}`,
    out.text && `result: ${cap(out.text, 2_000)}`,
    out.error && `error: ${out.error.name}: ${out.error.value}\n${cap(out.error.traceback, 3_000)}`,
    outputs.length && `shown to the member: ${outputs.map((o) => o.image ? `the picture ${o.name}` : `the file ${o.name} to download`).join(", ")}. Do not describe how to download it; say in a line what it holds.`,
    made.length && !outputs.length && (ctx.keep === false ? "What it drew or wrote is not kept here: put the figures in the piece itself." : "The pictures and files it made could not be kept; tell the member and give the figures in words."),
  ].filter(Boolean).join("\n\n") || "It ran and printed nothing. print() what you need to read.";
  return { ok: !out.error, outputs, text: `<record>${said}</record>` };
}

/** Close the turn's sandbox; E2B would end it at its life's end anyway. */
export async function closeBox(box: CodeBox) {
  const s = box.session ?? (box.opening ? await box.opening.catch(() => null) : null);
  if (s) await s.close().catch(() => {});
}
