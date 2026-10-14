// seed:demo — a named demonstration dataset, every row demo=true, loaded as a separate step (SPEC §Platform · 2, U2, U3; ADR-007).
// Companies and people are written directly; jobs travel through the real acts (post, accept, deliver, confirm) so the
// demo rows are exactly what members would have produced, then they are labelled demo=true. Safe to run twice.
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
await import("../src/registry/jobs");
const { db, tx } = await import("../src/core/db/client");
const { uuidv7 } = await import("../src/core/ids");
const { hashPassword } = await import("../src/core/secret");
const { post } = await import("../src/modules/jobs/acts/post");
const { accept } = await import("../src/modules/jobs/acts/accept");
const { deliver, confirm } = await import("../src/modules/jobs/acts/move");
type Actor = import("../src/core/session").Actor;

const COMPANIES = [
  { handle: "demo-northwind", name: "Northwind Protocol Labs", trade: "Protocol engineering", location: "Lisbon", size: "11-50", fields: ["PR", "SC"], description: "Rollup and bridge engineering for teams that ship on a date." },
  { handle: "demo-halide", name: "Halide Audits", trade: "Security review", location: "Berlin", size: "2-10", fields: ["SC", "RS"], description: "Manual review first, tooling second. Findings are written so a founder can read them." },
  { handle: "demo-tessellate", name: "Tessellate Design", trade: "Product design", location: "London", size: "2-10", fields: ["FE", "DS"], description: "Interfaces for wallets and dashboards." },
  { handle: "demo-ferro", name: "Ferro Capital", trade: "Investment", location: "Zug", size: "2-10", fields: ["CP"], description: "Seed and bridge capital for protocol teams." },
  { handle: "demo-marrow", name: "Marrow Legal", trade: "Legal", location: "Dublin", size: "11-50", fields: ["LE"], description: "Token, entity and fundraising paperwork." },
  { handle: "demo-ione", name: "Ione Growth", trade: "Growth and community", location: "Remote", size: "1", fields: ["GR", "CM"], description: "One person, measurable channels." },
];

// poster → holder, field (open ones only: GR and CM are closed in seed:system), title, price in minor units. `confirmed` jobs run the whole way; `accepted` stop on a work list; the rest stay open on the market.
const JOBS: { by: string; to?: string; field: string; title: string; price: number; state: "open" | "accepted" | "delivered" | "confirmed" }[] = [
  { by: "demo-northwind", to: "demo-halide", field: "SC", title: "Review the bridge contracts before mainnet", price: 1_200_000, state: "confirmed" },
  { by: "demo-northwind", to: "demo-tessellate", field: "FE", title: "Dashboard for the sequencer operators", price: 640_000, state: "confirmed" },
  { by: "demo-ferro", to: "demo-marrow", field: "LE", title: "SAFT and token warrant for a seed round", price: 850_000, state: "confirmed" },
  { by: "demo-halide", to: "demo-ione", field: "RS", title: "Who audits the fifty largest bridges, a research note", price: 180_000, state: "delivered" },
  { by: "demo-tessellate", to: "demo-northwind", field: "PR", title: "Indexer for the design-token registry", price: 420_000, state: "accepted" },
  { by: "demo-marrow", to: "demo-ione", field: "RS", title: "Monthly ecosystem report, three months", price: 90_000, state: "accepted" },
  { by: "demo-northwind", field: "SC", title: "Fuzzing harness for the message-passing layer", price: 300_000, state: "open" },
  { by: "demo-northwind", field: "IN", title: "Run a public RPC for the testnet, six months", price: 480_000, state: "open" },
  { by: "demo-ferro", field: "RS", title: "Market map of restaking providers", price: 150_000, state: "open" },
  { by: "demo-tessellate", field: "DS", title: "Icon set for the wallet, 120 marks", price: 110_000, state: "open" },
  { by: "demo-halide", field: "TK", title: "Fee-switch economics review", price: 260_000, state: "open" },
  { by: "demo-ione", field: "DS", title: "Launch visuals and a landing page", price: 75_000, state: "open" },
  { by: "demo-marrow", field: "LE", title: "Entity setup in Zug for a foundation", price: 520_000, state: "open" },
  { by: "demo-ferro", field: "CP", title: "Bridge round, data room and term sheet", price: 95_000, state: "open" },
];
const PW = await hashPassword("demo-password-not-for-real-use");

const operator = await db().selectFrom("persons").select("id").where("is_operator", "=", true).orderBy("created_at").executeTakeFirst();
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
    // accepting work needs a passed identity check (SPEC §A job · 2): the demo owners have one, provider "demo", recorded by the first operator or by themselves
    await t.insertInto("identity_checks").values({ id: uuidv7(), person_id: personId, company_id: companyId, kind: "person", provider: "demo", state: "passed", checked_by: operator?.id ?? personId, checked_at: new Date(), notes: "demo row" }).execute();
    const fields = c.fields.filter((f) => known.has(f));
    if (fields.length) await t.insertInto("company_fields").values(fields.map((f) => ({ company_id: companyId, field_id: f, kind: "worked" as const }))).execute();
    made++;
  });
}

async function actorFor(handle: string): Promise<Actor> {
  const c = await db().selectFrom("companies").selectAll().where("handle", "=", handle).executeTakeFirstOrThrow();
  const m = await db().selectFrom("memberships").innerJoin("persons", "persons.id", "memberships.person_id").selectAll("persons").where("memberships.company_id", "=", c.id).where("memberships.role", "=", "owner").executeTakeFirstOrThrow();
  return {
    personId: m.id, email: m.email, personName: m.name, verified: true, operator: false, sessionId: uuidv7(),
    companyId: c.id, companyHandle: c.handle, companyName: c.name, companyState: c.state, companyStateReason: c.state_reason, role: "owner",
    settings: { timezone: m.timezone, currency: m.currency, dateFormat: m.date_format }, termsAcceptedVersionId: null,
  };
}
const must = <T,>(r: { ok: true; shows?: T } | { ok: false; says: string; code: string }, what: string): T => {
  if (!r.ok) throw new Error(`seed:demo ${what}: ${r.says} (${r.code})`);
  return r.shows as T;
};

// Security and legal are licensed fields (fields.requires_licence_kind): the two firms carry a confirmed licence, confirmed by another demo owner.
const LICENCES = [{ handle: "demo-halide", kind: "audit-firm", number: "DEMO-AF-0001" }, { handle: "demo-marrow", kind: "sra", number: "DEMO-SRA-0001" }];
for (const l of LICENCES) {
  const firm = await actorFor(l.handle); const confirmer = await actorFor("demo-northwind");
  const has = await db().selectFrom("licences").select("id").where("company_id", "=", firm.companyId!).where("kind", "=", l.kind).executeTakeFirst();
  if (!has) await db().insertInto("licences").values({ id: uuidv7(), company_id: firm.companyId!, kind: l.kind, number: l.number, confirmed_at: new Date(), confirmed_by_person_id: confirmer.personId }).execute();
}

let jobsMade = 0;
{
  // keyed on poster + title, so a run that stopped half way resumes at the first job it did not post
  const deadline = new Date(Date.now() + 45 * 86_400_000);
  for (const j of JOBS) {
    const poster = await actorFor(j.by);
    const done = await db().selectFrom("jobs").select("id").where("company_id", "=", poster.companyId!).where("title", "=", j.title).executeTakeFirst();
    if (done) continue;
    const { jobId } = must<{ jobId: string }>(await post({ title: j.title, description: `${j.title}. Demonstration row.`, fieldId: j.field, price: j.price, currency: "GBP", deadline, criteria: [{ text: "Delivered as described" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster }), `post ${j.title}`);
    if (j.to) {
      const holder = await actorFor(j.to);
      must(await accept({ jobId }, { actor: holder }), `accept ${j.title}`);
      if (j.state === "delivered" || j.state === "confirmed") must(await deliver({ jobId }, { actor: holder }), `deliver ${j.title}`);
      if (j.state === "confirmed") { must(await confirm({ jobId }, { actor: holder }), `confirm ${j.title}`); must(await confirm({ jobId }, { actor: poster }), `confirm ${j.title}`); }
    }
    await db().updateTable("jobs").set({ demo: true }).where("id", "=", jobId).execute();
    jobsMade++;
  }
}
console.log(`seed:demo ok — ${made} demo companies added (${COMPANIES.length - made} already present), ${jobsMade} demo jobs posted through the acts (${JOBS.length - jobsMade} already present); every row carries demo=true and the directory hides them unless asked`);
await db().destroy();
