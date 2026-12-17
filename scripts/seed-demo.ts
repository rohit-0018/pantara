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
const { invite } = await import("../src/modules/jobs/acts/accept");
const { create: createSociety, apply: applySociety, inviteCompany: inviteToSociety, post: roomPost } = await import("../src/modules/societies/acts/society");
const { post: wirePost, reply: wireReply, like: wireLike, offer: wireOffer } = await import("../src/modules/feed/acts/feed");
const { open: openConversation, send: sendMessage } = await import("../src/modules/messages/acts/conversations");
const { recommend } = await import("../src/modules/vouches/acts/vouch");
// a recommendation needs a confirmed link between the two (Checklist 86); without one the seed says so and goes on
const recommendVouch = async (input: Parameters<typeof recommend>[0], ctx: Parameters<typeof recommend>[1]) => { const o = await recommend(input, ctx); if (!o.ok) console.log(`  recommendation skipped: ${o.says}`); return o; };
const { create: createProject, setDependency } = await import("../src/modules/projects/acts/project");
const { optIn } = await import("../src/modules/race/acts/opt");
const { askIntroduction, setAvailability } = await import("../src/modules/network/acts/network");
const { saveView, setAlert } = await import("../src/modules/prices/acts/views");
type Actor = import("../src/core/session").Actor;
const { take } = await import("./seed-take");

const COMPANIES = [
  { handle: "demo-northwind", industries: ["crypto.protocols", "crypto.infrastructure"], name: "Northwind Protocol Labs", trade: "Protocol engineering", location: "Lisbon", size: "11-50", fields: ["PR", "SC"], description: "Rollup and bridge engineering for teams that ship on a date." },
  { handle: "demo-halide", industries: ["crypto.audits", "technology.cybersecurity"], name: "Halide Audits", trade: "Security review", location: "Berlin", size: "2-10", fields: ["SC", "RS"], description: "Manual review first, tooling second. Findings are written so a founder can read them." },
  { handle: "demo-tessellate", industries: ["media.design", "technology.software"], name: "Tessellate Design", trade: "Product design", location: "London", size: "2-10", fields: ["FE", "DS"], description: "Interfaces for wallets and dashboards." },
  { handle: "demo-ferro", industries: ["finance.vc-pe", "finance.investing"], name: "Ferro Capital", trade: "Investment", location: "Zug", size: "2-10", fields: ["FR"], description: "Seed and bridge capital for protocol teams." },
  { handle: "demo-marrow", industries: ["professional.legal"], name: "Marrow Legal", trade: "Legal", location: "Dublin", size: "11-50", fields: ["LE"], description: "Token, entity and fundraising paperwork." },
  { handle: "demo-ione", industries: ["media.agencies"], name: "Ione Growth", trade: "Growth and community", location: "Remote", size: "1", fields: ["GR", "CM"], description: "One person, measurable channels." },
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
    await t.insertInto("companies").values({ id: companyId, handle: c.handle, name: c.name, trade: c.trade, location: c.location, size: c.size, description: c.description, demo: true, race_opt_in: true }).execute(); // demo companies run on the Race so its boards are not empty on staging (W3 A5)
    await t.insertInto("memberships").values({ id: uuidv7(), person_id: personId, company_id: companyId, role: "owner" }).execute();
    // accepting work needs a passed identity check (SPEC §A job · 2): the demo owners have one, provider "demo", recorded by the first operator or by themselves
    await t.insertInto("identity_checks").values({ id: uuidv7(), person_id: personId, company_id: companyId, kind: "person", provider: "demo", state: "passed", checked_by: operator?.id ?? personId, checked_at: new Date(), notes: "demo row" }).execute();
    const fields = c.fields.filter((f) => known.has(f));
    if (fields.length) await t.insertInto("company_fields").values(fields.map((f) => ({ company_id: companyId, field_id: f, kind: "worked" as const }))).execute();
    made++;
  });
}

// each demo company's industry: a main sub-bracket and the others it works in (client checklist, item 73); only where none is set yet
for (const c of COMPANIES) {
  const co = await db().selectFrom("companies").select("id").where("handle", "=", c.handle).executeTakeFirst();
  if (!co || (await db().selectFrom("company_industries").select("industry_id").where("company_id", "=", co.id).executeTakeFirst())) continue;
  const there = new Set((await db().selectFrom("industries").select("id").where("id", "in", c.industries).execute()).map((r) => r.id));
  const picked = c.industries.filter((i) => there.has(i));
  if (picked.length) await db().insertInto("company_industries").values(picked.map((i, n) => ({ company_id: co.id, industry_id: i, main: n === 0, source: "picked" as const }))).execute();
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
  // a company posting a Capital job is an accepted raiser (0090: identity_checks kind raiser), as a member would have to be
  for (const h of [...new Set(JOBS.filter((j) => j.field === "CP").map((j) => j.by))]) {
    const a = await actorFor(h);
    const has = await db().selectFrom("identity_checks").select("id").where("company_id", "=", a.companyId!).where("kind", "=", "raiser").where("state", "=", "passed").executeTakeFirst();
    if (!has) await db().insertInto("identity_checks").values({ id: uuidv7(), person_id: a.personId, company_id: a.companyId!, kind: "raiser", provider: "demo", state: "passed", checked_by: a.personId, checked_at: new Date(), notes: "demo row" }).execute();
  }
  // keyed on poster + title, so a run that stopped half way resumes at the first job it did not post
  const deadline = new Date(Date.now() + 45 * 86_400_000);
  for (const j of JOBS) {
    const poster = await actorFor(j.by);
    const done = await db().selectFrom("jobs").select(["id", "state"]).where("company_id", "=", poster.companyId!).where("title", "=", j.title).executeTakeFirst();
    if (done && !(j.to && done.state === "open")) continue; // a job a stopped run posted but never handed over is taken now, not skipped
    const { jobId } = done ? { jobId: done.id } : must<{ jobId: string }>(await post({ title: j.title, description: `${j.title}. Demonstration row.`, fieldId: j.field, price: j.price, currency: "GBP", deadline, criteria: [{ text: "Delivered as described" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster }), `post ${j.title}`);
    if (j.to) {
      const holder = await actorFor(j.to);
      must(await take({ jobId }, { actor: holder }), `accept ${j.title}`);
      if (j.state === "delivered" || j.state === "confirmed") must(await deliver({ jobId }, { actor: holder }), `deliver ${j.title}`);
      if (j.state === "confirmed") { must(await confirm({ jobId }, { actor: holder }), `confirm ${j.title}`); must(await confirm({ jobId }, { actor: poster }), `confirm ${j.title}`); }
    }
    await db().updateTable("jobs").set({ demo: true }).where("id", "=", jobId).execute();
    jobsMade++;
  }
}

// ── Life: rooms, the wire, messages, vouches, a project, the race, availability — once, through the acts ──
const lived = await db().selectFrom("settings_kv").select("key").where("scope", "=", "demo").where("key", "=", "life").executeTakeFirst();
let life = "already present";
const step = async (name: string, fn: () => Promise<void>) => {
  const done = await db().selectFrom("settings_kv").select("key").where("scope", "=", "demo").where("key", "=", `life:${name}`).executeTakeFirst();
  if (done) return;
  await fn();
  await db().insertInto("settings_kv").values({ scope: "demo", key: `life:${name}`, value: JSON.stringify({ at: new Date().toISOString() }) }).execute();
};
if (!lived) {
  // Free belongs to one society (Plans p3): the two demo companies seated in several rooms are on Operator
  await db().updateTable("companies").set({ plan: "operator" }).where("handle", "in", ["demo-tessellate", "demo-halide"]).where("demo", "=", true).where("plan", "=", "standard").execute();
  const nw = await actorFor("demo-northwind"), hal = await actorFor("demo-halide"), tes = await actorFor("demo-tessellate"), fer = await actorFor("demo-ferro"), mar = await actorFor("demo-marrow"), ione = await actorFor("demo-ione");
  const openJobs = await db().selectFrom("jobs").select(["id", "title", "company_id"]).where("demo", "=", true).where("state", "=", "open").execute();
  const jobOf = (actor: Actor, title: string) => openJobs.find((j) => j.company_id === actor.companyId && j.title.startsWith(title))!;

  // a run that stopped half way may have made the rooms already: reuse them by slug
  const room = async (slug: string, input: { name: string; purpose: string; door: { kind: "open" | "field"; fieldId?: string } }, actor: Actor) => {
    const have = await db().selectFrom("societies").select("id").where("slug", "=", slug).executeTakeFirst();
    return have ? { societyId: have.id } : must<{ societyId: string }>(await createSociety({ slug, name: input.name, purpose: input.purpose, door: input.door }, { actor }), `society ${slug}`);
  };
  const indexers = await room("indexers", { name: "Indexers", purpose: "People who index chains for a living, and the teams that need them.", door: { kind: "open" } }, nw);
  // the door reads the record: confirmed design work lets Tessellate in, and refuses everybody else on the same number the gauge shows
  const shipped = await room("shipped-to-mainnet", { name: "Shipped to mainnet", purpose: "Confirmed front-end work only. The door reads the record.", door: { kind: "field", fieldId: "FE" } }, hal);
  for (const a of [tes, ione, hal]) { const r = await applySociety({ societyId: indexers.societyId }, { actor: a }); if (!r.ok && r.code !== "already-member") must(r, "apply indexers"); }
  { const r = await applySociety({ societyId: shipped.societyId }, { actor: tes }); if (!r.ok && r.code !== "already-member") must(r, "apply shipped"); }
  await step("room-posts", async () => {
  must(await roomPost({ societyId: indexers.societyId, body: "Welcome. Say what you index and what you need indexed." }, { actor: nw }), "room post");
  must(await roomPost({ societyId: indexers.societyId, body: "We need a subgraph for a token registry by the end of the month. Posting it to the room this week." }, { actor: tes }), "room post 2");
  });

  await step("wire", async () => {
  const p1 = must<{ postId: string }>(await wirePost({ body: "Looking for a team to fuzz our message-passing layer before the audit. Open job attached.", fieldId: "SC", topic: "security", jobId: jobOf(nw, "Fuzzing harness").id }, { actor: nw }), "wire 1");
  const p2 = must<{ postId: string }>(await wirePost({ body: "Three months of restaking research distilled: the market map is on the wire next week.", fieldId: "RS", topic: "research" }, { actor: fer }), "wire 2");
  must(await wirePost({ body: "Icon sets are where wallets lose users. Posting ours as an open job so somebody better than us does it.", fieldId: "DS", jobId: jobOf(tes, "Icon set").id }, { actor: tes }), "wire 3");
  must(await wireReply({ parentId: p1.postId, body: "We fuzzed a similar layer last quarter; happy to talk." }, { actor: hal }), "reply");
  must(await wireLike({ postId: p1.postId }, { actor: tes }), "like");
  must(await wireLike({ postId: p2.postId }, { actor: nw }), "like 2");
  must(await wireOffer({ postId: p1.postId, body: "We can start Monday and finish inside two weeks." }, { actor: hal }), "offer"); // waits in Northwind's requests
  });

  await step("conversations", async () => {
  const c1 = must<{ conversationId: string }>(await openConversation({ toCompanyId: tes.companyId!, body: "The sequencer dashboard landed well. Would you take the token registry UI next?" }, { actor: nw }), "conversation");
  must(await sendMessage({ conversationId: c1.conversationId, body: "Yes. Send the brief and we will quote by Thursday." }, { actor: tes }), "message");
  must(await openConversation({ toCompanyId: ione.companyId!, body: "Your research note was clear. Could you do the same for bridge auditors in Asia?" }, { actor: hal }), "conversation 2");
  });

  await step("vouches", async () => {
  await recommendVouch({ toCompanyId: mar.companyId!, fieldId: "LE", body: "Clear, careful legal work, delivered on time." }, { actor: fer });
  await recommendVouch({ toCompanyId: nw.companyId!, fieldId: "PR", body: "Solid protocol engineering; they explain every trade-off." }, { actor: tes });
  });

  await step("project", async () => {
  const proj = must<{ id: string }>(await createProject({ title: "Testnet launch", objective: "Everything between the audit and a public testnet.", jobIds: [jobOf(nw, "Fuzzing harness").id, jobOf(nw, "Run a public RPC").id] }, { actor: nw }), "project");
  must(await setDependency({ projectId: proj.id, jobId: jobOf(nw, "Run a public RPC").id, dependsOnJobId: jobOf(nw, "Fuzzing harness").id }, { actor: nw }), "dependency");
  });

  await step("race-availability-prices", async () => {
  for (const a of [nw, hal, tes, fer, mar, ione]) must(await optIn({}, { actor: a }), "race");
  must(await setAvailability({ available: true, note: "Two designers free from next month.", fields: ["FE", "DS"] }, { actor: tes }), "availability");
  must(await setAvailability({ available: true, note: "One research slot open.", fields: ["RS"] }, { actor: ione }), "availability 2");
  must(await askIntroduction({ viaCompanyId: nw.companyId!, toCompanyId: hal.companyId!, body: "We want an audit before our next release; you have worked with them." }, { actor: tes }), "introduction"); // waits in Northwind's requests
  must(await saveView({ name: "Security, a year", params: { field: "SC", days: 365 } }, { actor: nw }), "price view");
  must(await setAlert({ fieldId: "SC", metric: "p50", direction: "above", threshold: "1500000" }, { actor: nw }), "price alert");
  });

  // the local owner's company, when seed:local made one: work with a demo company so its inbox, record and network are not empty
  const dev = await db().selectFrom("companies").select("id").where("handle", "=", "devco").executeTakeFirst();
  if (dev) await step("devco", async () => {
    const me = await actorFor("devco");
    const dj = must<{ jobId: string }>(await post({ title: "Token page for the wallet", description: "A page per token: holders, transfers, the contract. Demonstration row.", fieldId: "DS", price: 180_000, currency: "GBP", deadline: new Date(Date.now() + 30 * 86_400_000), criteria: [{ text: "Matches the design system" }, { text: "Loads under a second on a phone" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: me }), "devco job");
    must(await take({ jobId: dj.jobId }, { actor: tes }), "devco accept"); must(await deliver({ jobId: dj.jobId }, { actor: tes }), "devco deliver");
    must(await confirm({ jobId: dj.jobId }, { actor: tes }), "devco confirm"); must(await confirm({ jobId: dj.jobId }, { actor: me }), "devco confirm 2");
    await db().updateTable("jobs").set({ demo: true }).where("id", "=", dj.jobId).execute();
    must(await invite({ jobId: jobOf(nw, "Run a public RPC").id, companyId: dev.id }, { actor: nw }), "devco invite"); // on the job page and in notifications
    must(await openConversation({ toCompanyId: dev.id, body: "Saw the token page on Tessellate's record. We need the same for our explorer; are you free this quarter?" }, { actor: hal }), "devco conversation");
    await recommendVouch({ toCompanyId: dev.id, fieldId: "DS", body: "Thoughtful design work that our users noticed." }, { actor: fer });
    must(await inviteToSociety({ societyId: indexers.societyId, companyId: dev.id, reason: "You index for your explorer; come in." }, { actor: nw }), "devco society invite");
    must(await wirePost({ body: "Shipped the wallet token page with Dev Co. Four lines of criteria, both ticked, no drama.", fieldId: "DS" }, { actor: tes }), "devco wire");
  });
  await db().insertInto("settings_kv").values({ scope: "demo", key: "life", value: JSON.stringify({ at: new Date().toISOString() }) }).execute();
  life = "added: 2 rooms, 5 wire posts, 3 conversations, 2 vouches, a project, the race, availability, an introduction, a price view and alert" + (dev ? ", and Dev Co's job, invitation, conversation, vouch and room invite" : "");
}
console.log(`seed:demo ok — ${made} demo companies added (${COMPANIES.length - made} already present), ${jobsMade} demo jobs posted through the acts (${JOBS.length - jobsMade} already present); every row carries demo=true and the directory hides them unless asked; life ${life}`);
await db().destroy();
