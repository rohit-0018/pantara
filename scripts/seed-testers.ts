// seed:testers — one account of every kind a tester needs, all on the local password, on a test database only (never production).
// Adds: an individual, an unconfirmed member, a person in two companies, and the demo companies' owners on the same password,
// so a tester can sign in as the other side of any job. Safe to run twice. Run after seed:local, seed:demo, seed:features.
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
const { env } = await import("../src/core/env");
if (!["local", "staging"].includes(env().APP_ENV)) { console.error("seed:testers runs only with APP_ENV=local or staging (a test host); never production"); process.exit(1); }
const { db } = await import("../src/core/db/client");
const { uuidv7 } = await import("../src/core/ids");
const { hashPassword } = await import("../src/core/secret");

const PASSWORD = "correct-horse-battery-staple";
const PW = await hashPassword(PASSWORD);
const ops = await db().selectFrom("persons").select("id").where("email", "=", "dev-ops@example.test").executeTakeFirst();

async function person(email: string, name: string, verified: boolean) {
  const got = await db().selectFrom("persons").select("id").where("email", "=", email).executeTakeFirst();
  if (got) { await db().updateTable("persons").set({ password_hash: PW }).where("id", "=", got.id).execute(); return got.id; }
  const id = uuidv7();
  await db().insertInto("persons").values({ id, email, name, password_hash: PW, verified_at: verified ? new Date() : null }).execute();
  return id;
}
async function company(handle: string, name: string, kind: "company" | "individual", extra: Record<string, string> = {}) {
  const got = await db().selectFrom("companies").select("id").where("handle", "=", handle).executeTakeFirst();
  if (got) return got.id;
  const id = uuidv7();
  await db().insertInto("companies").values({ id, handle, name, kind, ...extra }).execute();
  return id;
}
async function member(personId: string, companyId: string, role: "owner" | "manager" | "viewer") {
  const got = await db().selectFrom("memberships").select("id").where("person_id", "=", personId).where("company_id", "=", companyId).where("removed_at", "is", null).executeTakeFirst();
  if (!got) await db().insertInto("memberships").values({ id: uuidv7(), person_id: personId, company_id: companyId, role }).execute();
}
async function checked(personId: string, companyId: string) {
  const got = await db().selectFrom("identity_checks").select("id").where("person_id", "=", personId).where("state", "=", "passed").executeTakeFirst();
  if (!got && ops) await db().insertInto("identity_checks").values({ id: uuidv7(), person_id: personId, company_id: companyId, kind: "person", provider: "manual", state: "passed", checked_by: ops.id, checked_at: new Date(), notes: "seed:testers" }).execute();
}
async function fields(companyId: string, ids: string[]) {
  for (const f of ids) await db().insertInto("company_fields").values({ company_id: companyId, field_id: f, kind: "worked" }).onConflict((oc) => oc.doNothing()).execute();
}

// an individual: works under their own name
const solo = await person("dev-solo@example.test", "Sol Okafor", true);
const soloCo = await company("sol-okafor", "Sol Okafor", "individual", { trade: "Smart contract engineer", location: "Lagos", size: "1", description: "An individual account: one person, working under their own name." });
await member(solo, soloCo, "owner"); await checked(solo, soloCo); await fields(soloCo, ["PR", "SC"]);

// an unconfirmed member: signed in, reads everything, acts on nothing until the code (the verify page shows it on this host)
const fresh = await person("dev-new@example.test", "New Member", false);
const freshCo = await company("new-co", "New Co", "company", { trade: "Just joined", description: "Joined, email not confirmed yet." });
await member(fresh, freshCo, "owner");

// one person in two companies: owner of one, manager of Dev Co; "Act as" switches between them
const multi = await person("dev-multi@example.test", "Mo Two-Hats", true);
const multiCo = await company("two-hats", "Two Hats Studio", "company", { trade: "Design studio", location: "Manchester", size: "2-10", description: "Owned by a person who is also a manager at Dev Co." });
await member(multi, multiCo, "owner"); await checked(multi, multiCo); await fields(multiCo, ["DS", "FE"]);
const devco = await db().selectFrom("companies").select("id").where("handle", "=", "devco").executeTakeFirst();
if (devco) await member(multi, devco.id, "manager");

// the two sides of the money walk (design/22): a poster who funds and a holder who delivers, both identity-checked, on their own password
const WALK_PW = await hashPassword("Brick-Flow-2026!");
for (const w of [
  { email: "poster@pantara.test", name: "Amara Lindqvist", handle: "harbor-mint", co: "Harbor Mint Labs", extra: { trade: "Stablecoin issuer", location: "London", size: "11-50", description: "Issues a GBP-backed stablecoin; buys audits, contracts and legal work." }, fields: ["TK", "LE"] },
  { email: "builder@pantara.test", name: "Tomás Reyes", handle: "kestrel-audits", co: "Kestrel Audits", extra: { trade: "Smart contract security", location: "Lisbon", size: "2-10", description: "Audits Solidity and Move contracts; invariant suites, fuzzing, written reports." }, fields: ["SC", "PR"] },
]) {
  const pid = await person(w.email, w.name, true);
  await db().updateTable("persons").set({ password_hash: WALK_PW }).where("id", "=", pid).execute();
  const cid = await company(w.handle, w.co, "company", w.extra);
  await member(pid, cid, "owner"); await checked(pid, cid); await fields(cid, w.fields);
  // an audit firm takes Security & Audit work only with a licence somebody outside it confirmed (the field's door); Halide's owner confirms it
  if (w.handle === "kestrel-audits") {
    const has = await db().selectFrom("licences").select("id").where("company_id", "=", cid).where("kind", "=", "audit-firm").executeTakeFirst();
    const halide = await db().selectFrom("persons as p").innerJoin("memberships as m", "m.person_id", "p.id").select(["p.id", "m.company_id"]).where("p.email", "=", "demo-halide@demo.pantara.invalid").executeTakeFirst();
    if (!has && halide) await db().insertInto("licences").values({ id: uuidv7(), company_id: cid, kind: "audit-firm", number: "AF-2026-0417", confirmed_by_person_id: halide.id, confirmed_by_company_id: halide.company_id, confirmed_at: new Date() }).execute();
  }
}

// the demo companies' owners on the same password: sign in as the other side of a job
const demo = await db().selectFrom("persons").select(["id", "email"]).where("email", "like", "%@demo.pantara.invalid").execute();
for (const d of demo) await db().updateTable("persons").set({ password_hash: PW }).where("id", "=", d.id).execute();

console.log(`seed:testers ok: dev-solo (individual), dev-new (unconfirmed), dev-multi (two companies), ${demo.length} demo owners; password ${PASSWORD}; poster@ and builder@pantara.test on their own password`);
console.log(demo.map((d) => d.email).join("\n"));
process.exit(0);
