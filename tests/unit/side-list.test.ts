import { describe, it, expect } from "vitest";
import { pinnedFirst, parseSections } from "@/modules/agent/ui/sideList";

const rows = Array.from({ length: 8 }, (_, i) => ({ id: `r${i}` }));

describe("Studio sidebar lists", () => {
  it("puts pinned rows first, latest pin on top, and leaves the rest in order", () => {
    expect(pinnedFirst(rows, ["r5", "r2"]).map((r) => r.id)).toEqual(["r5", "r2", "r0", "r1", "r3", "r4", "r6", "r7"]);
    expect(pinnedFirst(rows, ["gone"])).toEqual(rows);
    expect(pinnedFirst(rows, [])).toEqual(rows);
  });

  it("reads the saved section state, ignoring what it does not know", () => {
    expect(parseSections(undefined)).toEqual({ conversations: true, plans: false, projects: true, work: true });
    expect(parseSections('{"conversations":false,"plans":true,"x":false,"work":"no"}')).toEqual({ conversations: false, plans: true, projects: true, work: true });
    expect(parseSections("{broken")).toEqual(parseSections(undefined));
  });
});
