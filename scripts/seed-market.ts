// seed:market — a tidy market for looking at the Market page itself: exactly two projects (one of 2 steps, one of 5) and five
// jobs that stand alone, posted through the real acts by three believable companies, every row readable by a stranger.
// Anything open on the market beforehand is withdrawn first (through the withdraw act, reason recorded), so the page shows
// only this set. Settled and taken jobs are left alone: the tape and the records keep their history. Safe to run twice.
import { deflateSync } from "node:zlib";
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
await import("../src/registry/jobs");
const { env } = await import("../src/core/env");
// it withdraws or posts real jobs through the acts: never against a shared database (review of #36)
if (env().APP_ENV !== "local") { console.error("seed:market runs only with APP_ENV=local; never a shared host"); process.exit(1); }
// APP_ENV defaults to local, so a .env.local pointed at a hosted database would pass that alone: the database must be on this machine too
if (!/^(localhost|127\.0\.0\.1|::1|db)$/.test(new URL(env().DATABASE_URL).hostname.replace(/^\[|\]$/g, ""))) { console.error("seed:market runs only against a database on this machine"); process.exit(1); }
const { db, tx } = await import("../src/core/db/client");
const { uuidv7 } = await import("../src/core/ids");
const { hashPassword } = await import("../src/core/secret");
const { post, withdraw } = await import("../src/modules/jobs/acts/post");
const { accept } = await import("../src/modules/jobs/acts/accept");
const { deliver, confirm } = await import("../src/modules/jobs/acts/move");
const { uploadImage } = await import("../src/modules/records/acts/documents");
const { create: createProject, addJob, setDependency, removeDependency } = await import("../src/modules/projects/acts/project");
type Actor = import("../src/core/session").Actor;

const COMPANIES = [
  { handle: "atlas-labs", name: "Atlas Labs", trade: "Wallet and protocol engineering", location: "Lisbon", size: "11-50", fields: ["PR", "FE"], description: "We build a self-custody wallet and the rails under it." },
  { handle: "fieldstone", name: "Fieldstone Interiors", trade: "Office fit-outs", location: "London", size: "11-50", fields: ["CT"], description: "Offices designed, built and handed over on a date." },
  { handle: "juniper-design", name: "Juniper Design Co", trade: "Brand and product design", location: "Manchester", size: "2-10", fields: ["DS", "FE"], description: "Identities and interfaces for companies that want to look like they mean it." },
  { handle: "meridian-research", name: "Meridian Research", trade: "User and market research", location: "Remote", size: "2-10", fields: ["RS"], description: "Interviews, numbers and short reports people actually read." },
];

type Spec = { field: string; title: string; description: string; price: number; days: number; criteria: string[]; upfrontPct?: number; hold?: "none" | "on_accept" };
const day = (n: number) => new Date(Date.now() + n * 86_400_000);

// ── the two projects: each step is its own job. `deps` is pairs of step numbers, [step, waitsOnStep]: a chain where the work
// really is one-after-another, and a fork where two steps can run at the same time (the wallet's review and servers both
// follow the build and wait on nothing else, so they are takeable together the moment the build is confirmed). ──
const PROJECTS: { by: string; title: string; objective: string; steps: Spec[]; deps: [number, number][] }[] = [
  {
    by: "fieldstone", title: "New website for Fieldstone", objective: "Replace the old site: first the design, then the build.", deps: [[2, 1]],
    steps: [
      { field: "DS", title: "Design our new website, 12 pages", description: "Our site is ten years old. Design a new one: home, about, eight project pages, contact and a page for careers. We have photography; you bring the layout and the type.", price: 350_000, days: 21, hold: "none", criteria: ["A clickable design for all 12 pages", "Looks right on a phone as well as a desktop", "One round of changes after our comments"] },
      { field: "FE", title: "Build the website from the approved design", description: "Build the site exactly as the approved design shows, and connect the contact form to our inbox. We will point our domain at it when both sides have ticked.", price: 480_000, days: 45, criteria: ["Every page matches the approved design", "Loads in under two seconds on a phone", "We can edit the text ourselves without a developer"] },
    ],
  },
  {
    // a real graph, not a chain: 1 → 2 → 3, then the review and the servers run SIDE BY SIDE off the build, and launch day
    // needs BOTH of them finished — a step with two dependencies (the join), which the model carries as two rows
    by: "atlas-labs", title: "Wallet app, design to launch", objective: "From user interviews to a launched, reviewed app.", deps: [[2, 1], [3, 2], [4, 3], [5, 3], [6, 4], [6, 5]],
    steps: [
      { field: "RS", title: "Talk to 20 of our users and write up what they need", description: "Twenty interviews with people who used our wallet this year: what they do with it, where they get stuck, what they would pay for. We introduce you; you run the calls and write it up.", price: 180_000, days: 14, hold: "none", criteria: ["20 interviews done and recorded", "A short report we can act on, with the five clearest asks"] },
      { field: "DS", title: "Design every screen of the wallet app", description: "Design the whole app from the research report: onboarding, send, receive, history, settings. Follow our brand colours; everything else is yours to propose.", price: 420_000, days: 30, hold: "none", criteria: ["Every screen of the five flows covered", "A clickable walkthrough we can put in front of users", "One round of changes after testing"] },
      { field: "FE", title: "Build the app from the designs", description: "Build the designed app for iPhone and Android. Our chain and signing libraries exist already; this job is the screens, the flows and the polish.", price: 950_000, days: 60, criteria: ["Matches the approved designs", "Works on iPhone and Android", "Passes our test checklist, which is part of the brief"] },
      { field: "SC", title: "Security review before launch", description: "Review the built app before it goes to the stores: key handling, signing, storage, the update path. Write the findings so our whole team can read them.", price: 600_000, days: 75, criteria: ["Every finding written up with how to reproduce it", "A fix list ordered by risk", "A re-check of the fixes before sign-off"] },
      { field: "IN", title: "Run the app's servers for the first six months", description: "Host and watch the app's backend for six months from launch: uptime, backups, alerts, and a monthly note telling us how it went. Setting up can run alongside the security review; both only need the build.", price: 360_000, days: 90, criteria: ["Online 99.9% of the time, measured monthly", "A monthly health report in plain words", "An alert reaches us within five minutes of an outage"] },
      { field: "FE", title: "Put the app in both stores and run launch day", description: "Submit to the App Store and Play Store, clear their reviews, and be on hand through launch day. Needs the security review signed off and the servers running, so it waits on both.", price: 120_000, days: 100, criteria: ["Live in both app stores", "The launch-day checklist all ticked, with us on the call"] },
    ],
  },
];

// ── five jobs that stand alone ──
const SOLO: ({ by: string } & Spec)[] = [
  { by: "atlas-labs", field: "CT", title: "Fit out our new 12-desk office", description: "We signed the lease on a shell in Lisbon. Desks, a meeting room, a small kitchen, lighting and cabling: make it an office we can work in.", price: 2_400_000, days: 60, upfrontPct: 20, criteria: ["Desks, meeting room and kitchen finished as drawn", "Passed the building's final inspection", "Snag list cleared within two weeks of handover"] },
  { by: "atlas-labs", field: "TK", title: "Review our token's fee model", description: "Our fees were set two years ago and the market moved. Explain what we charge today in plain words, compare it with three peers, and propose changes with the numbers behind them.", price: 260_000, days: 21, criteria: ["The current model explained in plain words", "Three concrete changes, each with its cost and its risk"] },
  { by: "juniper-design", field: "LE", title: "A contractor agreement we can reuse", description: "We hire freelance designers most months. One agreement we can send every time: payment terms, who owns the work, notice on both sides. England and Wales.", price: 120_000, days: 14, criteria: ["Covers payment, ownership of the work and notice", "Plain English we can send without a lawyer in the room"] },
  { by: "juniper-design", field: "RS", title: "A monthly report on our market, three months", description: "Who is hiring design studios, what rates are moving, which sectors are spending. One short report a month, three months running.", price: 90_000, days: 30, criteria: ["Three monthly reports, each on time", "Each under five pages and readable in ten minutes"] },
  { by: "fieldstone", field: "DS", title: "A logo for our sister company", description: "We are opening a residential arm under a new name. A logo and the basics around it: colours, one typeface, and files in every size we will need.", price: 65_000, days: 21, criteria: ["Three directions to choose from", "Final files in every size and format we need", "A one-page sheet saying how to use it"] },
];

const PW = await hashPassword("market-seed-not-for-real-use");
const operator = await db().selectFrom("persons").select("id").where("is_operator", "=", true).orderBy("created_at").executeTakeFirst();
const known = new Set((await db().selectFrom("fields").select("id").execute()).map((f) => f.id));

let made = 0;
for (const c of COMPANIES) {
  await tx(async (t) => {
    const existing = await t.selectFrom("companies").select("id").where("handle", "=", c.handle).executeTakeFirst();
    if (existing) return;
    const companyId = uuidv7(); const personId = uuidv7();
    await t.insertInto("persons").values({ id: personId, email: `${c.handle}@seed.pantara.invalid`, password_hash: PW, verified_at: new Date(), name: `${c.name.split(" ")[0]} Owner` }).execute();
    await t.insertInto("companies").values({ id: companyId, handle: c.handle, name: c.name, trade: c.trade, location: c.location, size: c.size, description: c.description }).execute();
    await t.insertInto("memberships").values({ id: uuidv7(), person_id: personId, company_id: companyId, role: "owner" }).execute();
    await t.insertInto("identity_checks").values({ id: uuidv7(), person_id: personId, company_id: companyId, kind: "person", provider: "demo", state: "passed", checked_by: operator?.id ?? personId, checked_at: new Date(), notes: "market seed" }).execute();
    const fields = c.fields.filter((f) => known.has(f));
    if (fields.length) await t.insertInto("company_fields").values(fields.map((f) => ({ company_id: companyId, field_id: f, kind: "worked" as const }))).execute();
    made++;
  });
}

// Free allows 3 open jobs at once (Plans p2); the posters here hold up to 7, so they sit on Operator like seed:demo's busiest rooms
await db().updateTable("companies").set({ plan: "operator" }).where("handle", "in", COMPANIES.map((c) => c.handle)).where("plan", "=", "standard").execute();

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
  if (!r.ok) throw new Error(`seed:market ${what}: ${r.says} (${r.code})`);
  return r.shows as T;
};

// ── clear the floor: every job still open comes off the market, through the act, with the reason recorded ──
const mine = new Set([...PROJECTS.flatMap((p) => p.steps.map((s) => s.title)), ...SOLO.map((s) => s.title)]);
const open = await db().selectFrom("jobs").innerJoin("companies", "companies.id", "jobs.company_id").select(["jobs.id as id", "jobs.title as title", "jobs.company_id as company", "jobs.posted_at as at", "companies.handle as handle"]).where("jobs.state", "=", "open").execute();
let cleared = 0;
for (const j of open) {
  // a previous run of this seed stays — unless an older job with the same poster and title exists in any live state, which makes this one a duplicate
  if (mine.has(j.title)) {
    const older = await db().selectFrom("jobs").select("id").where("company_id", "=", j.company).where("title", "=", j.title).where("state", "not in", ["withdrawn", "expired"]).where("posted_at", "<", j.at!).executeTakeFirst();
    if (!older) continue;
  }
  const poster = await actorFor(j.handle);
  must(await withdraw({ jobId: j.id, reason: "Taken down to reset the market demonstration data." }, { actor: poster }), `withdraw ${j.title}`);
  cleared++;
}

// ── the two projects and the five solo jobs, through the acts ──
const paid = (s: Spec) => ({ hold: s.hold ?? "on_accept" as const, kinds: ["fiat" as const], upfrontPct: s.upfrontPct ?? 0 });
async function postOne(by: string, s: Spec): Promise<string | null> {
  const poster = await actorFor(by);
  // whatever state a past run left it in (a moved step is no longer open), the job exists: never post the same title twice
  const done = await db().selectFrom("jobs").select("id").where("company_id", "=", poster.companyId!).where("title", "=", s.title).where("state", "not in", ["withdrawn", "expired"]).executeTakeFirst();
  if (done) return null;
  const { jobId } = must<{ jobId: string }>(await post({ title: s.title, description: s.description, fieldId: s.field, price: s.price, currency: "GBP", deadline: day(s.days), criteria: s.criteria.map((text) => ({ text })), paymentTerms: paid(s), visibility: "public" }, { actor: poster }), `post ${s.title}`);
  return jobId;
}

let jobsMade = 0; let projectsMade = 0;
for (const p of PROJECTS) {
  const ids: string[] = [];
  for (const s of p.steps) {
    const id = await postOne(p.by, s);
    if (id) { ids.push(id); jobsMade++; }
    else { const row = await db().selectFrom("jobs").innerJoin("companies", "companies.id", "jobs.company_id").select("jobs.id as id").where("companies.handle", "=", p.by).where("jobs.title", "=", s.title).where("jobs.state", "not in", ["withdrawn", "expired"]).orderBy("jobs.posted_at", "asc").executeTakeFirstOrThrow(); ids.push(row.id); }
  }
  const poster = await actorFor(p.by);
  let projectId = (await db().selectFrom("projects").select("id").where("title", "=", p.title).executeTakeFirst())?.id;
  if (!projectId) { projectId = must<{ id: string }>(await createProject({ title: p.title, objective: p.objective, jobIds: ids }, { actor: poster }), `project ${p.title}`).id; projectsMade++; }
  // a step added to the spec after the project was first made joins it here
  const inProject = new Set((await db().selectFrom("project_jobs").select("job_id").where("project_id", "=", projectId).execute()).map((r) => r.job_id));
  for (const id of ids) if (!inProject.has(id)) must(await addJob({ projectId, jobId: id }, { actor: poster }), `add step to ${p.title}`);
  // the declared graph wins: links not declared are removed, links declared and missing are set, so a re-run converges
  const want = new Set(p.deps.map(([a, b]) => `${ids[a - 1]}:${ids[b - 1]}`));
  const links = await db().selectFrom("project_dependencies").select(["job_id", "depends_on_job_id"]).where("project_id", "=", projectId).execute();
  for (const l of links) if (!want.has(`${l.job_id}:${l.depends_on_job_id}`)) must(await removeDependency({ projectId, jobId: l.job_id, dependsOnJobId: l.depends_on_job_id }, { actor: poster }), `remove dependency ${p.title}`);
  for (const w of want) { const [j, d] = w.split(":"); if (!links.some((l) => l.job_id === j && l.depends_on_job_id === d)) must(await setDependency({ projectId, jobId: j!, dependsOnJobId: d! }, { actor: poster }), `dependency ${p.title}`); }
}
for (const s of SOLO) if (await postOne(s.by, s)) jobsMade++;

// ── life on the road: one step finished, one being worked on, one delivered and waiting on ticks, so the page shows every colour ──
const ADVANCE: { poster: string; title: string; holder: string; to: "accepted" | "delivered" | "confirmed" }[] = [
  { poster: "atlas-labs", title: "Talk to 20 of our users and write up what they need", holder: "meridian-research", to: "confirmed" },
  { poster: "atlas-labs", title: "Design every screen of the wallet app", holder: "juniper-design", to: "accepted" },
  { poster: "fieldstone", title: "Design our new website, 12 pages", holder: "juniper-design", to: "delivered" },
];
let moved = 0;
for (const a of ADVANCE) {
  const poster = await actorFor(a.poster); const holder = await actorFor(a.holder);
  const j = await db().selectFrom("jobs").select(["id", "state"]).where("company_id", "=", poster.companyId!).where("title", "=", a.title).executeTakeFirstOrThrow();
  if (j.state !== "open" && j.state !== "accepted" && j.state !== "delivered") continue; // already where a past run left it
  if (j.state === "open") must(await accept({ jobId: j.id }, { actor: holder }), `accept ${a.title}`);
  if (a.to !== "accepted" && j.state !== "delivered") must(await deliver({ jobId: j.id }, { actor: holder }), `deliver ${a.title}`);
  if (a.to === "confirmed") { must(await confirm({ jobId: j.id }, { actor: holder }), `confirm ${a.title}`); must(await confirm({ jobId: j.id }, { actor: poster }), `confirm ${a.title} by poster`); }
  moved++;
}

// ── a logo for each company, painted here as a real PNG and put on the record through the act (records.uploadImage) ──
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) { c ^= buf[i]!; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
  return (c ^ 0xffffffff) >>> 0;
}
function pngOf(size: number, px: (x: number, y: number) => [number, number, number]): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const out = Buffer.alloc(8 + data.length + 4);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), 8 + data.length);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2; // 8-bit truecolour
  const raw = Buffer.alloc(size * (1 + size * 3));
  for (let y = 0; y < size; y++) { const row = y * (1 + size * 3); raw[row] = 0; for (let x = 0; x < size; x++) { const [r, g, b] = px(x, y); const o = row + 1 + x * 3; raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; } }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const N = 128, mid = N / 2;
const dist = (x: number, y: number) => Math.hypot(x - mid + 0.5, y - mid + 0.5);
type RGB = [number, number, number];
const LOGOS: Record<string, (x: number, y: number) => RGB> = {
  // Atlas Labs: an orbit — a white ring and its moon on deep indigo
  "atlas-labs": (x, y) => { const d = dist(x, y); const moon = Math.hypot(x - N * 0.72, y - N * 0.3) < N * 0.07; return moon || Math.abs(d - N * 0.3) < N * 0.035 ? [255, 255, 255] : [43, 38, 110]; },
  // Fieldstone Interiors: courses of brick — white mortar lines on terracotta
  "fieldstone": (x, y) => { const row = Math.floor(y / (N / 4)); const shift = row % 2 ? N / 4 : 0; const mortar = y % (N / 4) < N * 0.04 || (x + shift) % (N / 2) < N * 0.04; return mortar ? [251, 249, 247] : [168, 75, 44]; },
  // Juniper Design Co: the diagonal cut — two inks meeting on one line
  "juniper-design": (x, y) => (x + y < N ? [91, 46, 145] : y - x < N * 0.1 && x + y >= N ? [251, 249, 247] : [26, 18, 38]),
  // Meridian Research: the meridian — one vertical line through a globe
  "meridian-research": (x, y) => { const d = dist(x, y); const line = Math.abs(x - mid) < N * 0.03 && d < N * 0.38; const ring = Math.abs(d - N * 0.38) < N * 0.03; return line || ring ? [251, 249, 247] : [13, 108, 102]; },
};
let logos = 0;
for (const handle of Object.keys(LOGOS)) {
  const row = await db().selectFrom("companies").select(["id", "logo_file_id"]).where("handle", "=", handle).executeTakeFirst();
  if (!row || row.logo_file_id) continue;
  must(await uploadImage({ kind: "logo", file: pngOf(N, LOGOS[handle]!) }, { actor: await actorFor(handle) }), `logo ${handle}`);
  logos++;
}

console.log(`seed:market ok — ${made} companies added, ${cleared} open jobs withdrawn to clear the floor, ${jobsMade} jobs posted (${projectsMade} projects wired), ${moved} steps moved along the road, ${logos} logos set. The market shows 2 projects (2 and 5 steps, one step finished, one in work, one delivered) and 5 jobs that stand alone.`);
await db().destroy();
