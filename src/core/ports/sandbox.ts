// A place to run the code the Studio's model writes (design/31 G1): E2B's code interpreter, a Python sandbox per turn with no internet.
// The Studio opens one on its first run_code, writes the turn's files into it, and closes it when the turn ends; E2B also ends it at
// LIFE_MS whatever happens. Tests use the fake (setSandboxForTests), never the network.
import { env } from "../env";

/** What one run gave back. `pictures` are PNG/JPEG the code drew (matplotlib's plt.show()); `files` are what it wrote under OUT_DIR. */
export type RunOut = {
  stdout: string; stderr: string; /** the last expression's text */ text: string | null;
  error: { name: string; value: string; traceback: string } | null;
  pictures: { mime: "image/png" | "image/jpeg"; bytes: Buffer }[];
  files: { name: string; bytes: Buffer }[];
};

export interface SandboxSession {
  write(path: string, bytes: Buffer | string): Promise<void>;
  run(code: string): Promise<RunOut>;
  close(): Promise<void>;
}

/** One command's outcome in a shell sandbox: its exit code and what it printed. */
export type ExecOut = { exit: number; out: string };
export interface ShellSession {
  write(path: string, text: string): Promise<void>;
  exec(cmd: string, timeoutMs: number): Promise<ExecOut>;
  close(): Promise<void>;
}

export interface SandboxPort { name: string; open(): Promise<SandboxSession>; /** a shell that reaches the internet, to install a project's packages and run its tests (client 2026-11-30) */ shell?(): Promise<ShellSession> }

export const FILES_DIR = "/home/user/files";
export const OUT_DIR = "/home/user/out";
/** a sandbox's whole life, whatever the turn does (E2B ends it then) */
export const LIFE_MS = 5 * 60_000;
/** one run's time */
export const RUN_MS = 60_000;
/** where a project is written in a shell sandbox, and how long that sandbox lives at most */
export const APP_DIR = "/home/user/app";
export const SHELL_LIFE_MS = 12 * 60_000;
/** The Node.js a shell sandbox runs, put in place when it starts: the image has 20, and Hardhat 2.28 needs 22 (live check 2026-12-01). */
export const NODE_VERSION = "22.12.0";
const NODE_HOME = "/home/user/node22";
/** The only hosts a shell sandbox reaches: the package registries, Node.js and the Solidity compiler; nothing else (security review 2026-12-01). */
export const SHELL_EGRESS = ["registry.npmjs.org", "nodejs.org", "pypi.org", "files.pythonhosted.org", "binaries.soliditylang.org"];
/** what the Studio keeps of one run's output files */
export const OUT_FILES = 5;
export const OUT_BYTES = 10 * 1024 * 1024;

const e2b: SandboxPort = {
  name: "e2b",
  async open() {
    const { Sandbox } = await import("@e2b/code-interpreter");
    const sbx = await Sandbox.create({ apiKey: env().E2B_API_KEY, timeoutMs: LIFE_MS, allowInternetAccess: false });
    await sbx.files.makeDir(OUT_DIR).catch(() => {});
    return {
      async write(path, bytes) { await sbx.files.write(path, typeof bytes === "string" ? bytes : new Uint8Array(bytes)); },
      async run(code) {
        const ex = await sbx.runCode(code, { timeoutMs: RUN_MS });
        const pictures: RunOut["pictures"] = ex.results.flatMap((r): RunOut["pictures"] => r.png ? [{ mime: "image/png", bytes: Buffer.from(r.png, "base64") }] : r.jpeg ? [{ mime: "image/jpeg", bytes: Buffer.from(r.jpeg, "base64") }] : []);
        const listed = await sbx.files.list(OUT_DIR).catch(() => []);
        const files: RunOut["files"] = [];
        for (const f of listed.filter((x) => x.type === "file" && x.size > 0 && x.size <= OUT_BYTES).slice(0, OUT_FILES)) {
          const b = await sbx.files.read(`${OUT_DIR}/${f.name}`, { format: "bytes" });
          files.push({ name: f.name, bytes: Buffer.from(b) });
        }
        // a file is handed over once: the next run lists only what it wrote itself
        if (files.length) await sbx.runCode(`import os, glob\nfor p in glob.glob(${JSON.stringify(`${OUT_DIR}/*`)}):\n    os.path.isfile(p) and os.remove(p)`, { timeoutMs: 10_000 }).catch(() => {});
        return {
          stdout: ex.logs.stdout.join(""), stderr: ex.logs.stderr.join(""), text: ex.text ?? null,
          error: ex.error ? { name: ex.error.name, value: ex.error.value, traceback: ex.error.traceback } : null, pictures, files,
        };
      },
      async close() { await sbx.kill().catch(() => {}); },
    };
  },
  async shell() {
    const { Sandbox } = await import("@e2b/code-interpreter");
    const sbx = await Sandbox.create({ apiKey: env().E2B_API_KEY, timeoutMs: SHELL_LIFE_MS, allowInternetAccess: true, network: { allowOut: SHELL_EGRESS, denyOut: ["0.0.0.0/0"] } });
    await sbx.commands.run(`mkdir -p ${APP_DIR} ${NODE_HOME} && curl -fsSL https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.xz | tar -xJ --strip-components=1 -C ${NODE_HOME}`, { timeoutMs: 120_000 });
    return {
      async write(path, text) { await sbx.files.write(`${APP_DIR}/${path}`, text); },
      async exec(cmd, timeoutMs) {
        try { const r = await sbx.commands.run(`export PATH=${NODE_HOME}/bin:$PATH && ${cmd}`, { cwd: APP_DIR, timeoutMs }); return { exit: r.exitCode ?? 0, out: `${r.stdout}${r.stderr}` }; }
        catch (e) { const x = e as { exitCode?: number; stdout?: string; stderr?: string; message?: string }; return { exit: x.exitCode ?? 1, out: `${x.stdout ?? ""}${x.stderr ?? x.message ?? ""}` }; } // a failing command throws in E2B's SDK
      },
      async close() { await sbx.kill().catch(() => {}); },
    };
  },
};

let override: SandboxPort | null = null;
/** The sandbox, or null when the host has no key: then the Studio never offers to run code. */
export function sandbox(): SandboxPort | null {
  if (override) return override;
  return env().E2B_API_KEY ? e2b : null;
}
export function setSandboxForTests(p: SandboxPort | null) { override = p; }

// ── The code workspace (design/31 G11; Jamie, 2026-12-01: "write code directly into the terminal") ──
// One sandbox per conversation, kept between messages: it pauses itself after WORKSPACE_IDLE_MS idle (files and running processes kept)
// and comes back on the next message or when its preview link is opened. It has the internet, so packages install (npm, pip); it holds
// nothing of Pantara's: no key, no database, only what the model wrote there.

/** One command's result, as the terminal shows it. */
export type ShellOut = { exitCode: number; stdout: string; stderr: string; /** started in the background (a server) */ background?: boolean };
export interface Workspace {
  /** the sandbox's id, kept on the conversation to come back to it */ id: string;
  /** a command run with bash in `cwd`; never throws for a non-zero exit */ sh(cmd: string, o?: { cwd?: string; timeoutMs?: number; background?: boolean }): Promise<ShellOut>;
  write(path: string, content: string): Promise<void>;
  read(path: string): Promise<Buffer>;
  /** the public https host serving a port of the sandbox, for the preview link */ host(port: number): string;
}
export interface WorkspacePort { name: string; open(id: string | null): Promise<{ ws: Workspace; fresh: boolean }> }

// APP_DIR (above) is the workspace's folder too: one place for an app in any sandbox
/** idle time before the workspace pauses itself (it resumes on the next message or a preview visit) */
export const WORKSPACE_IDLE_MS = 15 * 60_000;
/** one command's time; a server is started in the background instead */
export const SHELL_MS = 120_000;

const e2bWorkspace: WorkspacePort = {
  name: "e2b",
  async open(id) {
    const { Sandbox } = await import("@e2b/code-interpreter");
    const opts = { apiKey: env().E2B_API_KEY, timeoutMs: WORKSPACE_IDLE_MS };
    let sbx: InstanceType<typeof Sandbox> | null = null; let fresh = false;
    if (id) sbx = await Sandbox.connect(id, opts).catch(() => null); // paused or gone: a gone one starts afresh
    if (!sbx) {
      // the preview link opens in the member's browser, which cannot send E2B's traffic token: the link is public but unguessable, on E2B's
      // domain, and answers only while the workspace is awake (design/31 G11)
      sbx = await Sandbox.create({ ...opts, allowInternetAccess: true, network: { allowPublicTraffic: true }, lifecycle: { onTimeout: "pause", autoResume: true }, metadata: { app: "pantara", use: "workspace" } });
      await sbx.files.makeDir(APP_DIR).catch(() => {});
      fresh = true;
    }
    const s = sbx;
    return { fresh, ws: {
      id: s.sandboxId,
      async sh(cmd, o = {}) {
        const cwd = o.cwd ?? APP_DIR;
        if (o.background) { await s.commands.run(cmd, { cwd, background: true }); return { exitCode: 0, stdout: "", stderr: "", background: true }; }
        try {
          const r = await s.commands.run(cmd, { cwd, timeoutMs: o.timeoutMs ?? SHELL_MS });
          return { exitCode: r.exitCode, stdout: r.stdout, stderr: r.stderr };
        } catch (e) {
          const x = e as { exitCode?: number; stdout?: string; stderr?: string; message?: string };
          if (typeof x.exitCode === "number") return { exitCode: x.exitCode, stdout: x.stdout ?? "", stderr: x.stderr ?? "" };
          return { exitCode: 124, stdout: "", stderr: String(x.message ?? e).slice(0, 500) }; // timed out or the sandbox did not answer
        }
      },
      async write(path, content) { await s.files.write(path, content); },
      async read(path) { return Buffer.from(await s.files.read(path, { format: "bytes" })); },
      host(port) { return s.getHost(port); },
    } };
  },
};

let workspaceOverride: WorkspacePort | null = null;
/** The workspace, or null when the host has no key: then the Studio never offers it. */
export function workspacePort(): WorkspacePort | null {
  if (workspaceOverride) return workspaceOverride;
  return env().E2B_API_KEY ? e2bWorkspace : null;
}
export function setWorkspaceForTests(p: WorkspacePort | null) { workspaceOverride = p; }
