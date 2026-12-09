// seed:contacts — after seed:local and seed:demo, give Dev Co (dev-owner@example.test) contacts to try Contacts with (design/42): people on
// every channel, some linked to the demo companies, marks, a timeline, life news, articles, a waiting message and a running watch. Every row
// demo=true. Local or staging only; a re-run adds nothing (it stops if Dev Co already has demo contacts).
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
await import("../src/registry/jobs");
const { env } = await import("../src/core/env");
if (!["local", "staging"].includes(env().APP_ENV)) { console.error("seed:contacts runs only with APP_ENV=local or staging; never production"); process.exit(1); }
const { db } = await import("../src/core/db/client");
const { uuidv7 } = await import("../src/core/ids");
const { runWatch } = await import("../src/modules/crm/jobs");

const owner = await db().selectFrom("persons").select("id").where("email", "=", "dev-owner@example.test").executeTakeFirst();
const co = await db().selectFrom("companies").select("id").where("handle", "=", "devco").executeTakeFirst();
if (!owner || !co) { console.error("Run seed:local first (Dev Co is missing)."); process.exit(1); }
const had = await db().selectFrom("crm_contacts").select("id").where("company_id", "=", co.id).where("demo", "=", true).executeTakeFirst();
if (had) { console.log("seed:contacts: Dev Co already has demo contacts; nothing added."); process.exit(0); }
const byHandle = async (h: string) => (await db().selectFrom("companies").select("id").where("handle", "=", h).executeTakeFirst())?.id ?? null;
const ago = (days: number, hours = 0) => new Date(Date.now() - days * 86_400_000 - hours * 3_600_000);

type Seed = { name: string; headline?: string; org?: string; linked?: string; private?: boolean; marks?: ("priority" | "close" | "favourite")[]; handles: [string, string][]; topics?: string[];
  events?: { kind: string; channel: string; direction?: string; title?: string; body: string; url?: string; at: Date }[] };

const people: Seed[] = [
  { name: "Maya Okafor", headline: "Founder and CEO", org: "Northwind Protocol Labs", linked: "demo-northwind", marks: ["priority"], handles: [["email", "maya@northwind.example"], ["x", "mayabuilds"], ["linkedin", "maya-okafor"]],
    events: [{ kind: "message", channel: "email", direction: "in", body: "Good to meet you at the summit. Could your team take on the indexer rewrite in January? Happy to send the brief.", at: ago(0, 5) },
      { kind: "update", channel: "linkedin", title: "Northwind closes its seed round", body: "Maya announced a $4.2m seed led by two funds; hiring protocol engineers.", url: "https://www.linkedin.com/in/maya-okafor", at: ago(1) },
      { kind: "note", channel: "meeting", title: "Summit coffee", body: "Wants audit plus indexer work. Budget early Q1. Intro to their head of infra, Dev.", at: ago(6) }] },
  { name: "Jonas Lindqvist", headline: "Partner", org: "Ferro Capital", linked: "demo-ferro", marks: ["priority", "favourite"], handles: [["telegram", "jonasl"], ["substack", "jonaswrites"], ["email", "jonas@ferro.example"]], topics: ["robotics", "supply chain"],
    events: [{ kind: "article", channel: "substack", title: "Why robotics supply chains are the next infrastructure bet", body: "On component lead times, contract manufacturers, and where small teams can win.", url: "https://jonaswrites.substack.com/p/robotics", at: ago(2) },
      { kind: "message", channel: "telegram", direction: "out", body: "Thanks for the deck, will read it this week.", at: ago(9) }] },
  { name: "Priya Raman", headline: "Head of Design", org: "Tessellate Design", linked: "demo-tessellate", marks: ["favourite"], handles: [["x", "priyaraman"], ["instagram", "priya.draws"]],
    events: [{ kind: "article", channel: "x", title: "A thread on AI design tools for small studios", body: "Twelve tools we tried, three we kept, and what it did to our pricing.", url: "https://x.com/priyaraman", at: ago(3) }] },
  { name: "Sam Whitfield", headline: "Old friend from university", private: true, marks: ["close"], handles: [["whatsapp", "+44 7700 900461"]],
    events: [{ kind: "life", channel: "whatsapp", direction: "in", title: "Engaged", body: "Sam and Léa got engaged in Lisbon last weekend.", at: ago(1, 3) }] },
  { name: "Aiko Tanaka", headline: "Sister-in-law", private: true, marks: ["close"], handles: [["instagram", "aiko.t"]],
    events: [{ kind: "life", channel: "instagram", title: "New job", body: "Started as lead architect at a studio in Kyoto.", at: ago(4) }] },
  { name: "Hugo Marrow", headline: "Managing partner", org: "Marrow Legal", linked: "demo-marrow", handles: [["email", "hugo@marrow.example"], ["phone", "+44 20 7946 0122"]],
    events: [{ kind: "note", channel: "phone", title: "Call about the token terms", body: "Will review the SAFT draft. Prefers email for documents.", at: ago(48) }] },
  { name: "Lena Brandt", headline: "Growth lead", org: "Ione Growth", linked: "demo-ione", handles: [["linkedin", "lena-brandt"], ["email", "lena@ione.example"]] },
  { name: "Tomás Rivera", headline: "Security researcher", org: "Halide Audits", linked: "demo-halide", handles: [["x", "tomasrv"], ["telegram", "tomasrv"]],
    events: [{ kind: "message", channel: "x", direction: "in", body: "Saw your post about the bridge. We found something similar last month, want to compare notes?", at: ago(0, 20) }] },
  { name: "Grace Liu", headline: "Operator, ex-Stripe", handles: [["linkedin", "graceliu"], ["email", "grace@liu.example"]] },
  { name: "Daniel Mensah", headline: "CTO", org: "Kente Robotics", handles: [["email", "daniel@kente.example"], ["x", "dmensah"]] },
];

for (const p of people) {
  const id = uuidv7();
  const linked = p.linked ? await byHandle(p.linked) : null;
  const last = p.events?.length ? p.events.reduce((a, e) => (e.at > a ? e.at : a), p.events[0]!.at) : null;
  await db().insertInto("crm_contacts").values({ id, company_id: co.id, owner_person_id: owner.id, private: !!p.private, name: p.name, headline: p.headline ?? null, org: p.org ?? null, linked_company_id: linked, topics: p.topics ?? [], last_touch_at: last, demo: true }).execute();
  for (const [channel, raw] of p.handles) {
    const { normalise } = await import("../src/modules/crm/handles");
    const value = normalise(channel as never, raw);
    if (value) await db().insertInto("crm_handles").values({ contact_id: id, company_id: co.id, scope: p.private ? owner.id : "team", channel, value, source: "demo" }).onConflict((oc) => oc.doNothing()).execute();
  }
  for (const m of p.marks ?? []) await db().insertInto("crm_marks").values({ contact_id: id, person_id: owner.id, mark: m }).execute();
  for (const e of p.events ?? []) await db().insertInto("crm_events").values({ id: uuidv7(), contact_id: id, company_id: co.id, person_id: e.direction === "in" ? null : owner.id, kind: e.kind, channel: e.channel, direction: e.direction ?? "none", title: e.title ?? null, body: e.body, url: e.url ?? null, at: e.at, demo: true }).execute();
}
for (const t of ["robotics", "ai", "supply chain"]) await db().insertInto("crm_topics").values({ person_id: owner.id, topic: t }).onConflict((oc) => oc.doNothing()).execute();
const target = await byHandle("demo-halide");
if (target) {
  const w = uuidv7();
  await db().insertInto("crm_watches").values({ id: w, company_id: co.id, person_id: owner.id, target_company_id: target, label: "Halide Audits", ends_at: new Date(Date.now() + 12 * 86_400_000), started_at: ago(2), demo: true }).execute();
  await runWatch(w);
}
console.log(`seed:contacts ok — ${people.length} demo contacts on Dev Co`);
process.exit(0);
