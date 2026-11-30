// Pantara AI's code built and tested in a sandbox (client 2026-11-30), against a fake sandbox: the network is never used here.
import { describe, it, expect, afterEach } from "vitest";
import { setSandboxForTests, type SandboxPort, type ExecOut } from "@/core/ports/sandbox";
import { filesOf, checkCommand, checkCode, verified, FIXES } from "../code-check";

const piece = (test = "assert(true)") => [
  "Overview of the coin.",
  "### package.json", "```json", `{ "scripts": { "test": "hardhat test" } }`, "```",
  "### contracts/Coin.sol", "```solidity", "contract Coin {}", "```",
  "### test/Coin.ts", "```typescript", test, "```",
  "## Run it", "```bash", "npm test", "```",
].join("\n");

/** A fake shell: records what was written and run, and answers each check from `answers` in turn. */
function fakeShell(answers: ExecOut[]) {
  const seen = { written: [] as string[], ran: [] as string[], closed: 0 };
  const port: SandboxPort = {
    name: "fake", open: async () => { throw new Error("not used"); },
    shell: async () => ({
      write: async (path) => { seen.written.push(path); },
      exec: async (cmd) => { seen.ran.push(cmd); return answers.shift() ?? { exit: 0, out: "" }; },
      close: async () => { seen.closed++; },
    }),
  };
  return { port, seen };
}

afterEach(() => setSandboxForTests(null));

describe("the code a piece wrote", () => {
  // @spec client 2026-11-30 · "use the sandbox along with it": the files under their "### path" headings, and how they are tested
  it("reads every file under its path and never a run command, a heading word or an unsafe path", () => {
    const files = filesOf(`${piece()}\n### ../etc/passwd\n\`\`\`text\nno\n\`\`\`\n### Overview\n\`\`\`text\nno\n\`\`\``);
    expect(files.map((f) => f.path)).toEqual(["package.json", "contracts/Coin.sol", "test/Coin.ts"]);
    expect(files[1]!.text).toBe("contract Coin {}\n");
  });

  it("is installed and tested with npm for a package.json, with pytest for Python tests, and not at all without either", () => {
    expect(checkCommand(filesOf(piece()))).toBe("npm install --no-audit --no-fund --loglevel=error && npm test");
    expect(checkCommand([{ path: "requirements.txt", text: "" }, { path: "tests/test_coin.py", text: "" }])).toBe("pip install -q -r requirements.txt && pip install -q pytest && python3 -m pytest -q");
    expect(checkCommand([{ path: "contracts/Coin.sol", text: "" }])).toBeNull();
  });
});

describe("built and tested in a sandbox", () => {
  it("writes the files, runs the tests once, closes the sandbox and keeps a passing piece as it is", async () => {
    const { port, seen } = fakeShell([{ exit: 0, out: "npm notice New major version of npm available\n3 passing" }]);
    setSandboxForTests(port);
    const v = await verified(piece(), async () => { throw new Error("no fix needed"); });
    expect(seen.written).toEqual(["package.json", "contracts/Coin.sol", "test/Coin.ts"]);
    expect(seen.ran).toHaveLength(1);
    expect(seen.closed).toBe(1);
    expect(v.body).toBe(piece());
    expect(v.note).toMatch(/## Checked in a sandbox\nBuilt and every test passed in a clean sandbox/);
    expect(v.note).toContain("3 passing");
    expect(v.note).not.toContain("npm notice"); // npm's update notices are left out of what the piece shows
  });

  it("sends a failure back to be fixed and keeps the fixed piece once its tests pass", async () => {
    const { port, seen } = fakeShell([{ exit: 1, out: "1 failing: supply" }, { exit: 0, out: "3 passing" }]);
    setSandboxForTests(port);
    const asked: string[] = [];
    const v = await verified(piece(), async (failure) => { asked.push(failure); return piece("assert(supply == 1e9)"); });
    expect(asked).toEqual(["1 failing: supply"]);
    expect(seen.ran).toHaveLength(2);
    expect(v.body).toContain("assert(supply == 1e9)");
    expect(v.note).toMatch(/every test passed after one fix/);
  });

  it(`stops after ${FIXES} fixes and says the tests still fail, with what they say`, async () => {
    const { port, seen } = fakeShell(Array.from({ length: FIXES + 1 }, (_, i) => ({ exit: 1, out: `boom ${i + 1}` })));
    setSandboxForTests(port);
    let fixes = 0;
    const v = await verified(piece(), async () => { fixes++; return piece(`fix ${fixes}`); });
    expect(fixes).toBe(FIXES);
    expect(seen.ran).toHaveLength(FIXES + 1);
    expect(v.note).toContain(`The tests still fail after ${FIXES} fixes, so a developer should finish it`);
    expect(v.note).toContain(`boom ${FIXES + 1}`);
  });

  it("says why when it cannot run: no sandbox, or no test command", async () => {
    setSandboxForTests(null);
    expect(await checkCode(filesOf(piece()))).toMatchObject({ ran: false });
    setSandboxForTests(fakeShell([]).port);
    const v = await verified("### contracts/Coin.sol\n```solidity\ncontract Coin {}\n```", async () => null);
    expect(v.note).toMatch(/Not run: the code has no test command/);
  });
});
