// @spec §A job · 4 · status report 2026-12-11, B20: company set-up is work anyone may take; what was already written moves with its type
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

const up = readFileSync(path.resolve(__dirname, "../../../../db/migrations/0131_company_set_up_field.up.sql"), "utf8");

describe("0131, company set-up out of Legal", () => {
  it("moves the type and the open job nobody took; a job already taken keeps the field it was agreed in", async () => {
    const color = { hue_solid: "#27408b", hue_room: "#e2e7f3", hue_deep: "#1a2b5c" };
    await db().insertInto("fields").values([{ id: "LE", name: "Legal", requires_licence_kind: "sra", position: 6, ...color }, { id: "GN", name: "Other work", position: 12, ...color }]).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("job_types").values([{ code: "LEG.EW.ENTITY", field_id: "LE", name: "Entity formation and structuring" }, { code: "LEG.EW.LEASE", field_id: "LE", name: "Lease review" }] as never).onConflict((oc) => oc.column("code").doUpdateSet({ field_id: "LE" })).execute();
    const a = await makeCompany((await makePerson()).id), b = await makeCompany((await makePerson()).id);
    const job = async (code: string, o: Record<string, unknown> = {}) => { const id = crypto.randomUUID(); await db().insertInto("jobs").values({ id, code: `J-${id.slice(0, 7).toUpperCase()}`, company_id: a.id, field_id: "LE", job_type_code: code, title: "Work", price: 1000n, currency: "GBP", state: "open", ...o } as never).execute(); return id; };
    const open = await job("LEG.EW.ENTITY"), lease = await job("LEG.EW.LEASE"), taken = await job("LEG.EW.ENTITY", { state: "accepted", holder_company_id: b.id });
    await sql.raw(up).execute(db());
    const field = async (id: string) => (await db().selectFrom("jobs").select("field_id").where("id", "=", id).executeTakeFirstOrThrow()).field_id;
    expect([await field(open), await field(lease), await field(taken)]).toEqual(["GN", "LE", "LE"]);
    expect((await db().selectFrom("job_types").select("field_id").where("code", "=", "LEG.EW.ENTITY").executeTakeFirstOrThrow()).field_id).toBe("GN");
  });
});
