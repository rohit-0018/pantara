// @spec QA 17 Dec · the Dock names a job page by the guide's own matcher, as the rail does: never "Edit a job"
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { guideFor } from "../guide";

describe("the Dock's page name", () => {
  it("reads the guide first, so a job page is not called Edit a job", () => {
    expect(guideFor("/jobs/J-ABCD123")?.name).toBeTruthy();
    expect(guideFor("/jobs/J-ABCD123")?.name).not.toBe("Edit a job");
    expect(readFileSync(path.resolve(__dirname, "../ui/Dock.tsx"), "utf8")).toMatch(/const name = bound\?\.name \?\? guideFor\(path\)\?\.name \?\? place\[path\]/);
  });
});
