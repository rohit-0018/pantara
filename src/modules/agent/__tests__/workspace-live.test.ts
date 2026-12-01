// The real E2B code workspace (design/31 G11), against E2B itself: a file written, packages installed from the internet, a server started in
// the background answering at its public preview link, and the same files there when the conversation comes back to it. Skipped unless asked:
// `E2B_LIVE_TEST=true npx vitest run src/modules/agent/__tests__/workspace-live.test.ts` (the key from .env.local)
import { describe, it, expect } from "vitest";
import { workspacePort, APP_DIR } from "@/core/ports/sandbox";
import { ZIPPER } from "../general/workspace";
import { env } from "@/core/env";

describe.skipIf(!env().E2B_API_KEY || !env().E2B_LIVE_TEST)("the code workspace, live", () => {
  it("writes, installs, serves at a preview link, and keeps its files for the next message", async () => {
    const port = workspacePort()!;
    const { ws, fresh } = await port.open(null);
    expect(fresh).toBe(true);
    let id = ws.id;
    try {
      const v = await ws.sh("node -v && npm -v && python3 --version");
      expect(v.exitCode).toBe(0);
      await ws.write(`${APP_DIR}/package.json`, JSON.stringify({ name: "check", version: "1.0.0", private: true }));
      await ws.write(`${APP_DIR}/server.js`, "const express = require('express'); const a = express(); a.get('/', (q, s) => s.send('pantara workspace ok')); a.listen(3000, '0.0.0.0');\n");
      const install = await ws.sh("npm install express --silent --no-audit --no-fund");
      expect(install.exitCode, install.stderr).toBe(0);
      await ws.sh("nohup node server.js > /tmp/s.log 2>&1 &");
      const up = await ws.sh("for i in $(seq 1 20); do curl -s -m 2 http://127.0.0.1:3000 && break; sleep 1; done", { timeoutMs: 40_000 });
      expect(up.stdout).toContain("pantara workspace ok");
      const res = await fetch(`https://${ws.host(3000)}`);
      const body = await res.text();
      expect(body).toContain("pantara workspace ok");
      // the hand-over zip: the app's files, never node_modules
      await ws.write("/tmp/pantara-zip.py", ZIPPER);
      const zipped = await ws.sh("python3 /tmp/pantara-zip.py /tmp/check.zip");
      expect(zipped.exitCode, zipped.stderr).toBe(0);
      expect(Number(zipped.stdout.trim())).toBe(3); // package.json, server.js, package-lock.json
      const listed = await ws.sh("python3 -c 'import zipfile; print(\"\\n\".join(zipfile.ZipFile(\"/tmp/check.zip\").namelist()))'");
      expect(listed.stdout).toContain("server.js");
      expect(listed.stdout).not.toContain("node_modules");
      const failing = await ws.sh("node -e \"process.exit(3)\"");
      expect(failing.exitCode).toBe(3);
      // the next message: the same sandbox, the same files
      const again = await port.open(id);
      expect(again.fresh).toBe(false);
      expect(again.ws.id).toBe(id);
      expect((await again.ws.read(`${APP_DIR}/server.js`)).toString()).toContain("pantara workspace ok");
      id = again.ws.id;
    } finally {
      const { Sandbox } = await import("@e2b/code-interpreter");
      await Sandbox.kill(id, { apiKey: env().E2B_API_KEY }).catch(() => {});
    }
  }, 180_000);
});
