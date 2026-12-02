// Owner 2026-12-03: the workspace's shell commands stay out of sight until asked for.
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Terminal } from "../ui/TurnParts";

const run = (cmd: string, exitCode: number | null) => ({ type: "terminal" as const, cmd, out: "ok", exitCode });
const html = (runs: ReturnType<typeof run>[]) => renderToStaticMarkup(<Terminal runs={runs} />);

describe("the workspace terminal card", () => {
  it("is a closed details with one summary line and the step count", () => {
    const h = html([run("npm i three", 0), run("npm run build", 0)]);
    expect(h).toMatch(/<details(?![^>]*\sopen)/);
    expect(h).toContain("Built and checked in the workspace");
    expect(h).toContain("2 steps");
    expect(h).toContain("Show the steps");
    expect(h).toContain("tap-44");
    expect(h).not.toContain('role="status"');
  });
  it("says it is building while a step runs", () => {
    expect(html([run("npm i", null)])).toContain("Building in the workspace…");
  });
  it("keeps a plain failure note outside the collapsed part", () => {
    const h = html([run("npm run build", 1)]);
    expect(h).toContain("One step did not work");
    expect(h.indexOf("One step did not work")).toBeGreaterThan(h.indexOf("</details>"));
  });
});
