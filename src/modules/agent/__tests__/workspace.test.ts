// The code workspace (design/31 G11; Jamie, client chat 2026-12-01: "write code directly into the terminal"): on Operator and House the Studio
// writes files and runs commands in a sandbox kept with the conversation, draws each command as a terminal, starts a server at a preview link,
// and hands the code over as a zip; Free is told it comes with those plans; the next message comes back to the same sandbox.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { setWorkspaceForTests, APP_DIR, type WorkspacePort, type ShellOut } from "@/core/ports/sandbox";
import { _resetStudioToolsForTests } from "@/core/agent/switches";
import { runTurn } from "../loop";
import { say } from "../acts/say";
import { appPath, WORKSPACE_LINE, WORKSPACE_PLAN_LINE } from "../general/workspace";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

/** A workspace that records what it was asked and answers commands from `answer`. */
function fakeWorkspace(answer: (cmd: string) => ShellOut = () => ({ exitCode: 0, stdout: "", stderr: "" })) {
  const seen = { opened: [] as (string | null)[], files: new Map<string, string>(), cmds: [] as { cmd: string; cwd?: string }[] };
  let n = 0;
  const port: WorkspacePort = {
    name: "fake",
    async open(id) {
      seen.opened.push(id);
      const sid = id ?? `sbx-${++n}`;
      return { fresh: !id, ws: {
        id: sid,
        async sh(cmd, o) { seen.cmds.push({ cmd, cwd: o?.cwd }); if (cmd.includes("pantara-zip.py")) return { exitCode: 0, stdout: "3\n", stderr: "" }; if (cmd.includes("curl -s -o /dev/null")) return { exitCode: 0, stdout: "up\n", stderr: "" }; return answer(cmd); },
        async write(path, content) { seen.files.set(path, content); },
        async read() { return Buffer.concat([Buffer.from("PK\x03\x04"), Buffer.alloc(40, 3)]); },
        host(p) { return `${p}-${sid}.e2b.app`; },
      } };
    },
  };
  return { port, seen };
}

const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });

async function member(plan: "standard" | "operator" | "house") {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().updateTable("companies").set({ plan }).where("id", "=", co.id).execute();
  return { actor: await actorFor(p.id, co.id, "owner"), co };
}
async function turn(actor: Awaited<ReturnType<typeof member>>["actor"], message: string, threadId: string | null = null) {
  const s = shows(await say({ threadId, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
  return { ...(await runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds: [], emit: () => {} })), threadId: s.threadId };
}

beforeEach(() => _resetStudioToolsForTests());
afterEach(() => { setEngineForTests(null); setWorkspaceForTests(null); _resetStudioToolsForTests(); });

describe("the code workspace", () => {
  it("on Operator: writes, runs, starts a server at a preview link, hands the code over, and draws each step as a terminal", async () => {
    const { port, seen } = fakeWorkspace((cmd) => cmd === "npm test" ? { exitCode: 1, stdout: "1 failing", stderr: "AssertionError" } : cmd.startsWith("tail -c") ? { exitCode: 0, stdout: "listening on 3000", stderr: "" } : { exitCode: 0, stdout: "added 57 packages", stderr: "" });
    setWorkspaceForTests(port);
    const { actor, co } = await member("operator");
    const got: Record<string, string> = {};
    let tools: string[] = []; let system = "";
    setEngineForTests(model(async (req) => {
      tools = req.tools.map((t) => t.name); system = req.system;
      got.write = await req.call("write_file", { path: "server.js", content: "require('http').createServer((q,s)=>s.end('hi')).listen(3000)\n" });
      got.install = await req.call("terminal", { command: "npm install express" });
      got.test = await req.call("terminal", { command: "npm test" });
      got.serve = await req.call("terminal", { command: "node server.js", background: true, port: 3000 });
      got.zip = await req.call("hand_over_code", { name: "Coffee Shop" });
      return "Built and running.";
    }));
    const r = await turn(actor, "build me a small node server for my coffee shop and run it");
    expect(tools).toEqual(expect.arrayContaining(["terminal", "write_file", "hand_over_code"]));
    expect(system).toContain(WORKSPACE_LINE);
    expect(WORKSPACE_LINE).toMatch(/A website is always a Pantara AI piece[^;]*;[^.]*only when they ask for its code, React or Next, or a backend/);
    expect(WORKSPACE_LINE).toMatch(/never shown or printed[\s\S]*reduced-motion/);
    expect(seen.files.has("/home/user/SITE_GUIDE.md")).toBe(false); // owner 2026-12-03: the guide was cat-ed into the member's terminal
    expect(seen.files.get(`${APP_DIR}/server.js`)).toContain("listen(3000)");
    expect(got.install).toContain("added 57 packages");
    expect(got.test).toContain("exit code 1"); // a failure is read back, never thrown
    expect(got.serve).toContain("https://3000-sbx-1.e2b.app");
    expect(got.zip).toContain("coffee-shop.zip");
    const terms = r.parts.filter((p) => p.type === "terminal");
    expect(terms.map((t) => (t as { cmd: string }).cmd)).toEqual(["write server.js", "npm install express", "npm test", "node server.js &", "zip coffee-shop.zip"]);
    expect(terms[2]).toMatchObject({ exitCode: 1 });
    expect(r.parts).toContainEqual({ type: "preview", url: "https://3000-sbx-1.e2b.app", port: 3000 });
    expect(r.parts.some((p) => p.type === "file" && p.name === "coffee-shop.zip")).toBe(true);
    // kept with the conversation, and the next message comes back to the same sandbox
    expect(await db().selectFrom("agent_workspaces").select(["sandbox_id", "company_id"]).where("thread_id", "=", r.threadId).executeTakeFirst()).toEqual({ sandbox_id: "sbx-1", company_id: co.id });
    setEngineForTests(model(async (req) => { await req.call("terminal", { command: "ls" }); return "Here."; }));
    await turn(actor, "what files are there?", r.threadId);
    expect(seen.opened).toEqual([null, "sbx-1"]);
  });

  it("on Free: not offered, the prompt says it comes with Operator and House, and a call is refused in a sentence", async () => {
    const { port, seen } = fakeWorkspace();
    setWorkspaceForTests(port);
    const { actor } = await member("standard");
    let tools: string[] = []; let system = ""; let said = "";
    setEngineForTests(model(async (req) => { tools = req.tools.map((t) => t.name); system = req.system; said = await req.call("terminal", { command: "ls" }); return "Here is the code."; }));
    await turn(actor, "build me an app");
    expect(tools).not.toContain("terminal");
    expect(system).toContain(WORKSPACE_PLAN_LINE);
    expect(said).toMatch(/Operator and House/);
    expect(seen.opened).toEqual([]);
  });

  it("without a host key it is never offered, on any plan", async () => {
    const { actor } = await member("house");
    let tools: string[] = [];
    setEngineForTests(model(async (req) => { tools = req.tools.map((t) => t.name); return "ok"; }));
    await turn(actor, "build me an app");
    expect(tools).not.toContain("terminal");
  });

  it("keeps every path inside the app", () => {
    expect(appPath("src/index.js")).toBe(`${APP_DIR}/src/index.js`);
    expect(appPath("./a//b")).toBe(`${APP_DIR}/a/b`);
    expect(appPath("")).toBe(APP_DIR);
    expect(appPath("../etc/passwd")).toBeNull();
    expect(appPath("a/../../x")).toBeNull();
    expect(appPath(`${APP_DIR}/src/a.js`)).toBe(`${APP_DIR}/src/a.js`); // the absolute path it was told about, not nested in itself
    expect(appPath("/etc/passwd")).toBeNull();
  });
});
