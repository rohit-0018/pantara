// The real E2B sandbox behind run_code (design/31 G1), against E2B itself: it runs code, draws a chart, hands back a written file, and
// has no internet. Skipped unless a key is set and asked for:
// `E2B_API_KEY=… E2B_LIVE_TEST=true npx vitest run src/modules/agent/__tests__/e2b-live.test.ts`
import { describe, it, expect } from "vitest";
import { sandbox, OUT_DIR } from "@/core/ports/sandbox";
import { env } from "@/core/env";

describe.skipIf(!env().E2B_API_KEY || !env().E2B_LIVE_TEST)("e2b, live", () => {
  it("runs code, returns a chart and a file, and cannot reach the internet", async () => {
    const box = sandbox();
    expect(box?.name).toBe("e2b");
    const s = await box!.open();
    try {
      const sum = await s.run("print(sum(range(1, 101)))");
      expect(sum.error).toBeNull();
      expect(sum.stdout.trim()).toBe("5050");

      const chart = await s.run(`import matplotlib.pyplot as plt\nplt.plot([1, 2, 3], [3, 1, 2])\nplt.title("check")\nplt.show()\nopen("${OUT_DIR}/numbers.csv", "w").write("a,b\\n1,2\\n")`);
      expect(chart.error).toBeNull();
      expect(chart.pictures.length).toBeGreaterThan(0);
      expect(chart.pictures[0]!.mime).toBe("image/png");
      expect(chart.files.map((f) => f.name)).toEqual(["numbers.csv"]);
      expect(chart.files[0]!.bytes.toString()).toContain("1,2");

      const net = await s.run(`import urllib.request\ntry:\n    urllib.request.urlopen("https://example.com", timeout=5)\n    print("reached")\nexcept Exception as e:\n    print("blocked")`);
      expect(net.stdout.trim()).toBe("blocked");
    } finally { await s.close(); }
  }, 90_000);
});
