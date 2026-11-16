import { describe, expect, it } from "vitest";
import { parentRoute } from "@/ui/parent-route";

describe("parentRoute", () => {
  it("goes one level up", () => {
    expect(parentRoute("/studio/P-1")).toBe("/studio");
    expect(parentRoute("/projects/PR-1")).toBe("/projects");
    expect(parentRoute("/jobs/J-1/edit")).toBe("/jobs/J-1");
    expect(parentRoute("/money/invoices/INV-1")).toBe("/money?tab=invoices");
  });
  it("sends a top-level page home and Home nowhere", () => {
    expect(parentRoute("/market")).toBe("/");
    expect(parentRoute("/")).toBeNull();
  });
  it("skips places with no index page", () => {
    expect(parentRoute("/jobs/J-1")).toBe("/market");
    expect(parentRoute("/record/acme")).toBe("/directory");
  });
});
