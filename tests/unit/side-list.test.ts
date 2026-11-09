import { describe, it, expect } from "vitest";
import { parseLast, parseSections } from "@/modules/agent/ui/sideList";

describe("Studio sidebar state", () => {
  it("reads the saved section state, ignoring what it does not know", () => {
    expect(parseSections(undefined)).toEqual({ pinned: true, projects: true, work: true, conversations: true, plans: false });
    expect(parseSections('{"conversations":false,"plans":true,"x":false,"work":"no"}')).toEqual({ pinned: true, projects: true, work: true, conversations: false, plans: true });
    expect(parseSections("{broken")).toEqual(parseSections(undefined));
  });

  it("reads where the Studio was last: a conversation or a project, nothing else", () => {
    const id = "01a19ca3-8e71-70e7-a470-c12cd18b840c";
    expect(parseLast(`c:${id}`)).toEqual({ kind: "c", id });
    expect(parseLast(`p:${id}`)).toEqual({ kind: "p", id });
    for (const bad of [undefined, "", id, `x:${id}`, "c:not-a-uuid", `c:${id}'; drop`]) expect(parseLast(bad), String(bad)).toBeNull();
  });
});
