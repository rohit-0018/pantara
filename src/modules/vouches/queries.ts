import { db } from "@/core/db/client";

/** Confirmed vouches on a company's record; offered ones exist only as the recipient's request (SPEC §Vouches · 2, 5). */
export async function vouchesOn(companyId: string) {
  return db().selectFrom("vouches as v").innerJoin("companies as c", "c.id", "v.from_company_id").innerJoin("fields as f", "f.id", "v.field_id")
    .select(["v.id", "v.year", "v.confirmed_at", "c.name as from_name", "c.handle as from_handle", "f.name as field_name"]).where("v.to_company_id", "=", companyId).where("v.state", "=", "confirmed").orderBy("v.confirmed_at", "desc").execute();
}
/** The offerer's own list. An ignored offer reads as still offered: the offerer is never told it was refused (SPEC §Vouches · 4). */
export async function vouchesBy(companyId: string) {
  const rows = await db().selectFrom("vouches as v").innerJoin("companies as c", "c.id", "v.to_company_id").innerJoin("fields as f", "f.id", "v.field_id")
    .select(["v.id", "v.year", "v.state", "v.offered_at", "c.name as to_name", "c.handle as to_handle", "f.name as field_name"]).where("v.from_company_id", "=", companyId).where("v.state", "in", ["offered", "ignored", "confirmed", "superseded"]).orderBy("v.offered_at", "desc").execute();
  return rows.map((r) => (r.state === "ignored" ? { ...r, state: "offered" as const } : r));
}
export async function pairVouch(a: string, b: string) {
  return db().selectFrom("vouches").select(["id", "from_company_id", "to_company_id", "state"]).where("state", "in", ["confirmed", "superseded"])
    .where((eb) => eb.or([eb.and([eb("from_company_id", "=", a), eb("to_company_id", "=", b)]), eb.and([eb("from_company_id", "=", b), eb("to_company_id", "=", a)])])).execute();
}
