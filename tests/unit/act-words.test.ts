import { describe, it, expect } from "vitest";
import { plainIssue } from "@/core/act";
describe("input refusals in words", () => {
  it("names the field as the form does and says the rule in a sentence", () => {
    expect(plainIssue(["fieldId"], "String must contain at least 2 character(s)")).toBe("Field is needed.");
    expect(plainIssue(["criteria", 1, "text"], "String must contain at least 3 character(s)")).toBe("Criterion 2 needs at least 3 characters.");
    expect(plainIssue(["deadline"], "Invalid date")).toBe("Deadline is not a date.");
    expect(plainIssue(["visibility"], "Invalid enum value. Expected 'public' | 'members', received 'x'")).toBe("Visibility is not one of the choices.");
  });
});
