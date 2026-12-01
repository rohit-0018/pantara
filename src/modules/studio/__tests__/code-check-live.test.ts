// Pantara AI's code check against E2B itself (design/19): a small npm project is installed from the registry and its tests run in the
// shell sandbox, a failing test is reported as failing, and a host off the allow list is not reached. Skipped unless asked:
// `E2B_LIVE_TEST=true npx vitest run src/modules/studio/__tests__/code-check-live.test.ts`
import { describe, it, expect } from "vitest";
import { checkCode } from "../code-check";
import { sandbox } from "@/core/ports/sandbox";
import { env } from "@/core/env";

const pkg = JSON.stringify({ name: "c", version: "1.0.0", private: true, scripts: { test: "node test.js" }, dependencies: { "left-pad": "1.3.0" } });

describe.skipIf(!env().E2B_API_KEY || !env().E2B_LIVE_TEST)("the code check, live", () => {
  it("installs from npm and passes, fails a failing test, and reaches no other host", async () => {
    const ok = await checkCode([{ path: "package.json", text: pkg }, { path: "test.js", text: "const p = require('left-pad'); if (p('1', 3, '0') !== '001') process.exit(1); console.log('ok');\n" }]);
    expect(ok).toMatchObject({ ran: true, ok: true });
    const bad = await checkCode([{ path: "package.json", text: pkg }, { path: "test.js", text: "console.log('nope'); process.exit(2);\n" }]);
    expect(bad).toMatchObject({ ran: true, ok: false });
    const s = await sandbox()!.shell!();
    try {
      const out = await s.exec("curl -s -m 8 -o /dev/null -w '%{http_code}' https://example.com || echo blocked", 30_000);
      expect(out.out).not.toMatch(/^200/);
    } finally { await s.close(); }
  }, 300_000);
});
