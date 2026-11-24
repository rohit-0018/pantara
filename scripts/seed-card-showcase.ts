// seed:cards — every card picture on the Market at once: for each of the twenty templates (jobs/ui/card-bg) that no open job wears,
// one believable job wearing it, and one wearing the default if none does. Posted through the real act by seed:market's companies
// (run that first), each job written for its picture (Sparks is steelwork, Code is a portal). Posting makes no notification and so
// no mail: the only listener on job.posted is the money hold, and these hold on accept. Safe to run twice: a title already posted
// is never posted again, and a template already on an open job is skipped.
// Then three jobs with no picture, one per design of the default (2026-11-17: Glow, Fade, Spot, the free plan's set): a card with no
// picture wears the design its code picks (defaultDesignOf), so the three are posted one after another and their codes cycle through.
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
await import("../src/registry/jobs");
const { env } = await import("../src/core/env");
// it withdraws or posts real jobs through the acts: never against a shared database (review of #36)
if (env().APP_ENV !== "local") { console.error("seed:cards runs only with APP_ENV=local; never a shared host"); process.exit(1); }
// APP_ENV defaults to local, so a .env.local pointed at a hosted database would pass that alone: the database must be on this machine too
if (!/^(localhost|127\.0\.0\.1|::1|db)$/.test(new URL(env().DATABASE_URL).hostname.replace(/^\[|\]$/g, ""))) { console.error("seed:cards runs only against a database on this machine"); process.exit(1); }
const { db } = await import("../src/core/db/client");
const { uuidv7 } = await import("../src/core/ids");
const { post } = await import("../src/modules/jobs/acts/post");
const { defaultDesignOf, DEFAULT_DESIGNS } = await import("../src/modules/jobs/ui/card-bg");
type Actor = import("../src/core/session").Actor;

type Spec = { field: string; title: string; description: string; price: number; days: number; criteria: string[]; by: string[] };
const R = "meridian-research", F = "fieldstone", J = "juniper-design", A = "atlas-labs";

// keyed by card_bg; 0 is the default (no picture). `by` is who would post it, in order: the next is tried if a plan's cap refuses.
const SHOWCASE: Record<number, Spec> = {
  0: { by: [R, F], field: "GN", title: "Bookkeeping clean-up before year end", description: "Two years of receipts in three places. Reconcile them against the bank, fix the categories and leave us with books our accountant can sign.", price: 110_000, days: 25, criteria: ["Every transaction reconciled to the bank", "A one-page summary of what changed"] },
  1: { by: [R, J], field: "RS", title: "Survey 400 founders on how they hire", description: "Write the questions with us, reach 400 founders of companies under fifty people, and tell us what they pay, where they look and what they regret.", price: 240_000, days: 35, criteria: ["400 completed responses", "A short report with the five findings that matter"] },
  2: { by: [F, J], field: "DS", title: "Fabric and finishes board for the new office", description: "Pick the fabrics, the floor and the wall finishes for a 40-desk office, sample them, and give us one board we can sign off.", price: 80_000, days: 18, criteria: ["Physical samples of every finish", "One board, priced, ready to order from"] },
  3: { by: [J, R], field: "GR", title: "Grow our newsletter from 2,000 to 10,000 readers", description: "We send a good letter every fortnight and nobody finds it. Find the channels that work, run them for two months and show us the numbers.", price: 300_000, days: 60, criteria: ["10,000 confirmed subscribers", "Cost per subscriber reported weekly"] },
  4: { by: [J, R], field: "FE", title: "Animated charts for our case-study pages", description: "Six case studies, each with two or three numbers that should move as you scroll. Build them so we can change the figures without a developer.", price: 180_000, days: 24, criteria: ["Charts on all six pages", "Figures editable from one file"] },
  5: { by: [R, J], field: "GN", title: "Plan a three-day team off-site in Morocco", description: "Twenty people, three days, somewhere warm with good internet. Venue, travel, two dinners and one day of something we will remember.", price: 150_000, days: 40, criteria: ["Venue and travel booked for twenty", "A day-by-day plan everyone has before we fly"] },
  6: { by: [R, J], field: "RS", title: "Map where our customers are, by region", description: "We have 3,000 customers and no idea where they cluster. Map them by region, spot the gaps, and tell us where to open next.", price: 120_000, days: 21, criteria: ["An interactive map we can share", "Three regions ranked, with the reasoning"] },
  7: { by: [J, F], field: "DS", title: "Launch visuals for our product announcement", description: "One hero image, a short loop for social and a set of stills for the press. The product ships in four weeks and the visuals have to be ready first.", price: 140_000, days: 20, criteria: ["Hero image, one loop and eight stills", "Every size the press kit asks for"] },
  8: { by: [A, R, J], field: "TK", title: "Model the emission schedule for our token", description: "Four years of emissions across staking, grants and the treasury. Model the supply under three scenarios and say which one holds up.", price: 260_000, days: 30, criteria: ["A model we can run ourselves", "A two-page note recommending one schedule"] },
  9: { by: [F, R], field: "SC", title: "Penetration test of our client portal", description: "Clients log in to see drawings and invoices. Test it like someone who wants in, and tell us what you found in plain words.", price: 220_000, days: 21, criteria: ["Every finding rated and reproducible", "A retest after we fix them"] },
  10: { by: [A, J], field: "PR", title: "Rewrite the settlement engine in Rust", description: "The engine that settles our payments is a Python service that buckles at month end. Rewrite it in Rust behind the same interface.", price: 900_000, days: 75, criteria: ["Same interface, all current tests passing", "Month-end load handled in under a minute"] },
  11: { by: [F, R], field: "IN", title: "Move our backups to a second region", description: "Every drawing and contract we have lives in one data centre. Copy it to a second region, nightly, and prove we can restore it.", price: 90_000, days: 14, criteria: ["Nightly copies in a second region", "A restore tested and timed"] },
  12: { by: [F, J], field: "GR", title: "An evening for 80 clients, invitations to follow-up", description: "A summer evening at our new office for 80 clients and partners. Invitations, the evening itself, and the follow-up that turns it into work.", price: 160_000, days: 45, criteria: ["80 invitations sent and tracked", "A follow-up list with next steps per guest"] },
  13: { by: [J, F], field: "CT", title: "Measured survey of our new Manchester studio", description: "Two floors in a converted mill. Measure everything, draw it, and flag what the structure will and will not let us change.", price: 70_000, days: 12, criteria: ["Floor plans and sections for both floors", "A note on the structural limits"] },
  14: { by: [F, J], field: "CT", title: "Steel frame for a mezzanine floor", description: "A 60 square metre mezzanine in a warehouse unit: design, fabricate and fit the steel, with the paperwork building control will ask for.", price: 1_400_000, days: 50, criteria: ["Frame fitted and signed off by building control", "Fabrication drawings handed over"] },
  15: { by: [F, R], field: "FE", title: "Client portal for project updates", description: "Clients should log in and see where their project is: photos, the schedule and what is waiting on them. Build it on the system we already use.", price: 420_000, days: 45, criteria: ["Clients see photos, schedule and open actions", "Works on a phone"] },
  16: { by: [J, R], field: "RS", title: "Quarterly market outlook for design studios", description: "What clients are buying, what they pay, and what is coming next quarter, for studios under twenty people. Short, sourced and opinionated.", price: 95_000, days: 28, criteria: ["Under ten pages", "Every figure sourced"] },
  17: { by: [J, F], field: "LE", title: "Contracts for working with US clients", description: "We are signing our first clients in New York. A services agreement and a statement of work we can reuse, under the right law.", price: 180_000, days: 20, criteria: ["A services agreement and a reusable statement of work", "A one-page note on what to watch for"] },
  18: { by: [F, R], field: "IN", title: "Monitoring and alerts for our booking system", description: "We find out the booking system is down when a client calls. Set up monitoring, alerts that reach the right person, and a page that shows status.", price: 110_000, days: 16, criteria: ["Alerts reach the person on call within a minute", "A public status page"] },
  19: { by: [R, J], field: "DS", title: "Rebrand our research reports", description: "Our reports are read and then forgotten. A new look for the cover, the charts and the type, applied to the next three reports.", price: 130_000, days: 30, criteria: ["A template for reports and charts", "The next three reports in the new look"] },
  20: { by: [F, J], field: "CT", title: "Workshop fit-out: benches, storage and power", description: "Turn an empty unit into a joinery workshop: benches, wall storage, extraction and three-phase power where the machines will stand.", price: 680_000, days: 40, criteria: ["Benches, storage and extraction installed", "Power tested and certified"] },
};

async function actorFor(handle: string): Promise<Actor | null> {
  const c = await db().selectFrom("companies").selectAll().where("handle", "=", handle).executeTakeFirst();
  if (!c) return null;
  const m = await db().selectFrom("memberships").innerJoin("persons", "persons.id", "memberships.person_id").selectAll("persons").where("memberships.company_id", "=", c.id).where("memberships.role", "=", "owner").executeTakeFirst();
  if (!m) return null;
  return {
    personId: m.id, email: m.email, personName: m.name, verified: true, operator: false, sessionId: uuidv7(),
    companyId: c.id, companyHandle: c.handle, companyName: c.name, companyState: c.state, companyStateReason: c.state_reason, role: "owner",
    settings: { timezone: m.timezone, currency: m.currency, dateFormat: m.date_format }, termsAcceptedVersionId: null,
  };
}

const open = await db().selectFrom("jobs").select("card_bg").where("state", "=", "open").execute();
const worn = new Set(open.map((j) => j.card_bg ?? 0));
const missing = Object.keys(SHOWCASE).map(Number).filter((n) => !worn.has(n));
const day = (n: number) => new Date(Date.now() + n * 86_400_000);

let made = 0;
/** posts one spec as the first of its posters whose plan lets it, unless that title is already live; the code it got, or null if skipped */
async function postSpec(s: Spec, cardBg: number | null, label: string): Promise<string | null> {
  const already = await db().selectFrom("jobs").select("code").where("title", "=", s.title).where("state", "not in", ["withdrawn", "expired"]).executeTakeFirst();
  if (already) { console.log(`  skip ${label}: "${s.title}" exists as ${already.code}`); return null; }
  for (const handle of s.by) {
    const actor = await actorFor(handle);
    if (!actor) continue;
    const r = await post({ title: s.title, description: s.description, fieldId: s.field, price: s.price, currency: "GBP", deadline: day(s.days), criteria: s.criteria.map((text) => ({ text })), paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", cardBg }, { actor });
    if (r.ok) { const { code } = r.shows as { code: string }; console.log(`  ${label.padStart(7)}  ${code}  by ${handle}  ${s.title}`); made++; return code; }
    console.log(`  ${handle} refused "${s.title}": ${r.says}`);
  }
  throw new Error(`seed:cards could not post "${s.title}": no poster in ${s.by.join(", ")} could (run seed:market first?)`);
}

for (const n of missing) await postSpec(SHOWCASE[n]!, n || null, String(n || "default"));

// the default's three designs: three jobs with no picture, back to back
const TRIO: Spec[] = [
  { by: [F, R], field: "CT", title: "Move 30 desks to our new floor over a weekend", description: "Pack, move and set up thirty desks, screens and the meeting room one floor up, between Friday evening and Monday morning.", price: 240_000, days: 18, criteria: ["Every desk working by Monday 8am", "Nothing lost or broken, listed and checked"] },
  { by: [R, J], field: "RS", title: "Interview 12 customers who stopped buying", description: "Find out why twelve customers who used to order every month have gone quiet. Book the calls, ask well, and tell us what we would rather not hear.", price: 120_000, days: 21, criteria: ["Twelve interviews, recorded with consent", "A short report with the three reasons that recur"] },
  { by: [J, F], field: "DS", title: "A slide template for our sales deck", description: "Twenty slides that look like us: title, problem, product, numbers, team and the close. Built so the sales team can edit them without breaking them.", price: 85_000, days: 14, criteria: ["Twenty layouts in Keynote and Google Slides", "A one-page guide to using them"] },
];
for (const s of TRIO) await postSpec(s, null, "default");
const defaults = await db().selectFrom("jobs").select(["code", "title"]).where("state", "=", "open").where("card_bg", "is", null).orderBy("code").execute();
console.log(`  open jobs on the default: ${defaults.map((d) => `${d.code} ${DEFAULT_DESIGNS[defaultDesignOf(d.code)]!.name}`).join(", ")}`);
console.log(`seed:cards ok: ${made} posted, ${Object.keys(SHOWCASE).length - missing.length} of 21 already on an open job`);
process.exit(0);
