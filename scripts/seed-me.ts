// seed:me — fill ONE member's account so every page has cards: My Work on both sides in every state, Money with something at
// every stop, a project run and a project joined, an inbox with threads and requests, the Wire with their own posts. Local only.
// Every step goes through the real acts, so the rows are exactly what members would have produced; demo companies' jobs are
// marked demo, the member's own stay real. Usage: npm run seed:me -- <company-handle>   (re-runs skip finished steps)
import { loadEnvFiles } from "../src/core/env-files";
import { briefFor } from "./seed-briefs";
loadEnvFiles();
await import("../src/registry/jobs");
const { env } = await import("../src/core/env");
if (env().APP_ENV !== "local") { console.error("seed:me runs only with APP_ENV=local; never a shared host"); process.exit(1); }
const { db } = await import("../src/core/db/client");
const { uuidv7 } = await import("../src/core/ids");
const { runOnce } = await import("../src/core/jobs");
const J = await import("../src/modules/jobs/acts/post");
const JA = await import("../src/modules/jobs/acts/accept");
const JM = await import("../src/modules/jobs/acts/move");
const JQ = await import("../src/modules/jobs/acts/questions");
const M = await import("../src/modules/money/acts/fund");
const MS = await import("../src/modules/money/acts/settle");
const MP = await import("../src/modules/money/acts/payouts");
const F = await import("../src/modules/feed/acts/feed");
const C = await import("../src/modules/messages/acts/conversations");
const V = await import("../src/modules/vouches/acts/vouch");
const P = await import("../src/modules/projects/acts/project");
const N = await import("../src/modules/network/acts/network");
const SOC = await import("../src/modules/societies/acts/society");
type Actor = import("../src/core/session").Actor;
const { take } = await import("./seed-take");

const handle = process.argv[2];
if (!handle) { console.error("say whose account: npm run seed:me -- <company-handle>"); process.exit(1); }

const must = <T,>(r: { ok: boolean; says?: string; code?: string; shows?: unknown }, what: string): T => {
  if (!r.ok) throw new Error(`seed:me ${what}: ${r.says} (${r.code})`);
  return r.shows as T;
};
const soft = (r: { ok: boolean; says?: string; code?: string }, what: string) => { if (!r.ok) console.log(`  (skipped ${what}: ${r.says} [${r.code}])`); };

async function actorFor(h: string): Promise<Actor> {
  const c = await db().selectFrom("companies").selectAll().where("handle", "=", h).executeTakeFirstOrThrow();
  const m = await db().selectFrom("memberships").innerJoin("persons", "persons.id", "memberships.person_id").selectAll("persons").where("memberships.company_id", "=", c.id).where("memberships.role", "=", "owner").where("memberships.removed_at", "is", null).orderBy("memberships.created_at").executeTakeFirstOrThrow();
  return {
    personId: m.id, email: m.email, personName: m.name, verified: true, operator: m.is_operator, sessionId: uuidv7(),
    companyId: c.id, companyHandle: c.handle, companyName: c.name, companyState: c.state, companyStateReason: c.state_reason, role: "owner",
    settings: { timezone: m.timezone, currency: m.currency, dateFormat: m.date_format }, termsAcceptedVersionId: null,
  };
}
async function operatorActor(): Promise<Actor> {
  const p = await db().selectFrom("persons").selectAll().where("is_operator", "=", true).orderBy("created_at").executeTakeFirstOrThrow();
  return { personId: p.id, email: p.email, personName: p.name, verified: true, operator: true, sessionId: uuidv7(), companyId: null, companyHandle: null, companyName: null, companyState: null, companyStateReason: null, role: null, settings: { timezone: p.timezone, currency: p.currency, dateFormat: p.date_format }, termsAcceptedVersionId: null };
}
const step = async (name: string, fn: () => Promise<string | void>) => {
  const key = `me:${handle}:${name}`;
  const done = await db().selectFrom("settings_kv").select("key").where("scope", "=", "demo").where("key", "=", key).executeTakeFirst();
  if (done) { console.log(`- ${name}: already there`); return; }
  const said = await fn();
  await db().insertInto("settings_kv").values({ scope: "demo", key, value: JSON.stringify({ at: new Date().toISOString() }) }).execute();
  console.log(`- ${name}: ${said ?? "done"}`);
};
const days = (n: number) => new Date(Date.now() + n * 86_400_000);

// every state of My Work needs more than Free's 3 open jobs (plans.caps.open_jobs): the member is on Operator, as they would have to be
await db().updateTable("companies").set({ plan: "operator" }).where("handle", "in", [handle, "demo-northwind", "demo-halide"]).where("plan", "=", "standard").execute(); // and the demo posters below
const me = await actorFor(handle); const op = await operatorActor();
const nw = await actorFor("demo-northwind"), hal = await actorFor("demo-halide"), tes = await actorFor("demo-tessellate"), fer = await actorFor("demo-ferro"), mar = await actorFor("demo-marrow");
const demoIds = new Set((await db().selectFrom("companies").select("id").where("demo", "=", true).execute()).map((c) => c.id));

const postJob = async (actor: Actor, b: { title: string; fieldId: string; price: number; hold?: "none" | "on_accept"; deadline?: Date }) => {
  const { jobId, code } = must<{ jobId: string; code: string }>(await J.post({
    title: b.title, description: briefFor(b.title),
    fieldId: b.fieldId, price: String(b.price), currency: "GBP", deadline: b.deadline ?? days(30),
    criteria: [{ text: "Delivered as described" }, { text: "Both sides tick it" }], paymentTerms: { hold: b.hold ?? "none", kinds: ["fiat"], upfrontPct: 0 },
    visibility: "public",
  }, { actor }), `post ${b.title}`);
  if (demoIds.has(actor.companyId!)) await db().updateTable("jobs").set({ demo: true }).where("id", "=", jobId).execute(); // a demo company's rows say so (SPEC §Platform · 2)
  return { jobId, code };
};
const holdOf = async (jobId: string) => (await db().selectFrom("holds").selectAll().where("job_id", "=", jobId).orderBy("created_at", "desc").executeTakeFirstOrThrow());
const fundAndConfirm = async (jobId: string, payer: Actor) => {
  const h = await holdOf(jobId);
  const f = must<{ reference: string | null }>(await M.fundHold({ holdId: h.id }, { actor: payer }), "fund");
  must(await M.confirmReceipt({ holdId: h.id, reference: f.reference ?? `SEED-${h.id.slice(-6)}` }, { actor: op }), "confirm receipt");
};

// ── Accepting work needs a passed identity check (SPEC §A job · 2): recorded by the local operator, as seed:local does for Dev Co ──
await step("identity", async () => {
  const got = await db().selectFrom("identity_checks").select("id").where("person_id", "=", me.personId).where("state", "=", "passed").executeTakeFirst();
  if (!got) await db().insertInto("identity_checks").values({ id: uuidv7(), person_id: me.personId, company_id: me.companyId!, kind: "person", provider: "manual", state: "passed", checked_by: op.personId, checked_at: new Date(), notes: "seed:me" }).execute();
  return "identity check passed, recorded by the local operator";
});

// ── The side you are doing: held jobs in every state, so every band on My Work has a card ──
await step("held", async () => {
  const run = await postJob(nw, { title: "Alert rules for the sequencer", fieldId: "FE", price: 180_000, hold: "on_accept" });
  must(await take({ jobId: run.jobId }, { actor: me }), "accept running"); await fundAndConfirm(run.jobId, nw);
  await db().updateTable("jobs").set({ deadline: days(5) }).where("id", "=", run.jobId).execute(); // This week
  const owed = await postJob(hal, { title: "Wallet dashboard, usage charts", fieldId: "FE", price: 95_000, hold: "on_accept" });
  must(await take({ jobId: owed.jobId }, { actor: me }), "accept owed"); await fundAndConfirm(owed.jobId, hal);
  must(await JM.deliver({ jobId: owed.jobId, note: "Charts and the exported dashboard are in the room." }, { actor: me }), "deliver owed");
  must(await JM.confirm({ jobId: owed.jobId }, { actor: me }), "confirm owed"); // held, delivered: waits on Halide's tick
  const late = await postJob(tes, { title: "Docs site for the indexer SDK", fieldId: "DS", price: 60_000 });
  must(await take({ jobId: late.jobId }, { actor: me }), "accept late");
  await db().updateTable("jobs").set({ deadline: days(-3) }).where("id", "=", late.jobId).execute(); // Overdue, the red bar
  const hand = await postJob(nw, { title: "RPC dashboard tiles", fieldId: "FE", price: 110_000 });
  must(await take({ jobId: hand.jobId }, { actor: me }), "accept hand");
  must(await JM.proposeHandOn({ jobId: hand.jobId, toCompanyId: tes.companyId!, reason: "Tessellate has the design system; faster in their hands." }, { actor: me }), "hand-on");
  return "a funded running job due this week, one delivered and waiting on the poster's tick, one overdue, one with a hand-on proposed";
});

// ── The side you posted: open with questions and a counter-offer, unpaid, awaiting your tick, paid, disputed ──
await step("issued", async () => {
  const open = await postJob(me, { title: "Explorer front end: token and address pages", fieldId: "FE", price: 240_000, hold: "on_accept" });
  const q = must<{ questionId: string }>(await JQ.ask({ jobId: open.jobId, body: "Is the design system fixed, or can we propose one?" }, { actor: tes }), "question");
  must(await JQ.answer({ questionId: q.questionId, answer: "Fixed: use ours, it is in the repo." }, { actor: me }), "answer");
  must(await JQ.ask({ jobId: open.jobId, body: "Which chains does the explorer index today?" }, { actor: hal }), "question 2"); // yours to answer
  must(await JA.counterOffer({ jobId: open.jobId, price: "300000", note: "Three pages, not two, and we add the search box." }, { actor: tes }), "counter-offer"); // yours to decide
  must(await JA.invite({ jobId: open.jobId, companyId: nw.companyId! }, { actor: me }), "invitation sent");
  const owe = await postJob(me, { title: "Audit of the bridge contracts", fieldId: "SC", price: 400_000, hold: "on_accept" });
  must(await take({ jobId: owe.jobId }, { actor: hal }), "accept owe"); // unfunded: Money says You owe
  const tick = await postJob(me, { title: "Onboarding flow for the wallet", fieldId: "DS", price: 120_000, hold: "on_accept" });
  must(await take({ jobId: tick.jobId }, { actor: tes }), "accept tick"); await fundAndConfirm(tick.jobId, me);
  must(await JM.deliver({ jobId: tick.jobId, note: "Figma link and the exported flows are in the room." }, { actor: tes }), "deliver tick");
  must(await JM.confirm({ jobId: tick.jobId }, { actor: tes }), "confirm tick"); // waits on your tick
  const paid = await postJob(me, { title: "Indexer for the NFT collection pages", fieldId: "PR", price: 360_000, hold: "on_accept" });
  must(await take({ jobId: paid.jobId }, { actor: nw }), "accept paid"); await fundAndConfirm(paid.jobId, me);
  must(await JM.deliver({ jobId: paid.jobId }, { actor: nw }), "deliver paid"); must(await JM.confirm({ jobId: paid.jobId }, { actor: nw }), "c1"); must(await JM.confirm({ jobId: paid.jobId }, { actor: me }), "c2");
  await runOnce(10_000, "seed");
  must(await MS.recordRelease({ holdId: (await holdOf(paid.jobId)).id, reference: `TRF-SEED-${handle.toUpperCase().slice(0, 6)}-1` }, { actor: op }), "record release");
  const frozen = await postJob(me, { title: "Launch visuals for the explorer", fieldId: "DS", price: 80_000, hold: "on_accept" });
  must(await take({ jobId: frozen.jobId }, { actor: fer }), "accept frozen"); await fundAndConfirm(frozen.jobId, me);
  must(await JM.deliver({ jobId: frozen.jobId }, { actor: fer }), "deliver frozen");
  must(await JM.dispute({ jobId: frozen.jobId, reason: "Half the visuals are placeholders; the brief asked for finals." }, { actor: me }), "dispute"); // Frozen band
  return "an open job with questions, a counter-offer and an invitation out; one accepted and unpaid; one delivered awaiting your tick; one paid all the way with its invoice; one disputed";
});

// ── Money both ways: a balance from work paid to you, a payout asked, a refund on its way back ──
await step("money", async () => {
  const earn = await postJob(nw, { title: "Status page for the sequencer", fieldId: "FE", price: 250_000, hold: "on_accept" });
  must(await take({ jobId: earn.jobId }, { actor: me }), "accept earn"); await fundAndConfirm(earn.jobId, nw);
  must(await JM.deliver({ jobId: earn.jobId }, { actor: me }), "deliver earn"); must(await JM.confirm({ jobId: earn.jobId }, { actor: me }), "c1"); must(await JM.confirm({ jobId: earn.jobId }, { actor: nw }), "c2");
  await runOnce(10_000, "seed");
  must(await MS.recordRelease({ holdId: (await holdOf(earn.jobId)).id, reference: `TRF-SEED-${handle.toUpperCase().slice(0, 6)}-2` }, { actor: op }), "record release earn");
  const dest = must<{ destinationId: string }>(await MP.addPayoutDestination({ rail: "manual", label: "Current account", currency: "GBP", details: "Sort 04-00-04 · account 12345678" }, { actor: me }), "destination");
  soft(await MP.requestPayout({ destinationId: dest.destinationId, amount: "50000" }, { actor: me }), "payout");
  const refund = await postJob(nw, { title: "Bridge metrics, handed back", fieldId: "PR", price: 70_000, hold: "on_accept" });
  must(await take({ jobId: refund.jobId }, { actor: me }), "accept refund"); await fundAndConfirm(refund.jobId, nw);
  must(await JM.handBack({ jobId: refund.jobId, reason: "We under-scoped it; better to hand it back now." }, { actor: me }), "hand back");
  await runOnce(10_000, "seed");
  return "paid for the status page, a payout destination and a £500 request, and a refund waiting for the operator";
});

// ── A project you run (with a dependency and an invitation) and one you are in ──
await step("projects", async () => {
  const mine = await db().selectFrom("jobs").select("id").where("company_id", "=", me.companyId!).where("state", "in", ["open", "accepted"]).orderBy("posted_at").limit(2).execute();
  if (mine.length === 2) {
    const proj = must<{ id: string }>(await P.create({ title: "Explorer v2", objective: "Token pages, the audit behind them and a review before launch.", jobIds: mine.map((j) => j.id) }, { actor: me }), "project");
    soft(await P.setDependency({ projectId: proj.id, jobId: mine[1]!.id, dependsOnJobId: mine[0]!.id }, { actor: me }), "dependency");
    soft(await P.inviteCompany({ projectId: proj.id, companyId: tes.companyId!, part: "Design of every page in the project." }, { actor: me }), "project invite");
  }
  const held = await db().selectFrom("jobs").select("id").where("holder_company_id", "=", me.companyId!).where("company_id", "=", nw.companyId!).where("state", "=", "accepted").orderBy("posted_at").limit(2).execute();
  if (held.length) soft(await P.create({ title: "Sequencer operations", objective: "The alert rules and the dashboard tiles the operators read.", jobIds: held.map((j) => j.id) }, { actor: nw }), "their project");
  return "Explorer v2 with a dependency and an invitation to Tessellate; Northwind's project around the jobs you hold";
});

// ── The inbox: threads live, archived and unread, and a request of every kind waiting on you ──
await step("inbox", async () => {
  const c1 = must<{ conversationId: string }>(await C.open({ toCompanyId: nw.companyId!, body: "Before the dashboard tiles: can you share the metrics endpoint?" }, { actor: me }), "open");
  must(await C.send({ conversationId: c1.conversationId, body: "Yes: /metrics on the sequencer, token in the room." }, { actor: nw }), "reply"); // unread for you
  const c2 = must<{ conversationId: string }>(await C.open({ toCompanyId: mar.companyId!, body: "Thanks for the memo. Closing this thread." }, { actor: me }), "open 2");
  must(await C.archive({ conversationId: c2.conversationId, on: true }, { actor: me }), "archive");
  soft(await V.recommend({ toCompanyId: me.companyId!, fieldId: "FE", body: "Fast, tidy front-end work we would hire again." }, { actor: nw }), "recommendation to you"); // needs a confirmed link (Checklist 86)
  const invite = await postJob(hal, { title: "Review the sign-in flow copy", fieldId: "DS", price: 45_000 });
  soft(await JA.invite({ jobId: invite.jobId, companyId: me.companyId! }, { actor: hal }), "job invitation");
  soft(await N.askIntroduction({ viaCompanyId: me.companyId!, toCompanyId: nw.companyId!, body: "You built their status page; we want the same." }, { actor: tes }), "introduction to decide");
  const society = await db().selectFrom("societies").select("id").where("owner_company_id", "=", fer.companyId!).executeTakeFirst()
    ?? must<{ societyId: string } | { id: string }>(await SOC.create({ slug: "capital-table", name: "Capital table", purpose: "Investors and the lawyers they work with. Invitation only.", door: { kind: "invite" } }, { actor: fer }), "society");
  const sid = "societyId" in society ? society.societyId : society.id;
  soft(await SOC.inviteCompany({ societyId: sid, companyId: me.companyId!, reason: "You ship for two of our portfolio teams." }, { actor: fer }), "society invite");
  return "a thread with an unread reply, an archived one, and requests waiting: a vouch, a job invitation, an introduction, a society invitation (plus the counter-offer and the hand-on from the jobs)";
});

// ── The Wire: your own posts with answers around them ──
await step("wire", async () => {
  const open = await db().selectFrom("jobs").select("id").where("company_id", "=", me.companyId!).where("state", "=", "open").orderBy("posted_at").executeTakeFirst();
  const p1 = must<{ postId: string }>(await F.post({ body: "We are hiring a front-end team for the explorer. Open job attached; questions on the job page, please.", fieldId: "FE", topic: "hiring", jobId: open?.id ?? null }, { actor: me }), "post");
  must(await F.reply({ parentId: p1.postId, body: "We can take the token pages; sent a counter-offer." }, { actor: tes }), "reply");
  must(await F.like({ postId: p1.postId }, { actor: nw }), "like");
  soft(await F.offer({ postId: p1.postId, body: "Halide can review the wallet-connect flow alongside." }, { actor: hal }), "offer");
  const p2 = must<{ postId: string }>(await F.post({ body: "Indexers: what do you do when a reorg is deeper than your confirmation depth? Looking for war stories.", fieldId: "PR", topic: "indexing" }, { actor: me }), "post 2");
  must(await F.quote({ quoteOfId: p2.postId, body: "We roll back by block hash, never by height. Hard-won." }, { actor: nw }), "quote");
  soft(await F.follow({ topic: "field:FE" }, { actor: me }), "follow field");
  soft(await F.follow({ topic: "tag:indexing" }, { actor: me }), "follow topic");
  return "two posts with a reply, a like, an offer and a quote; a field and a topic followed";
});

// ── Your jobs are real rows: prices and search read them ──
await step("real", async () => {
  await db().insertInto("jobs_queue").values({ id: uuidv7(), kind: "prices.snapshot", payload: "{}" }).execute();
  await runOnce(20_000, "seed");
  return "prices snapshotted over the new settled work";
});

console.log(`seed:me ok — sign in as ${me.email} and walk Home, My Work, Money, Projects, Inbox, Wire and the job pages`);
await db().destroy();
