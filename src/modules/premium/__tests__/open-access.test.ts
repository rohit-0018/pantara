// While testing is open (OPEN_ACCESS, Rohit 2026-10-27) every company on Free is on House with House's credits for the month; a paid or
// operator-set plan is left as it is; off, nothing moves.
import { describe, it, expect, afterEach, vi } from "vitest";
import { db, tx } from "@/core/db/client";
import { _resetEnvForTests } from "@/core/env";
import { openAccess } from "@/core/plans";
import { creditsAvailable } from "@/core/ports/engine";
import { enqueue, runOnce } from "@/core/jobs";
import { createCompany } from "@/modules/companies/acts/create";
import { subscribe } from "../acts/plans";
import "../jobs";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { readFileSync } from "node:fs";
import { sql } from "kysely";

const planOf = async (id: string) => (await db().selectFrom("companies").select("plan").where("id", "=", id).executeTakeFirstOrThrow()).plan;
const open = (on: boolean) => { vi.stubEnv("OPEN_ACCESS", on ? "true" : "false"); _resetEnvForTests(); };
afterEach(() => { vi.unstubAllEnvs(); _resetEnvForTests(); });

describe("open access for testing", () => {
  it("off, nothing moves", async () => {
    open(false);
    const p = await makePerson(); const co = await makeCompany(p.id);
    expect(await tx((t) => openAccess(t, co.id))).toBe(false);
    expect(await planOf(co.id)).toBe("standard");
  });

  it("on, a Free company goes to House with House's month of credits, once; the hourly job moves the rest; Operator is left alone", async () => {
    open(true);
    const p = await makePerson(); const co = await makeCompany(p.id);
    const before = await creditsAvailable(db(), co.id);
    expect(await tx((t) => openAccess(t, co.id))).toBe(true);
    expect(await planOf(co.id)).toBe("house");
    const house = (await db().selectFrom("plans").select("credits_monthly").where("code", "=", "house").executeTakeFirstOrThrow()).credits_monthly;
    expect(await creditsAvailable(db(), co.id)).toBe(house);
    expect(house).toBeGreaterThan(before);
    expect(await tx((t) => openAccess(t, co.id))).toBe(false); // never twice
    expect(await creditsAvailable(db(), co.id)).toBe(house);

    const q = await makePerson(); const other = await makeCompany(q.id);
    const r = await makePerson(); const paid = await makeCompany(r.id);
    await db().updateTable("companies").set({ plan: "operator" }).where("id", "=", paid.id).execute();
    await enqueue("premium.openAccess"); await runOnce(10_000, "test");
    expect(await planOf(other.id)).toBe("house");
    expect(await planOf(paid.id)).toBe("operator");
  });

  it("on, a company made now starts on House", async () => {
    open(true);
    const p = await makePerson();
    const out = shows(await createCompany({ kind: "company", name: "Open Testing Co", handle: `open-testing-${Date.now() % 1e6}` }, { actor: await actorFor(p.id) })) as { companyId: string };
    expect(await planOf(out.companyId)).toBe("house");
  });
  it("on, a move to Free is refused with why, since the hourly job would put the company back on House (live QA 2026-12-11 #27)", async () => {
    open(true);
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    await tx((t) => openAccess(t, co.id));
    expect(await subscribe({ plan: "standard" }, { actor })).toMatchObject({ ok: false, code: "open-access" });
    expect(await planOf(co.id)).toBe("house");
  });

  it("keeps the Free test company of migration 0143 on Free, owned by the owner of Harbor Mint Labs; a database without that company gets nothing; down lets it move up", async () => {
    // @spec user 2026-12-14 · a company kept on Free while testing is open, to check the Free limits on the live site
    open(true);
    const up = readFileSync("db/migrations/0143_free_plan_test_company.up.sql", "utf8");
    await sql.raw(up).execute(db()); // no Harbor Mint Labs yet: nothing is made
    expect(await db().selectFrom("companies").select("id").where("handle", "=", "freeplantest-qa").execute()).toEqual([]);
    const p = await makePerson(); const harbor = await makeCompany(p.id);
    await db().updateTable("companies").set({ name: "Harbor Mint Labs" }).where("id", "=", harbor.id).execute();
    await sql.raw(up).execute(db());
    await sql.raw(up).execute(db()); // twice is the same as once
    const free = await db().selectFrom("companies").select(["id", "plan"]).where("handle", "=", "freeplantest-qa").executeTakeFirstOrThrow();
    expect(free.plan).toBe("standard");
    expect(await db().selectFrom("memberships").select(["person_id", "role"]).where("company_id", "=", free.id).execute()).toEqual([{ person_id: p.id, role: "owner" }]);
    expect(await tx((t) => openAccess(t, free.id))).toBe(false);
    expect(await planOf(free.id)).toBe("standard");
    expect(await tx((t) => openAccess(t, harbor.id))).toBe(true); // every other Free company still goes up
    await sql.raw(readFileSync("db/migrations/0143_free_plan_test_company.down.sql", "utf8")).execute(db()); // down: the skip goes, the company moves up
    expect(await tx((t) => openAccess(t, free.id))).toBe(true);
  });
});
