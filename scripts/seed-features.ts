// seed:features — after seed:local and seed:demo, leave every screen with something to test as Dev Co (dev-owner@example.test)
// and as the operator (dev-ops@example.test). Local only. Every step goes through the real acts where one exists, so the rows are
// exactly what members would have produced; each step is recorded in settings_kv(scope='demo', key='feat:<name>') and skipped on a re-run.
import { loadEnvFiles } from "../src/core/env-files";
import { briefFor } from "./seed-briefs";
loadEnvFiles();
await import("../src/registry/jobs");
const { env } = await import("../src/core/env");
if (!["local", "staging"].includes(env().APP_ENV)) { console.error("seed:features runs only with APP_ENV=local or staging (a test host); never production"); process.exit(1); }
const { db, tx } = await import("../src/core/db/client");
const { sql } = await import("kysely");
const { uuidv7 } = await import("../src/core/ids");
const { hashPassword } = await import("../src/core/secret");
const { recordFault } = await import("../src/core/faults");
const { runOnce } = await import("../src/core/jobs");
const J = await import("../src/modules/jobs/acts/post");
const JA = await import("../src/modules/jobs/acts/accept");
const JM = await import("../src/modules/jobs/acts/move");
const JQ = await import("../src/modules/jobs/acts/questions");
const JS = await import("../src/modules/jobs/acts/saved");
const M = await import("../src/modules/money/acts/fund");
const MS = await import("../src/modules/money/acts/settle");
const MP = await import("../src/modules/money/acts/payouts");
const SOC = await import("../src/modules/societies/acts/society");
const F = await import("../src/modules/feed/acts/feed");
const C = await import("../src/modules/messages/acts/conversations");
const V = await import("../src/modules/vouches/acts/vouch");
const P = await import("../src/modules/projects/acts/project");
const N = await import("../src/modules/network/acts/network");
const PR = await import("../src/modules/prices/acts/views");
const R = await import("../src/modules/records/acts/looks");
const RD = await import("../src/modules/records/acts/documents");
const RC = await import("../src/modules/records/acts/credentials");
const A = await import("../src/modules/accounts/acts/settings");
const CO = await import("../src/modules/companies/acts/company");
const IND = await import("../src/modules/companies/acts/industry");
const CM = await import("../src/modules/companies/acts/members");
const ST = await import("../src/modules/studio/acts/plan");
const AS = await import("../src/modules/assistant/acts/ask");
const PM = await import("../src/modules/premium/acts/plans");
const SU = await import("../src/modules/support/acts/tickets");
const MO = await import("../src/modules/moderation/acts/appeals");
const AD = await import("../src/modules/admin/acts/invites");
const AM = await import("../src/modules/admin/acts/members");
const AR = await import("../src/modules/admin/acts/reports");
const VE = await import("../src/modules/verification/acts/start");
const NO = await import("../src/modules/notifications/acts/read");
const RA = await import("../src/modules/race/acts/opt");
const DI = await import("../src/modules/directory/acts/shortlist");
const PA = await import("../src/modules/pairs/acts/access");
type Actor = import("../src/core/session").Actor;
const { take } = await import("./seed-take");

const dev = await db().selectFrom("companies").select("id").where("handle", "=", "devco").executeTakeFirst();
const must = <T,>(r: { ok: boolean; says?: string; code?: string; shows?: unknown }, what: string): T => {
  if (!r.ok) throw new Error(`seed:features ${what}: ${r.says} (${r.code})`);
  return r.shows as T;
};
const soft = (r: { ok: boolean; says?: string; code?: string }, what: string) => { if (!r.ok) console.log(`  (skipped ${what}: ${r.says} [${r.code}])`); };

async function actorFor(handle: string, role: "owner" | "manager" | "viewer" = "owner"): Promise<Actor> {
  const c = await db().selectFrom("companies").selectAll().where("handle", "=", handle).executeTakeFirstOrThrow();
  const m = await db().selectFrom("memberships").innerJoin("persons", "persons.id", "memberships.person_id").selectAll("persons").where("memberships.company_id", "=", c.id).where("memberships.role", "=", role).where("memberships.removed_at", "is", null).orderBy("memberships.created_at").executeTakeFirstOrThrow();
  return {
    personId: m.id, email: m.email, personName: m.name, verified: true, operator: m.is_operator, sessionId: uuidv7(),
    companyId: c.id, companyHandle: c.handle, companyName: c.name, companyState: c.state, companyStateReason: c.state_reason, role,
    settings: { timezone: m.timezone, currency: m.currency, dateFormat: m.date_format }, termsAcceptedVersionId: null,
  };
}
async function operatorActor(): Promise<Actor> {
  const p = await db().selectFrom("persons").selectAll().where("email", "=", "dev-ops@example.test").executeTakeFirstOrThrow();
  return { personId: p.id, email: p.email, personName: p.name, verified: true, operator: true, sessionId: uuidv7(), companyId: null, companyHandle: null, companyName: null, companyState: null, companyStateReason: null, role: null, settings: { timezone: p.timezone, currency: p.currency, dateFormat: p.date_format }, termsAcceptedVersionId: null };
}
const step = async (name: string, fn: () => Promise<string | void>) => {
  const done = await db().selectFrom("settings_kv").select("key").where("scope", "=", "demo").where("key", "=", `feat:${name}`).executeTakeFirst();
  if (done) { console.log(`- ${name}: already there`); return; }
  const said = await fn();
  await db().insertInto("settings_kv").values({ scope: "demo", key: `feat:${name}`, value: JSON.stringify({ at: new Date().toISOString() }) }).execute();
  console.log(`- ${name}: ${said ?? "done"}`);
};
const days = (n: number) => new Date(Date.now() + n * 86_400_000);
const demo = async (jobId: string) => { await db().updateTable("jobs").set({ demo: true }).where("id", "=", jobId).execute(); };
const postJob = async (actor: Actor, b: { title: string; fieldId: string; price: number; hold?: "none" | "on_accept" | "on_post"; kinds?: ("fiat" | "usdc" | "other")[]; visibility?: "public" | "members" | "society"; societyId?: string; currency?: "GBP" | "USDC"; description?: string; criteria?: string[]; market?: boolean }) => {
  const { jobId, code } = must<{ jobId: string; code: string }>(await J.post({
    // finished copy: it shows on the public market (26 C-24)
    title: b.title, description: b.description ?? briefFor(b.title),
    fieldId: b.fieldId, price: String(b.price), currency: b.currency ?? "GBP", deadline: days(30),
    criteria: (b.criteria ?? ["Delivered as described", "Both sides tick it"]).map((text) => ({ text })), paymentTerms: { hold: b.hold ?? "none", kinds: b.kinds ?? ["fiat"], upfrontPct: 0 },
    visibility: b.visibility ?? "public", societyId: b.societyId, ...(b.market && { route: { pick: "market" as const } }),
  }, { actor }), `post ${b.title}`);
  if (actor.companyId !== dev?.id) await demo(jobId); // Dev Co is the tester's real company: its jobs count in prices and search, a demo company's never do (SPEC §Platform · 2)
  return { jobId, code };
};
const holdOf = async (jobId: string) => (await db().selectFrom("holds").selectAll().where("job_id", "=", jobId).executeTakeFirstOrThrow());
const fundAndConfirm = async (jobId: string, payer: Actor, op: Actor) => {
  const h = await holdOf(jobId);
  const f = must<{ reference: string | null }>(await M.fundHold({ holdId: h.id }, { actor: payer }), "fund");
  must(await M.confirmReceipt({ holdId: h.id, reference: f.reference ?? `DEMO-${h.id.slice(-6)}` }, { actor: op }), "confirm receipt");
};

if (!dev) { console.error("seed:features needs seed:local (Dev Co) and seed:demo first"); process.exit(1); }
await db().updateTable("companies").set({ plan: "house" }).where((eb) => eb.or([eb("id", "=", dev.id), eb("demo", "=", true)])).execute(); // the tour posts past Free's caps (Plans p1)
const me = await actorFor("devco"); const op = await operatorActor();
const nw = await actorFor("demo-northwind"), hal = await actorFor("demo-halide"), tes = await actorFor("demo-tessellate"), fer = await actorFor("demo-ferro"), mar = await actorFor("demo-marrow"), ione = await actorFor("demo-ione");
const PW = await hashPassword("correct-horse-battery-staple");

// ── People on Dev Co: a manager and a viewer to test roles, an open invite, links, headline, visibility ──
await step("people", async () => {
  for (const [email, name, role] of [["dev-manager@example.test", "Dev Manager", "manager"], ["dev-viewer@example.test", "Dev Viewer", "viewer"]] as const) {
    const has = await db().selectFrom("persons").select("id").where("email", "=", email).executeTakeFirst();
    const pid = has?.id ?? uuidv7();
    if (!has) await db().insertInto("persons").values({ id: pid, email, password_hash: PW, verified_at: new Date(), name }).execute();
    const m = await db().selectFrom("memberships").select("id").where("person_id", "=", pid).where("company_id", "=", me.companyId!).executeTakeFirst();
    if (!m) await db().insertInto("memberships").values({ id: uuidv7(), person_id: pid, company_id: me.companyId!, role }).execute();
  }
  soft(await CM.inviteMember({ email: "dev-colleague@example.test", role: "manager" }, { actor: me }), "invite colleague");
  soft(await A.addSocialLink({ kind: "website", url: "https://devco.example", onCompany: true }, { actor: me }), "link");
  soft(await A.addSocialLink({ kind: "github", url: "https://github.com/devco", onCompany: true }, { actor: me }), "link 2");
  soft(await A.updateProfile({ headline: "Builds explorers and wallets", bio: "Owner of Dev Co. Testing every screen." }, { actor: me }), "profile");
  soft(await R.setHeadline({ headline: "Product engineering for chains that ship", summary: "Explorers, wallets and the indexers behind them. Every job here was counter-signed." }, { actor: me }), "headline");
  soft(await R.setVisibility({ field: "location", audience: "members" }, { actor: me }), "visibility");
  soft(await CO.setFields({ worked: ["DS", "FE", "PR"], wanted: ["SC", "IN"] }, { actor: me }), "fields");
  soft(await IND.setIndustries({ main: "technology.software", more: ["media.design"] }, { actor: me }), "industry"); // client checklist, item 73
  return "manager and viewer on Dev Co (same password), an open colleague invite, two links, headline, location for members only";
});

// ── Jobs in every state, Dev Co as poster ──
await step("jobs-open", async () => {
  const open = await postJob(me, { title: "Explorer front end: token and address pages", fieldId: "FE", price: 240_000, hold: "on_accept" });
  const q = must<{ questionId: string }>(await JQ.ask({ jobId: open.jobId, body: "Is the design system fixed, or can we propose one?" }, { actor: tes }), "question");
  must(await JQ.answer({ questionId: q.questionId, answer: "Fixed: use ours, it is in the repo. Propose changes as a separate job." }, { actor: me }), "answer");
  must(await JQ.ask({ jobId: open.jobId, body: "Which chains does the explorer index today?" }, { actor: hal }), "question 2"); // unanswered, for the poster to answer
  must(await JA.counterOffer({ jobId: open.jobId, price: "300000", note: "Three pages, not two, and we add the search box." }, { actor: tes }), "counter-offer"); // waits on the poster
  must(await JA.invite({ jobId: open.jobId, companyId: nw.companyId! }, { actor: me }), "invitation sent"); // Northwind can accept or decline
  const members = await postJob(me, { title: "Members only: wallet connect review", fieldId: "SC", price: 95_000, visibility: "members" });
  const usdc = await postJob(me, { title: "Paid in USDC: indexer for the bridge events", fieldId: "PR", price: 150_000, hold: "on_accept", kinds: ["usdc"], currency: "USDC" });
  must(await take({ jobId: usdc.jobId }, { actor: nw }), "accept usdc");
  const h = await holdOf(usdc.jobId); must(await M.fundHold({ holdId: h.id }, { actor: me }), "fund usdc"); // the operator confirms the transfer on /ops/money
  const draft = must<{ draftId: string }>(await J.saveDraft({ body: { title: "Half-written: docs site for the SDK", description: "Not ready to post.", fieldId: "DS", price: "60000", currency: "GBP" } }, { actor: me }), "draft");
  must(await J.saveTemplate({ jobId: open.jobId, name: "Front-end page, standard terms" }, { actor: me }), "template");
  const nwOpen = await db().selectFrom("jobs").select("id").where("company_id", "=", nw.companyId!).where("state", "=", "open").orderBy("posted_at").executeTakeFirstOrThrow();
  must(await JS.saveJob({ jobId: nwOpen.id }, { actor: me }), "saved job");
  must(await JS.saveSearch({ name: "Design under 2k", params: { field: "DS", priceMax: "200000", state: "open" } }, { actor: me }), "saved search");
  void members; void draft;
  return "an open job with an answered and an open question, a counter-offer and an invitation; a members-only job; a USDC job funded and awaiting the operator; a draft, a template, a saved job and a saved search";
});

await step("jobs-moving", async () => {
  // accepted, hold pending: Money → You owe
  const owe = await postJob(me, { title: "Accepted, unpaid: audit of the staking module", fieldId: "SC", price: 400_000, hold: "on_accept" });
  must(await take({ jobId: owe.jobId }, { actor: hal }), "accept owe");
  // funded, delivered, waiting on Dev Co's tick
  const tick = await postJob(me, { title: "Delivered, waiting for your tick: onboarding flow", fieldId: "DS", price: 120_000, hold: "on_accept" });
  must(await take({ jobId: tick.jobId }, { actor: tes }), "accept tick"); await fundAndConfirm(tick.jobId, me, op);
  must(await JM.deliver({ jobId: tick.jobId, note: "Figma link and the exported flows are in the room." }, { actor: tes }), "deliver tick");
  must(await JM.confirm({ jobId: tick.jobId }, { actor: tes }), "confirm tick (holder)");
  // paid all the way: invoices on /money
  const paid = await postJob(me, { title: "Paid: indexer for the NFT collection pages", fieldId: "PR", price: 360_000, hold: "on_accept" });
  must(await take({ jobId: paid.jobId }, { actor: nw }), "accept paid"); await fundAndConfirm(paid.jobId, me, op);
  must(await JM.deliver({ jobId: paid.jobId }, { actor: nw }), "deliver paid"); must(await JM.confirm({ jobId: paid.jobId }, { actor: nw }), "c1"); must(await JM.confirm({ jobId: paid.jobId }, { actor: me }), "c2");
  await runOnce(10_000, "seed"); // money.release: manual rail → the operator records it
  must(await MS.recordRelease({ holdId: (await holdOf(paid.jobId)).id, reference: "TRF-DEMO-PAID-1" }, { actor: op }), "record release");
  // disputed: frozen hold on /ops/money
  const disputed = await postJob(me, { title: "Disputed: launch visuals", fieldId: "DS", price: 80_000, hold: "on_accept" });
  must(await take({ jobId: disputed.jobId }, { actor: ione }), "accept disputed"); await fundAndConfirm(disputed.jobId, me, op);
  must(await JM.deliver({ jobId: disputed.jobId }, { actor: ione }), "deliver disputed");
  must(await JM.dispute({ jobId: disputed.jobId, reason: "Half the visuals are placeholders; the brief asked for finals." }, { actor: me }), "dispute");
  // handed back: refund waits for the operator
  const back = await postJob(me, { title: "Handed back: entity memo for the foundation", fieldId: "LE", price: 150_000, hold: "on_accept" });
  must(await take({ jobId: back.jobId }, { actor: mar }), "accept back"); await fundAndConfirm(back.jobId, me, op);
  must(await JM.handBack({ jobId: back.jobId, reason: "Conflict with another client; sorry." }, { actor: mar }), "hand back");
  // withdrawn, then re-cut
  const gone = await postJob(me, { title: "Landing page copy", fieldId: "DS", price: 40_000 });
  must(await J.withdraw({ jobId: gone.jobId, reason: "Scope changed; posting it again with the new brief." }, { actor: me }), "withdraw");
  const recut = must<{ jobId: string }>(await J.repost({ jobId: gone.jobId, deadline: days(20) }, { actor: me }), "repost"); await demo(recut.jobId);
  // expired: a job nobody took before its deadline
  const old = await postJob(me, { title: "Expired: migrate the docs to the new site", fieldId: "DS", price: 30_000 });
  await db().updateTable("jobs").set({ deadline: days(-2) }).where("id", "=", old.jobId).execute();
  await db().insertInto("jobs_queue").values({ id: uuidv7(), kind: "jobs.expire", payload: "{}" }).execute(); await runOnce(10_000, "seed");
  // hand-on proposed to a job Dev Co holds: Northwind decides
  const held = await postJob(nw, { title: "Held by Dev Co, hand-on proposed: RPC dashboard", fieldId: "FE", price: 110_000, market: true }); // on the Market from the start, so Tessellate may see it (#147 offers people known first)
  must(await take({ jobId: held.jobId }, { actor: me }), "accept held");
  must(await JM.proposeHandOn({ jobId: held.jobId, toCompanyId: tes.companyId!, reason: "Tessellate has the design system; faster in their hands." }, { actor: me }), "hand-on");
  // a job Dev Co holds that is delivered and waits on the poster
  const theirs = await postJob(hal, { title: "Dev Co delivered, poster to tick: explorer API", fieldId: "PR", price: 200_000 });
  must(await take({ jobId: theirs.jobId }, { actor: me }), "accept theirs"); must(await JM.deliver({ jobId: theirs.jobId, note: "Endpoints documented in the room." }, { actor: me }), "deliver theirs"); must(await JM.confirm({ jobId: theirs.jobId }, { actor: me }), "confirm theirs");
  return "accepted-unpaid, delivered-awaiting-your-tick, paid with invoices, disputed, handed back, withdrawn and re-cut, expired, a hand-on to decide, and a job you delivered";
});

// ── Money: a payout destination and a payout request from a job Dev Co was paid for; a refund in the operator's queue ──
await step("money", async () => {
  const earn = await postJob(nw, { title: "Sequencer status page", fieldId: "FE", price: 250_000, hold: "on_accept" });
  must(await take({ jobId: earn.jobId }, { actor: me }), "accept earn"); await fundAndConfirm(earn.jobId, nw, op);
  must(await JM.deliver({ jobId: earn.jobId }, { actor: me }), "deliver earn"); must(await JM.confirm({ jobId: earn.jobId }, { actor: me }), "c1"); must(await JM.confirm({ jobId: earn.jobId }, { actor: nw }), "c2");
  await runOnce(10_000, "seed");
  must(await MS.recordRelease({ holdId: (await holdOf(earn.jobId)).id, reference: "TRF-DEMO-EARN-1" }, { actor: op }), "record release earn");
  const dest = must<{ destinationId: string }>(await MP.addPayoutDestination({ rail: "manual", label: "Dev Co current account", currency: "GBP", details: "Sort 04-00-04 · account 12345678" }, { actor: me }), "destination");
  must(await MP.requestPayout({ destinationId: dest.destinationId, amount: "100000" }, { actor: me }), "payout"); // waits on /ops/money
  const refund = await postJob(nw, { title: "Refund pending: handed back by Dev Co", fieldId: "PR", price: 70_000, hold: "on_accept" });
  must(await take({ jobId: refund.jobId }, { actor: me }), "accept refund"); await fundAndConfirm(refund.jobId, nw, op);
  must(await JM.handBack({ jobId: refund.jobId, reason: "We under-scoped it; better to hand it back now." }, { actor: me }), "hand back refund");
  await runOnce(10_000, "seed");
  return "a balance from a paid job, a payout destination and a £1,000 payout request, and a refund waiting for the operator";
});

// ── Societies: every door kind, an application queue with a vote, an invitation to answer ──
await step("societies", async () => {
  const mine = must<{ societyId: string }>(await SOC.create({ slug: "explorer-builders", name: "Explorer builders", purpose: "Teams that build block explorers and the indexers behind them. Members vote on who joins.", door: { kind: "vote", threshold: 2 } }, { actor: me }), "society vote");
  for (const a of [tes, hal]) soft(await SOC.apply({ societyId: mine.societyId }, { actor: a }), "apply vote"); // both on Operator (seed-demo): Free holds one seat
  const app = await db().selectFrom("society_applications").select("id").where("society_id", "=", mine.societyId).where("company_id", "=", tes.companyId!).executeTakeFirst();
  if (app) soft(await SOC.vote({ applicationId: app.id, vote: true }, { actor: me }), "vote");
  const bar = must<{ societyId: string }>(await SOC.create({ slug: "score-seventy", name: "Score seventy", purpose: "A score of 70 or more opens the door. The gauge says what would pass.", door: { kind: "score_min", min: 70 } }, { actor: hal }), "society score");
  soft(await SOC.apply({ societyId: bar.societyId }, { actor: me }), "apply score"); // refused with the number, unless Dev Co is already there
  const inviteOnly = must<{ societyId: string }>(await SOC.create({ slug: "capital-table", name: "Capital table", purpose: "Investors and the lawyers they work with. Invitation only.", door: { kind: "invite" } }, { actor: fer }), "society invite");
  must(await SOC.inviteCompany({ societyId: inviteOnly.societyId, companyId: me.companyId!, reason: "You ship for two of our portfolio teams." }, { actor: fer }), "invite devco"); // a request in Dev Co's inbox
  must(await SOC.post({ societyId: mine.societyId, body: "Welcome. First question for the room: which indexer do you run in production?" }, { actor: me }), "room post");
  return "Explorer builders (vote door, two applicants, one vote cast), Score seventy (score door), Capital table (invitation waiting in your requests)";
});

// ── Network, vouches, pairs, directory ──
await step("network", async () => {
  soft(await N.setAvailability({ available: true, note: "One front-end pair free from next month.", fields: ["FE", "DS"] }, { actor: me }), "availability");
  soft(await N.askIntroduction({ viaCompanyId: nw.companyId!, toCompanyId: hal.companyId!, body: "We want a review of the staking module before launch." }, { actor: me }), "intro asked"); // waits in Northwind's requests
  soft(await N.askIntroduction({ viaCompanyId: nw.companyId!, toCompanyId: me.companyId!, body: "Dev Co built the status page you use; we want the same." }, { actor: tes }), "intro to devco"); // waits in Northwind's requests
  soft(await V.recommend({ toCompanyId: tes.companyId!, fieldId: "DS", body: "Careful design work, on time and well explained." }, { actor: me }), "recommendation given"); // needs a confirmed link (Checklist 86)
  soft(await V.recommend({ toCompanyId: me.companyId!, fieldId: "FE", body: "Fast, tidy front-end work we would hire again." }, { actor: nw }), "recommendation to devco");
  soft(await DI.shortlist({ companyId: hal.companyId!, note: "Audit candidates for Q1." }, { actor: me }), "shortlist");
  soft(await DI.shortlist({ companyId: mar.companyId!, note: "Entity work." }, { actor: me }), "shortlist 2");
  soft(await PA.openTo({ otherCompanyId: nw.companyId!, audience: "members" }, { actor: me }), "pair opened");
  soft(await RA.optIn({}, { actor: me }), "race");
  return "available for work, an introduction asked and one to decide, a vouch given and one offered to you, two shortlisted companies, the Dev Co & Northwind page open to members, in the Race";
});

// ── The Wire ──
await step("wire", async () => {
  const open = await db().selectFrom("jobs").select("id").where("company_id", "=", me.companyId!).where("state", "=", "open").where("visibility", "=", "public").orderBy("posted_at").executeTakeFirst();
  const p1 = must<{ postId: string }>(await F.post({ body: "We are hiring a front-end team for the explorer. Open job attached; questions on the job page, please.", fieldId: "FE", topic: "hiring", jobId: open?.id ?? null }, { actor: me }), "post");
  must(await F.reply({ parentId: p1.postId, body: "We can take the token pages; sent a counter-offer." }, { actor: tes }), "reply");
  must(await F.like({ postId: p1.postId }, { actor: nw }), "like");
  must(await F.offer({ postId: p1.postId, body: "Halide can review the wallet-connect flow alongside." }, { actor: hal }), "offer"); // a request
  const p2 = must<{ postId: string }>(await F.post({ body: "Indexers: what do you do when a reorg is deeper than your confirmation depth? Looking for war stories.", fieldId: "PR", topic: "indexing" }, { actor: me }), "post 2");
  must(await F.quote({ quoteOfId: p2.postId, body: "We roll back by block hash, never by height. Hard-won." }, { actor: nw }), "quote");
  soft(await F.follow({ topic: "tag:indexing" }, { actor: me }), "follow topic");
  soft(await F.follow({ topic: "field:FE" }, { actor: me }), "follow field");
  const theirs = await db().selectFrom("posts").select("id").where("company_id", "=", fer.companyId!).executeTakeFirst();
  if (theirs) soft(await F.report({ postId: theirs.id, reason: "Reads like an advert for a fund, not a post about work." }, { actor: me }), "report post"); // on /ops/reports
  return "two posts by Dev Co with a reply, a like, a quote and an offer; a topic and a field followed; one report in the operator's queue";
});

// ── Messages: a live thread, an archived one, a muted one, a held one, a request of each kind ──
await step("messages", async () => {
  const c1 = must<{ conversationId: string }>(await C.open({ toCompanyId: nw.companyId!, body: "Before the RPC dashboard: can you share the metrics endpoint?" }, { actor: me }), "open");
  must(await C.send({ conversationId: c1.conversationId, body: "Yes: /metrics on the sequencer, token in the room." }, { actor: nw }), "send");
  const c2 = must<{ conversationId: string }>(await C.open({ toCompanyId: mar.companyId!, body: "Thanks for the memo. Closing this thread." }, { actor: me }), "open 2");
  must(await C.archive({ conversationId: c2.conversationId, on: true }, { actor: me }), "archive");
  const c3 = must<{ conversationId: string }>(await C.open({ toCompanyId: fer.companyId!, body: "We are not raising right now; muting the thread." }, { actor: me }), "open 3");
  must(await C.mute({ conversationId: c3.conversationId, on: true }, { actor: me }), "mute");
  soft(await A.updateSettings({ contactRule: "nobody" }, { actor: ione }), "ione nobody");
  const held = await C.open({ toCompanyId: ione.companyId!, body: "Would you take the launch visuals again once the dispute is settled?" }, { actor: me });
  soft(held, "held message"); // held: Ione takes messages from nobody right now
  return "a thread with Northwind, an archived one with Marrow, a muted one with Ferro, and a message to Ione held by their contact rule";
});

// ── A project with a dependency and an invitation; a Studio plan half posted ──
await step("projects-studio", async () => {
  const mine = await db().selectFrom("jobs").select(["id", "title"]).where("company_id", "=", me.companyId!).where("state", "in", ["open", "accepted"]).where("visibility", "=", "public").orderBy("posted_at").limit(2).execute();
  if (mine.length === 2) {
    const proj = must<{ id: string }>(await P.create({ title: "Explorer v2", objective: "Token pages, the indexer behind them and a review before launch.", jobIds: mine.map((j) => j.id) }, { actor: me }), "project");
    soft(await P.setDependency({ projectId: proj.id, jobId: mine[1]!.id, dependsOnJobId: mine[0]!.id }, { actor: me }), "dependency");
    soft(await P.inviteCompany({ projectId: proj.id, companyId: tes.companyId!, part: "Design of every page in the project." }, { actor: me }), "project invite");
  }
  const plan = must<{ planId: string }>(await ST.decompose({ objective: "Launch a public testnet explorer: token pages, an indexer for bridge events, a security review of the wallet connect flow, and launch visuals." }, { actor: me }), "decompose");
  const rows = (await db().selectFrom("studio_plans").select("rows").where("id", "=", plan.planId).executeTakeFirstOrThrow()).rows as { seq: number; title: string; fieldId: string; price?: string | null; currency: string; criteria: string[]; dependsOn: number[] }[];
  const priced = rows.map((r) => ({ ...r, price: r.price ?? "120000" }));
  soft(await ST.savePlan({ planId: plan.planId, rows: priced, title: "Testnet explorer launch" }, { actor: me }), "save plan");
  soft(await ST.postPlan({ planId: plan.planId, seqs: [priced[0]!.seq] }, { actor: me }), "post one row"); // the rest of the plan stays open on /studio
  return "project Explorer v2 with a dependency and an invitation to Tessellate; a Studio plan priced, one row posted";
});

// ── Assistant, prices, SEO ──
await step("assistant-prices-seo", async () => {
  const a1 = await AS.ask({ question: "What have I delivered?" }, { actor: me }); soft(a1, "ask 1");
  const threadId = a1.ok ? (a1.shows as { threadId?: string }).threadId : undefined;
  soft(await AS.ask({ threadId: threadId ?? null, question: "What am I owed?" }, { actor: me }), "ask 2");
  soft(await AS.ask({ question: "Who could I ask for a security review?" }, { actor: me }), "ask 3");
  soft(await PR.saveView({ name: "Front end, this year", params: { field: "FE", days: 365 } }, { actor: me }), "price view");
  soft(await PR.setAlert({ fieldId: "FE", metric: "p50", direction: "below", threshold: "100000" }, { actor: me }), "price alert");
  await db().insertInto("jobs_queue").values({ id: uuidv7(), kind: "prices.snapshot", payload: "{}" }).execute(); await runOnce(20_000, "seed");
  // a finished scan: the job fetches a live site, so the finished row is written directly, with findings a real scan produces
  const has = await db().selectFrom("visibility_scans").select("id").where("company_id", "=", me.companyId!).executeTakeFirst();
  if (!has) {
    const findings = [
      { key: "title", ok: true, says: "The page has a title: Dev Co" }, { key: "description", ok: false, says: "No meta description: engines and assistants invent one" },
      { key: "h1", ok: true, says: "One H1" }, { key: "schema", ok: false, says: "No structured data: assistants cannot read what you do" },
      { key: "https", ok: true, says: "Served over https" }, { key: "robots", ok: true, says: "robots.txt allows crawling" },
      { key: "sitemap", ok: false, says: "No sitemap.xml" }, { key: "og", ok: false, says: "No link preview (og:title, og:image)" },
      { key: "speed", ok: true, says: "Responded in 410 ms" }, { key: "contact", ok: true, says: "A way to reach you is on the page" },
    ];
    const proposed = [
      { seq: 1, title: "Write meta descriptions and link previews for every page", field: "DS", from: ["description", "og"], criteria: ["Every public page has a description under 160 characters", "og:title and og:image set"] },
      { seq: 2, title: "Add structured data (Organization, Product) to the site", field: "FE", from: ["schema"], criteria: ["JSON-LD validates", "Rich result test passes"] },
      { seq: 3, title: "Generate and submit a sitemap", field: "FE", from: ["sitemap"], criteria: ["sitemap.xml lists every public page", "Submitted to the engines"] },
    ];
    await db().insertInto("visibility_scans").values({ id: uuidv7(), company_id: me.companyId!, requested_by: me.personId, site: "https://devco.example", markets: JSON.stringify(["UK"]), credits: 0, state: "done", findings: JSON.stringify({ facts: { status: 200, title: "Dev Co" }, findings, score: 60 }), proposed_jobs: JSON.stringify(proposed), done_at: new Date() }).execute();
  }
  return "three assistant questions (one thread of two), a price view and alert, a finished visibility scan with three proposed jobs";
});

// ── Premium, support, moderation, verification, operator tooling ──
await step("ops", async () => {
  soft(await PM.subscribe({ plan: "operator" }, { actor: me }), "subscribe"); // pending until the operator records the payment
  const t1 = must<{ reference: string; id: string }>(await SU.openTicket({ email: me.email, subject: "Export never arrived", body: "I pressed Build my export yesterday and nothing came." }, { actor: me }), "ticket");
  soft(await SU.reply({ ticketId: t1.id, body: "The export runs when the worker runs: `npm run worker` locally. It is on the way now." }, { actor: op }), "reply");
  must(await SU.openTicket({ email: me.email, subject: "Score did not move after a paid job", body: "We were paid for the status page and the score is the same." }, { actor: me }), "ticket 2"); // open, for the operator
  soft(await MO.reportCompany({ companyId: ione.companyId!, reason: "Delivered placeholders as finals and called it done.", evidence: "Job 'Disputed: launch visuals'." }, { actor: me }), "report company");
  const rep = await db().selectFrom("reports").select("id").where("by_company_id", "=", me.companyId!).orderBy("created_at", "desc").executeTakeFirst();
  if (rep) soft(await AR.takeReport({ reportId: rep.id }, { actor: op }), "take report");
  soft(await MO.appeal({ about: "Restriction on Ione Growth", body: "We dispute the restriction placed after the report; the visuals were agreed as drafts in the room." }, { actor: ione }), "appeal");
  soft(await VE.startCheck({ kind: "entity", note: "Dev Co Ltd, Bangalore" }, { actor: me }), "entity check"); // pending on /ops/checks
  const ioneOwner = await actorFor("demo-ione");
  soft(await AM.setMemberState({ companyId: ioneOwner.companyId!, state: "restricted", reason: "Two disputes in a month; posting paused while they are decided." }, { actor: op }), "restrict ione");
  soft(await AD.makeInviteLink({ cap: 10, note: "Launch partners, October" }, { actor: op }), "invite link");
  await recordFault({ route: "page:/network", message: "demo: map render threw on an empty edge set", personId: me.personId });
  await recordFault({ route: "act:jobs.post", message: "demo: deadline parse failed for '31/02/2026'", personId: me.personId });
  soft(await NO.setPref({ category: "messages", product: true, email: "digest" }, { actor: me }), "pref");
  soft(await RD.declareLicence({ kind: "iso-27001", number: "DEMO-ISO-2026-001" }, { actor: me }), "licence declared"); // waits for a counterparty to confirm
  soft(await RC.makeCredential({ fields: ["name", "score", "deliveries"], expiresInDays: 30 }, { actor: me }), "credential");
  return "a plan purchase pending, two tickets (one answered), a report taken by the operator, an appeal, an entity check pending, Ione restricted, an invite link, two faults, a digest preference, a declared licence and a credential link";
});

// ── Dev Co's own jobs are real rows: prices and search read them; a snapshot so /prices has figures ──
await step("devco-real", async () => {
  const r = await db().updateTable("jobs").set({ demo: false }).where("company_id", "=", me.companyId!).execute();
  await db().insertInto("jobs_queue").values({ id: uuidv7(), kind: "prices.snapshot", payload: "{}" }).execute(); await runOnce(20_000, "seed");
  return `${Number(r[0]?.numUpdatedRows ?? 0)} of Dev Co's jobs marked real; prices snapshotted`;
});

// ── A demo company's rooms and Wire posts are demonstration rows, as its jobs are: every screen marks them (25 T-20) ──
await step("demo-marks", async () => {
  const demoCos = db().selectFrom("companies").select("id").where("demo", "=", true);
  const rooms = await db().updateTable("societies").set({ demo: true }).where("owner_company_id", "in", demoCos).where("demo", "=", false).executeTakeFirst();
  const posts = await db().updateTable("posts").set({ demo: true }).where("company_id", "in", demoCos).where("demo", "=", false).executeTakeFirst();
  return `${Number(rooms.numUpdatedRows)} rooms and ${Number(posts.numUpdatedRows)} Wire posts marked demo`;
});

// ── Owed to you: a job Dev Co delivered with the money held, waiting only for the poster's tick ──
await step("owed", async () => {
  const j = await postJob(hal, { title: "Wallet connect flow, front end", fieldId: "FE", price: 95_000, hold: "on_accept" }); // FE: Dev Co holds no audit licence, so SC would refuse
  must(await take({ jobId: j.jobId }, { actor: me }), "accept owed"); await fundAndConfirm(j.jobId, hal, op);
  must(await JM.deliver({ jobId: j.jobId, note: "Report in the room." }, { actor: me }), "deliver owed"); must(await JM.confirm({ jobId: j.jobId }, { actor: me }), "confirm owed");
  await db().updateTable("visibility_scans").set({ findings: sql`replace(findings::text, '"id":', '"key":')::jsonb` }).where("company_id", "=", me.companyId!).execute();
  return "a held, delivered job waiting for Halide's tick: Owed to you on /money; the scan's findings keyed like a real scan";
});

console.log("seed:features ok — open http://localhost:3000 as dev-owner@example.test, /ops as dev-ops@example.test; README lists where each feature shows");
await db().destroy();
