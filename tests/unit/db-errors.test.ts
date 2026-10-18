import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { isDbError } from "@/core/errors";
import { makeCompany, makePerson } from "../setup/helpers";

describe("database errors are matched by SQLSTATE and constraint, not by words in the message (26 Q-27)", () => {
  it("the last-owner trigger's raise is matched exactly; a different error that mentions the words is not", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id);
    const e = await db().updateTable("memberships").set({ role: "manager" }).where("company_id", "=", co.id).execute().then(() => null, (x: unknown) => x);
    expect(isDbError(e, { code: "P0001", message: "last_owner" })).toBe(true);
    expect(isDbError(e, { code: "23514", constraint: "project_dependencies_cycle" })).toBe(false);
    expect(isDbError(Object.assign(new Error("a loop in last_owner handling"), { code: "XX000" }), { code: "P0001", message: "last_owner" })).toBe(false);
    expect(isDbError(Object.assign(new Error("that dependency would make a loop"), { code: "23514", constraint: "something_else" }), { code: "23514", constraint: "project_dependencies_cycle" })).toBe(false);
    expect(isDbError(Object.assign(new Error("x"), { code: "23514", constraint: "project_dependencies_cycle" }), { code: "23514", constraint: "project_dependencies_cycle" })).toBe(true);
    expect(isDbError(null, { code: "P0001" })).toBe(false); expect(isDbError("last_owner", { code: "P0001" })).toBe(false);
  });
});
