// The brick board's ready check (Kirill 2026-12-08: "before any piece reaches a person, it must pass a readiness check"): six parts, the
// two Pantara cannot read yet said as coming soon and left out of Ready, a missing part saying who it waits on, and unready bricks last.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { readiness, boardOrder } from "../ui/brick/readiness";
import { ReadyGrid } from "../ui/brick/parts";

const full = { description: "Write the launch email in our tone.", criteria: 3, held: true, deadline: new Date("2030-01-01") };

describe("the ready check", () => {
  it("is ready when every part it can read is there; the draft and access are coming soon and not counted", () => {
    // @spec Bricks · readiness (Kirill 2026-12-08)
    const r = readiness(full);
    expect(r.parts.map((p) => p.label)).toEqual(["Context", "AI draft", "Access", "Checklist", "Price held", "Deadline"]);
    expect(r.parts.filter((p) => p.state === "soon").map((p) => p.key)).toEqual(["draft", "access"]);
    expect(r).toMatchObject({ n: 4, of: 4, ready: true });
  });

  it("a missing part says who it waits on, and the brick is not ready", () => {
    const r = readiness({ ...full, description: " ", criteria: 0, held: false });
    expect(r.ready).toBe(false);
    expect(r.parts.find((p) => p.key === "context")).toMatchObject({ state: "missing", wait: "Waiting on the owner" });
    expect(r.parts.find((p) => p.key === "price")).toMatchObject({ state: "missing", wait: "Owner to fund" });
    expect(r.parts.find((p) => p.key === "checklist")?.state).toBe("missing");
  });

  it("a project's objective counts as context when the job has no brief of its own", () => {
    expect(readiness({ ...full, description: null, objective: "Open a second shop" }).parts[0]!.state).toBe("ready");
  });

  it("orders the board: ready first, a project's step before a lone job, a waiting step and the unready last", () => {
    const b = (name: string, o: { ready?: boolean; project?: boolean; waits?: number }) => ({ name, ready: readiness({ ...full, held: o.ready ?? true }), project: o.project ? {} : null, deadline: null, waits: o.waits ?? 0 });
    const list = [b("unready", { ready: false }), b("lone", {}), b("waiting", { project: true, waits: 1 }), b("step", { project: true })].sort(boardOrder);
    expect(list.map((x) => x.name)).toEqual(["step", "lone", "waiting", "unready"]);
  });

  it("draws six cells, each saying its state to a screen reader, with no sentence under them", () => {
    const html = renderToStaticMarkup(<ReadyGrid parts={readiness({ ...full, held: false }).parts} big />);
    expect(html.match(/class="bk-cell"/g)).toHaveLength(6);
    expect(html).toContain("Price held<span class=\"sr-only\">: missing</span>");
    expect(html).toContain("AI draft<span class=\"sr-only\">: coming soon</span>");
    expect(html).toContain("Owner to fund");
    expect(html).not.toMatch(/[–—]/);
  });
});
