// Pantara AI's code built and tested in a sandbox before the business sees it (client 2026-11-30: "use the sandbox along with it"):
// the piece's files are written out, the packages installed and the tests run; a failure goes back to the model to fix, three times at most (FIXES),
// and the piece says what happened in its own section.
import { sandbox, type ShellSession } from "@/core/ports/sandbox";
import { log } from "@/core/log";

export type CodeFile = { path: string; text: string };
export type Checked = { ran: false; why: string } | { ran: true; ok: boolean; log: string; cmd: string };

/** One check's time: installing packages, compiling and the tests. */
export const CHECK_MS = 5 * 60_000;
/** What a failure sends back to the model and what the piece shows of a run. */
const LOG_CHARS = 6_000, SHOWN_LINES = 30;
/** Fixes after a failed check. */
export const FIXES = 3;

const FILE = /^#{2,4}\s+`?([^\s`]+)`?\s*\n+```[^\n]*\n([\s\S]*?)\n```/gm;
const SAFE = /^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[\w@.-][\w@./-]*$/; // relative, no "..", no spaces

/** Pure: the files a code piece wrote, each a "### path" heading over one fenced block; a later file of the same path wins. */
export function filesOf(body: string): CodeFile[] {
  const byPath = new Map<string, string>();
  for (const m of body.matchAll(FILE)) { const p = m[1]!; if (SAFE.test(p) && (p.includes(".") || p === "Makefile")) byPath.set(p, `${m[2]!}\n`); } // a path names a file, not a heading word
  return [...byPath].map(([path, text]) => ({ path, text }));
}

/** Pure: the command that installs and tests the project, or null when it has no way to run its tests. */
export function checkCommand(files: CodeFile[]): string | null {
  const has = (p: string) => files.some((f) => f.path === p);
  if (has("package.json")) return "npm install --no-audit --no-fund --loglevel=error && npm test";
  const pyTests = files.some((f) => /(^|\/)(test_[^/]*|[^/]*_test)\.py$/.test(f.path));
  if (pyTests) return `${has("requirements.txt") ? "pip install -q -r requirements.txt && " : ""}pip install -q pytest && python3 -m pytest -q`;
  return null;
}

const tail = (s: string, n: number) => (s.length > n ? `…${s.slice(-n)}` : s);

/** Writes the files into a fresh sandbox and runs the check; never throws. */
export async function checkCode(files: CodeFile[]): Promise<Checked> {
  const port = sandbox();
  if (!port?.shell) return { ran: false, why: "there is no sandbox on this host" };
  const cmd = checkCommand(files);
  if (!cmd) return { ran: false, why: "the code has no test command (a package.json with a test script, or pytest tests)" };
  let s: ShellSession | null = null;
  try {
    s = await port.shell();
    for (const f of files) await s.write(f.path, f.text);
    const r = await s.exec(cmd, CHECK_MS);
    const out = r.out.split("\n").filter((l) => !/^npm notice/.test(l)).join("\n").trim(); // npm's own update notices say nothing about the code
    return { ran: true, ok: r.exit === 0, log: tail(out, LOG_CHARS), cmd };
  } catch (e) {
    log.warn({ err: String((e as Error)?.message ?? e).slice(0, 300) }, "code check sandbox failed");
    return { ran: false, why: "the sandbox did not answer" };
  } finally { await s?.close(); }
}

const lastLines = (s: string) => s.split("\n").slice(-SHOWN_LINES).join("\n");
const block = (s: string) => `\`\`\`text\n${lastLines(s).replace(/```/g, "'''")}\n\`\`\``;

/** Checks the code and has it fixed until its tests pass, FIXES times at most: the body to keep and the section saying what happened.
 *  `fix` asks the model for the whole piece again given the failure; null when it could not. */
export async function verified(body: string, fix: (failure: string, body: string) => Promise<string | null>): Promise<{ body: string; note: string }> {
  let now = body;
  for (let round = 0; ; round++) {
    const c = await checkCode(filesOf(now));
    if (!c.ran) return { body: now, note: `\n\n## Checked in a sandbox\nNot run: ${c.why}.` };
    const fixed = round ? ` after ${round === 1 ? "one fix" : `${round} fixes`}` : "";
    if (c.ok) return { body: now, note: `\n\n## Checked in a sandbox\nBuilt and every test passed${fixed} in a clean sandbox (\`${c.cmd}\`):\n${block(c.log)}` };
    if (round >= FIXES) return { body: now, note: `\n\n## Checked in a sandbox\nThe tests still fail after ${FIXES} fixes, so a developer should finish it. What they say:\n${block(c.log)}` };
    const next = await fix(c.log, now);
    if (!next) return { body: now, note: `\n\n## Checked in a sandbox\nThe tests failed and the fix did not come back, so a developer should finish it. What they say:\n${block(c.log)}` };
    now = next;
  }
}
