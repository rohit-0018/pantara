// npm run seed:typical: settled history for three fields (Front End, Design, Research & Data), so the Market's cards have a typical price
// to set their own against ("£400 above typical"). Each job goes the whole way through the acts, posted, accepted, delivered and ticked by
// both sides, between real local companies (seed:local, seed:me), paid outside Pantara so nothing is held. Local only; runs once (settings_kv).
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
await import("../src/registry/jobs");
const { env } = await import("../src/core/env");
if (env().APP_ENV !== "local") { console.error("seed:typical runs only with APP_ENV=local; never a shared host"); process.exit(1); }
const { db } = await import("../src/core/db/client");
const { uuidv7 } = await import("../src/core/ids");
const J = await import("../src/modules/jobs/acts/post");
const JA = await import("../src/modules/jobs/acts/accept");
const JM = await import("../src/modules/jobs/acts/move");
type Actor = import("../src/core/session").Actor;
const { take } = await import("./seed-take");

const must = <T,>(r: { ok: boolean; says?: string; code?: string; shows?: unknown }, what: string): T => {
  if (!r.ok) throw new Error(`seed:typical ${what}: ${r.says} (${r.code})`);
  return r.shows as T;
};
async function actorFor(h: string): Promise<Actor> {
  const c = await db().selectFrom("companies").selectAll().where("handle", "=", h).executeTakeFirstOrThrow();
  const m = await db().selectFrom("memberships").innerJoin("persons", "persons.id", "memberships.person_id").selectAll("persons").where("memberships.company_id", "=", c.id).where("memberships.role", "=", "owner").where("memberships.removed_at", "is", null).orderBy("memberships.created_at").executeTakeFirstOrThrow();
  return {
    personId: m.id, email: m.email, personName: m.name, verified: true, operator: m.is_operator, sessionId: uuidv7(),
    companyId: c.id, companyHandle: c.handle, companyName: c.name, companyState: c.state, companyStateReason: c.state_reason, role: "owner",
    settings: { timezone: m.timezone, currency: m.currency, dateFormat: m.date_format }, termsAcceptedVersionId: null,
  };
}

const KEY = "typical:v1";
if (await db().selectFrom("settings_kv").select("key").where("scope", "=", "demo").where("key", "=", KEY).executeTakeFirst()) {
  console.log("seed:typical: already there"); process.exit(0);
}

// [field, title, price in pounds, poster, holder]: three each, spread so the open cards land above, below and around the middle
const SETTLED: [string, string, number, string, string][] = [
  ["FE", "Wallet connect modal, front end", 1600, "atlas-labs", "meridian-research"],
  ["FE", "Token page charts", 2000, "juniper-design", "devco"],
  ["FE", "Settings screens for the dashboard", 2200, "fieldstone", "devco"],
  ["DS", "Brand refresh for the studio site", 500, "atlas-labs", "juniper-design"],
  ["DS", "Pitch deck visuals", 600, "meridian-research", "juniper-design"],
  ["DS", "Onboarding illustrations", 800, "devco", "juniper-design"],
  ["RS", "Competitor pricing survey", 700, "atlas-labs", "meridian-research"],
  ["RS", "User interviews, eight sessions", 1100, "fieldstone", "meridian-research"],
  ["RS", "Quarterly market sizing", 1300, "devco", "meridian-research"],
];

const actors = new Map<string, Actor>();
const as = async (h: string) => actors.get(h) ?? (actors.set(h, await actorFor(h)), actors.get(h)!);
for (const [i, [fieldId, title, pounds, poster, holder]] of SETTLED.entries()) {
  const p = await as(poster), t = await as(holder);
  const { jobId } = must<{ jobId: string }>(await J.post({
    title, description: `${title}. Settled history for the typical price on this local build.`, fieldId, cardBg: (i % 20) + 1, price: String(pounds * 100), // each wears one of the twenty card pictures, so Settled lately shows them currency: "GBP", // the act takes minor units (pence), as every seed posts
    deadline: new Date(Date.now() + 21 * 86_400_000), criteria: [{ text: "Delivered as described" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public",
  }, { actor: p }), `post ${title}`);
  must(await take({ jobId }, { actor: t }), `accept ${title}`);
  must(await JM.deliver({ jobId, note: "Delivered; files are in the room." }, { actor: t }), `deliver ${title}`);
  must(await JM.confirm({ jobId }, { actor: t }), `holder ticks ${title}`);
  must(await JM.confirm({ jobId }, { actor: p }), `poster ticks ${title}`);
  console.log(`- ${fieldId} £${pounds}: ${title}, ${poster} → ${holder}`);
}
await db().insertInto("settings_kv").values({ scope: "demo", key: KEY, value: JSON.stringify({ at: new Date().toISOString() }) }).execute();
console.log("seed:typical: done");
process.exit(0);
