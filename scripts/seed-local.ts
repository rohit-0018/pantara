// seed:local — two accounts for working on a machine: a verified owner with a company and an operator.
// A test database only (APP_ENV local or staging): refuses production. Password for both: correct-horse-battery-staple.
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
const { env } = await import("../src/core/env");
if (!["local", "staging"].includes(env().APP_ENV)) { console.error("seed:local runs only with APP_ENV=local or staging (a test host); never production"); process.exit(1); }
const { db, tx } = await import("../src/core/db/client");
const { uuidv7 } = await import("../src/core/ids");
const { hashPassword } = await import("../src/core/secret");

const PASSWORD = "correct-horse-battery-staple";
async function person(email: string, name: string, operator: boolean) {
  const existing = await db().selectFrom("persons").select("id").where("email", "=", email).executeTakeFirst();
  if (existing) return existing.id;
  const id = uuidv7();
  await db().insertInto("persons").values({ id, email, password_hash: await hashPassword(PASSWORD), verified_at: new Date(), is_operator: operator, name }).execute();
  return id;
}
const owner = await person("dev-owner@example.test", "Dev Owner", false);
const ops = await person("dev-ops@example.test", "Ops Person", true);
let co = await db().selectFrom("companies").select("id").where("handle", "=", "devco").executeTakeFirst();
if (!co) {
  const id = uuidv7();
  await tx(async (t) => {
    await t.insertInto("companies").values({ id, handle: "devco", name: "Dev Co", trade: "Product engineering", location: "Bangalore", size: "2-10", description: "The company you sign in as on a local machine." }).execute();
    await t.insertInto("memberships").values({ id: uuidv7(), person_id: owner, company_id: id, role: "owner" }).execute();
  });
  co = { id };
} else {
  // a company made by an older version of this script: fill in what a record shows, without touching anything a person typed
  await db().updateTable("companies").set((eb) => ({ trade: eb.fn.coalesce("trade", eb.val("Product engineering")), location: eb.fn.coalesce("location", eb.val("Bangalore")), size: eb.fn.coalesce("size", eb.val("2-10")) })).where("id", "=", co.id).execute();
}
// the owner can accept work: a passed identity check, recorded by the local operator
const check = await db().selectFrom("identity_checks").select("id").where("person_id", "=", owner).where("state", "=", "passed").executeTakeFirst();
if (!check) await db().insertInto("identity_checks").values({ id: uuidv7(), person_id: owner, company_id: co.id, kind: "person", provider: "manual", state: "passed", checked_by: ops, checked_at: new Date(), notes: "seed:local" }).execute();
const known = new Set((await db().selectFrom("fields").select("id").execute()).map((f) => f.id));
for (const f of ["FE", "DS", "PR"].filter((x) => known.has(x))) await db().insertInto("company_fields").values({ company_id: co.id, field_id: f, kind: "worked" }).onConflict((oc) => oc.doNothing()).execute();
// a newcomer: a company with no jobs and no conversations, to see the places open one after another (search/unlock). Identity passed, so
// it can take a job as well as post one. Made once; to see it fresh again, use a new address.
const newcomer = await person("new-member@example.test", "New Member", false);
if (!(await db().selectFrom("companies").select("id").where("handle", "=", "newco").executeTakeFirst())) {
  const id = uuidv7();
  await tx(async (t) => {
    await t.insertInto("companies").values({ id, handle: "newco", name: "New Co", trade: "Brand design", location: "London", size: "2-10", description: "A company that has just joined, for trying Pantara as a newcomer." }).execute();
    await t.insertInto("memberships").values({ id: uuidv7(), person_id: newcomer, company_id: id, role: "owner" }).execute();
    await t.insertInto("identity_checks").values({ id: uuidv7(), person_id: newcomer, company_id: id, kind: "person", provider: "manual", state: "passed", checked_by: ops, checked_at: new Date(), notes: "seed:local" }).execute();
    if (known.has("DS")) await t.insertInto("company_fields").values({ company_id: id, field_id: "DS", kind: "worked" }).execute();
  });
}
console.log(`seed:local ok — dev-owner@example.test (owner of @devco), new-member@example.test (owner of @newco, a newcomer) and dev-ops@example.test (operator); password ${PASSWORD}`);
await db().destroy();
