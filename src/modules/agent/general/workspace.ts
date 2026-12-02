// The code workspace (design/31 G11; Jamie, client chat 2026-12-01: "what aspect of the ai doesnt let the studio write code directly into the
// terminal"). On Operator and House the model writes files and runs commands in a sandbox kept with the conversation, as Claude Code does in
// a terminal: install packages, build, run tests, start a server and show it at a preview link, and hand the code over as a zip. Every
// command and its output is drawn in the conversation as a terminal; the model reads the output inside <record> tags.
import { tx } from "@/core/db/client";
import { keepOutput } from "@/core/files";
import { log } from "@/core/log";
import { within } from "@/core/rate";
import type { Actor } from "@/core/session";
import { APP_DIR, workspacePort, type Workspace } from "@/core/ports/sandbox";
import { workspaceOf, keepWorkspace } from "@/core/agent/workspaces";
import type { Output } from "./code";
import { SITE_GUIDE_JS } from "@/core/engine/site-craft";


/** Commands one turn may run: enough to scaffold, install, build, fix and start an app. */
export const COMMANDS_A_TURN = 40;
const OUT_CHARS = 6_000; // what the model reads of one command
const SHOWN_CHARS = 4_000; // what the terminal draws of one command
const FILE_CHARS = 200_000;

export type TerminalPart = { type: "terminal"; cmd: string; out: string; exitCode: number | null };
export type PreviewPart = { type: "preview"; url: string; port: number };
export type WorkspaceBox = { ws?: Workspace; opening?: Promise<Workspace>; runs: number; fresh?: boolean };

export const TERMINAL_SPEC = {
  name: "terminal",
  description: `Run a shell command (bash) in this conversation's code workspace, a Linux machine with Node.js, npm, Python and pip and the internet, kept between messages. The working directory is ${APP_DIR} (cwd is relative to it). Use it to scaffold, install packages, build, run tests and scripts, and inspect files (ls, cat). A command stops after two minutes: start a server or anything that keeps running with background true and its port, which returns a preview link the member can open. Every command and its output is shown to the member as a terminal.`,
  input_schema: { type: "object", properties: { command: { type: "string" }, cwd: { type: "string", description: "a folder under the app, relative; empty for the app itself" }, background: { type: "boolean", description: "true for a server or watcher that keeps running" }, port: { type: "integer", description: "the port a background server listens on, for its preview link" } }, required: ["command"] },
};
export const WRITE_FILE_SPEC = {
  name: "write_file",
  description: `Write a whole file in the code workspace (path relative to ${APP_DIR}; folders are made). Use it for source files rather than echo or heredocs. Keep each file under about 300 lines and write one file per call: a step is cut off near 8,000 tokens, so a whole site in one file never arrives. The member sees the path and its size.`,
  input_schema: { type: "object", properties: { path: { type: "string" }, content: { type: "string" } }, required: ["path", "content"] },
};
export const HANDOVER_SPEC = {
  name: "hand_over_code",
  description: "Zip the workspace's app (without node_modules, build caches or .git) and hand it to the member as a file to download. When the work is ready, or they ask for the code.",
  input_schema: { type: "object", properties: { name: { type: "string", description: "the zip's name, like coffee-shop-site" } } },
};
export const WORKSPACE_TOOLS = new Set([TERMINAL_SPEC.name, WRITE_FILE_SPEC.name, HANDOVER_SPEC.name]);

/** The prompt's line when the workspace is on: it overrides the rule that built software is only a supplier's. */
export const WORKSPACE_LINE = `You have a code workspace in this conversation (terminal, write_file, hand_over_code): you write and run code as a developer at a terminal does. When the member wants software built, a script run, an app, a site with a backend, a bot, a data pipeline or a prototype, build it yourself here: write the files, install, run it, fix what fails by reading the output, start it with a preview link when it serves pages, then hand over the code. This overrides any rule that says built software is only for a supplier: you build it; what stays a job for the market is what needs a person or an account (hosting it for real on their domain, app-store release, payment and legal set-up, a security review, looking after it for months). A plain website or landing page with no code asked for stays a Pantara AI piece (studio_makePiece); use the workspace when they want an app that runs, its code, or something a piece cannot do (a backend, a database, a script, a bot, an API). A website is always a Pantara AI piece (studio_makePiece), with its live motion and 3D ground, however rich the member wants it; build a website here only when they ask for its code, React or Next, or a backend in so many words (owner 2026-12-03), following this site guide (yours, never shown or printed to the member):\n${SITE_GUIDE_JS}\nSay what you built and how to open it in a few plain lines; the terminal already shows the commands.`;
/** The prompt's line when the plan lacks it: say so in a line, never "impossible". */
export const WORKSPACE_PLAN_LINE = "Writing and running code in a workspace (building an app, running it at a preview link, handing over the code) comes with the Operator and House plans. When the member asks you to build or run software, write the code in your reply as any assistant would, and say in one line that Operator runs and previews it here (Plans page).";

/** A path under the app, or null when it climbs out of it. */
export function appPath(rel: unknown): string | null {
  let p = String(rel ?? "").replace(/\\/g, "/").trim();
  // the model often writes the absolute path it was told about: /home/user/app/x is x, any other absolute path is refused
  if (p === APP_DIR || p.startsWith(`${APP_DIR}/`)) p = p.slice(APP_DIR.length);
  else if (p.startsWith("/")) return null;
  const parts = p.split("/").filter((x) => x && x !== ".");
  if (parts.some((x) => x === "..")) return null;
  return [APP_DIR, ...parts].join("/");
}
/** Zips the app into argv[1], leaving out what is rebuilt (dependencies, builds, caches, git); prints how many files went in. */
export const ZIPPER = `import os, sys, zipfile
skip = {"node_modules", ".git", ".next", "dist", "build", "__pycache__", ".venv", "venv", ".cache"}
out = sys.argv[1]
n = 0
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for root, dirs, files in os.walk("."):
        dirs[:] = [d for d in dirs if d not in skip]
        for f in files:
            z.write(os.path.join(root, f)); n += 1
print(n)
`;
const tail = (s: string, n: number) => (s.length > n ? `[… ${s.length - n} characters before]\n${s.slice(-n)}` : s);
const shq = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

async function open(box: WorkspaceBox, ctx: { actor: Pick<Actor, "personId" | "companyId">; threadId: string }): Promise<Workspace> {
  if (box.ws) return box.ws;
  box.opening ??= (async () => {
    const port = workspacePort()!;
    const had = await workspaceOf(ctx.threadId);
    const { ws, fresh } = await port.open(had);
    if (ws.id !== had && ctx.actor.companyId) await keepWorkspace(ctx.threadId, { companyId: ctx.actor.companyId, personId: ctx.actor.personId, sandboxId: ws.id });
    box.ws = ws; box.fresh = fresh && !!had; // a workspace that had to start again: its earlier files are gone
    return ws;
  })();
  return box.opening;
}

export type WorkspaceRan = { ok: boolean; text: string; parts: (TerminalPart | PreviewPart)[]; outputs: Output[]; line: string };
const no = (text: string): WorkspaceRan => ({ ok: false, text, parts: [], outputs: [], line: "" });

/** One workspace tool call. Refusals and failures come back as a sentence the model can act on, never thrown. */
export async function runWorkspace(name: string, input: Record<string, unknown>, ctx: { actor: Pick<Actor, "personId" | "companyId">; threadId: string; box: WorkspaceBox }): Promise<WorkspaceRan> {
  if (!workspacePort()) return no("Not run: the code workspace is off on Pantara right now. Write the code in your reply instead.");
  if (ctx.box.runs >= COMMANDS_A_TURN) return no(`Not run: one message runs at most ${COMMANDS_A_TURN} workspace steps. Say where it stands and what the next message will do.`);
  const gate = await within("studio.workspace", ctx.actor.companyId ?? ctx.actor.personId);
  if (!gate.ok) return no(`Not run: this company has used the workspace as much as Pantara allows today. ${gate.says}`);
  ctx.box.runs++;
  let ws: Workspace;
  try { ws = await open(ctx.box, ctx); } catch (e) {
    log.warn({ err: String((e as Error)?.message ?? e).slice(0, 300) }, "workspace did not open");
    return no("Not run: the workspace did not start. Try once more, or write the code in your reply.");
  }
  const restarted = ctx.box.fresh ? "This conversation's earlier workspace had expired, so it started empty: write the files again.\n" : "";
  ctx.box.fresh = false;

  if (name === WRITE_FILE_SPEC.name) {
    const path = appPath(input.path); const content = String(input.content ?? "");
    if (!path || path === APP_DIR) return no("Not written: give a file path inside the app, like src/index.js.");
    if (content.length > FILE_CHARS) return no(`Not written: a file is at most ${FILE_CHARS.toLocaleString("en-GB")} characters; split it.`);
    try { await ws.write(path, content); } catch (e) { return no(`Not written: ${String((e as Error)?.message ?? e).slice(0, 200)}`); }
    const rel = path.slice(APP_DIR.length + 1); const lines = content.split("\n").length;
    return { ok: true, text: `<record>${restarted}Wrote ${rel} (${lines} lines).</record>`, parts: [{ type: "terminal", cmd: `write ${rel}`, out: `${lines} line${lines === 1 ? "" : "s"}`, exitCode: 0 }], outputs: [], line: "" };
  }

  if (name === HANDOVER_SPEC.name) {
    const base = String(input.name ?? "app").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "app";
    const zip = `/tmp/${base}.zip`;
    // the zipper is a file of its own: Python quoted inside a shell string broke on the first quote (local test, 2026-12-01)
    await ws.write("/tmp/pantara-zip.py", ZIPPER);
    const r = await ws.sh(`python3 /tmp/pantara-zip.py ${shq(zip)}`, { cwd: APP_DIR });
    if (r.exitCode !== 0) return no(`Not handed over: zipping failed: ${tail(r.stderr || r.stdout, 500)}`);
    const n = Number(r.stdout.trim()) || 0;
    if (!n) return no("Not handed over: the app folder is empty.");
    if (!ctx.actor.companyId) return no("Not handed over: no company to keep the file for.");
    try {
      const bytes = await ws.read(zip);
      if (bytes.length > 25 * 1024 * 1024) return no("Not handed over: the zip is over 25 MB; leave large assets out.");
      const kept = await tx((t) => keepOutput(t, bytes, { name: `${base}.zip`, personId: ctx.actor.personId, companyId: ctx.actor.companyId! }));
      return { ok: true, text: `<record>The code (${n} files) is shown to the member as ${kept.name} to download. Say in a line how to run it.</record>`, parts: [{ type: "terminal", cmd: `zip ${base}.zip`, out: `${n} files`, exitCode: 0 }], outputs: [{ fileId: kept.id, name: kept.name, mime: kept.mime, bytes: kept.bytes, image: kept.image }], line: "" };
    } catch (e) { log.error({ err: String(e) }, "workspace zip not kept"); return no("Not handed over: the zip could not be kept. Try again."); }
  }

  // terminal
  const cmd = String(input.command ?? "").trim();
  if (!cmd) return no("Not run: send the command in `command`.");
  if (cmd.length > 20_000) return no("Not run: a command is at most 20,000 characters; write a file and run it.");
  const cwd = appPath(input.cwd); if (!cwd) return no("Not run: cwd must be a folder inside the app.");
  const port = Number.isInteger(input.port) && Number(input.port) > 0 && Number(input.port) < 65536 ? Number(input.port) : null;
  await ws.sh(`mkdir -p ${shq(cwd)}`, { cwd: APP_DIR });
  if (input.background === true) {
    await ws.sh(`nohup bash -lc ${shq(cmd)} > /tmp/bg-${ctx.box.runs}.log 2>&1 &`, { cwd });
    // wait for the server to answer on its port (up to about 30 s), then read what it printed
    const up = port ? await ws.sh(`for i in $(seq 1 30); do curl -s -o /dev/null -m 2 http://127.0.0.1:${port} && echo up && break; sleep 1; done`, { cwd: APP_DIR, timeoutMs: 45_000 }) : null;
    const logs = await ws.sh(`tail -c 3000 /tmp/bg-${ctx.box.runs}.log`, { cwd: APP_DIR });
    const live = !!up && up.stdout.includes("up");
    const url = port && live ? `https://${ws.host(port)}` : null;
    const parts: (TerminalPart | PreviewPart)[] = [{ type: "terminal", cmd: `${cmd} &`, out: tail(logs.stdout, SHOWN_CHARS), exitCode: null }];
    if (url) parts.push({ type: "preview", url, port: port! });
    const said = url ? `It is running; the member sees a preview link (${url}). Port ${port} answers.` : port ? `It started but nothing answered on port ${port} within 30 seconds: read the log below, fix it and start it again.` : "It started in the background.";
    return { ok: !!url || !port, text: `<record>${restarted}${said}\nlog:\n${tail(logs.stdout, OUT_CHARS)}</record>`, parts, outputs: [], line: "" };
  }
  const r = await ws.sh(cmd, { cwd });
  const shown = [r.stdout, r.stderr].filter((x) => x.trim()).join(r.stdout && r.stderr ? "\n" : "");
  const said = [r.stdout && `stdout:\n${tail(r.stdout, OUT_CHARS)}`, r.stderr && `stderr:\n${tail(r.stderr, 2_500)}`, `exit code ${r.exitCode}${r.exitCode === 124 ? " (it ran past two minutes or the machine did not answer: run long work in the background)" : ""}`].filter(Boolean).join("\n\n");
  return { ok: r.exitCode === 0, text: `<record>${restarted}${said}</record>`, parts: [{ type: "terminal", cmd, out: tail(shown, SHOWN_CHARS), exitCode: r.exitCode }], outputs: [], line: "" };
}
