// seed:demo — a named demonstration dataset, every row demo=true, loaded as a separate step (SPEC §Platform · 2, U2, U3; ADR-007).
// Week 1: demo companies and people. Jobs, deliveries and money join in week 2.
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
const { db, tx } = await import("../src/core/db/client");
const { uuidv7 } = await import("../src/core/ids");
const { hashPassword } = await import("../src/core/secret");

const COMPANIES = [
  { handle: "demo-northwind", name: "Northwind Protocol Labs", trade: "Protocol engineering", location: "Lisbon", size: "11-50", fields: ["PR", "SC"], description: "Rollup and bridge engineering for teams that ship on a date." },
  { handle: "demo-halide", name: "Halide Audits", trade: "Security review", location: "Berlin", size: "2-10", fields: ["SC", "AU"], description: "Manual review first, tooling second. Findings are written so a founder can read them." },
  { handle: "demo-tessellate", name: "Tessellate Design", trade: "Product design", location: "London", size: "2-10", fields: ["FE", "DS"], description: "Interfaces for wallets and dashboards." },
  { handle: "demo-ferro", name: "Ferro Capital", trade: "Investment", location: "Zug", size: "2-10", fields: ["CP"], description: "Seed and bridge capital for protocol teams." },
  { handle: "demo-marrow", name: "Marrow Legal", trade: "Legal", location: "Dublin", size: "11-50", fields: ["LG"], description: "Token, entity and fundraising paperwork." },
  { handle: "demo-ione", name: "Ione Growth", trade: "Growth and community", location: "Remote", size: "1", fields: ["GR", "CM"], description: "One person, measurable channels." },
];
const PW = await hashPassword("demo-password-not-for-real-use");

const known = new Set((await db().selectFrom("fields").select("id").execute()).map((f) => f.id));
let made = 0;
for (const c of COMPANIES) {
  await tx(async (t) => {
    const existing = await t.selectFrom("companies").select("id").where("handle", "=", c.handle).executeTakeFirst();
    if (existing) return;
    const companyId = uuidv7(); const personId = uuidv7();
    await t.insertInto("persons").values({ id: personId, email: `${c.handle}@demo.pantara.invalid`, password_hash: PW, verified_at: new Date(), name: `${c.name.split(" ")[0]} Owner` }).execute();
    await t.insertInto("companies").values({ id: companyId, handle: c.handle, name: c.name, trade: c.trade, location: c.location, size: c.size, description: c.description, demo: true }).execute();
    await t.insertInto("memberships").values({ id: uuidv7(), person_id: personId, company_id: companyId, role: "owner" }).execute();
    const fields = c.fields.filter((f) => known.has(f));
    if (fields.length) await t.insertInto("company_fields").values(fields.map((f) => ({ company_id: companyId, field_id: f, kind: "worked" as const }))).execute();
    made++;
  });
}
console.log(`seed:demo ok — ${made} demo companies added (${COMPANIES.length - made} already present); every row carries demo=true and the directory hides them unless asked`);
await db().destroy();
