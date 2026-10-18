import { describe, it, expect } from "vitest";
import { z } from "zod";
import { plainIssue, fieldOf, defineAct } from "@/core/act";
describe("input refusals in words", () => {
  it("names the field as the form does and says the rule in a sentence", () => {
    expect(plainIssue(["fieldId"], "String must contain at least 2 character(s)")).toBe("Field is needed.");
    expect(plainIssue(["criteria", 1, "text"], "String must contain at least 3 character(s)")).toBe("Criterion 2 needs at least 3 characters.");
    expect(plainIssue(["deadline"], "Invalid date")).toBe("Deadline is not a date.");
    expect(plainIssue(["visibility"], "Invalid enum value. Expected 'public' | 'members', received 'x'")).toBe("Visibility is not one of the choices.");
  });
  it("names a field by its label, never its schema key, and never repeats zod's own words (design/22 A13, A17)", () => {
    expect(plainIssue(["url"], "String must contain at most 500 character(s)")).toBe("Link is too long (at most 500 characters).");
    expect(plainIssue(["companyName"], "String must contain at most 120 character(s)")).toBe("Name is too long (at most 120 characters).");
    expect(plainIssue(["confirm"], 'Invalid literal value, expected "delete my account"')).toBe('Confirm must be typed exactly as "delete my account".');
    expect(plainIssue(["url"], "Invalid url")).toBe("Link is not a web address.");
  });
  it("names the form field a refusal is about, so the form can mark and focus it (25 X-4)", async () => {
    expect(fieldOf(["price"])).toBe("price");
    expect(fieldOf(["criteria", 1, "text"])).toBe("criteria.1");
    expect(fieldOf(["body", "title"])).toBe("title");
    expect(fieldOf([])).toBeNull();
    const act = defineAct({ name: "test.fieldOfRefusal", input: z.object({ title: z.string().min(3), price: z.string() }), requires: "none", run: async () => ({ ok: true as const, says: "done" }) });
    expect(await act({ title: "ab", price: "1" }, { actor: null })).toMatchObject({ ok: false, code: "input", field: "title", says: "Title needs at least 3 characters." });
  });
});
