import { describe, it, expect, beforeAll } from "vitest";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { knownThrough, knownHelpers, firstLooksOf, newLinksFor } from "@/core/synergy";
import { seedTaxonomy } from "../../../../db/seed/system/taxonomy";
import { seedSynergy } from "../../../../db/seed/system/synergy";
import { refreshLinks, learnSupply, markResults } from "../jobs";
import { factsOf } from "../facts";
import "../events";
import "../mail";
import "@/modules/projects/jobs";
import { enqueue, runOnce } from "@/core/jobs";
import { render } from "@/core/ports/mailer";
import { askersOf } from "@/modules/jobs/shortlist-queries";
import { knownFor, linksTo } from "@/modules/jobs/route-queries";
import { briefLines } from "@/modules/projects/brief-queries";
import { linksList, linksWith, capitalMatches, lifeMatches, connectionWith, privateLinks, helpersForProject, addTarget } from "../queries";
import { addSomeone, removeAdded } from "../acts/add";
import { markLink, reveal, introduce } from "../acts/links";
import { setFactor, setSupply, setNeed } from "../acts/ops";
import { actorFor, makeCompany, makePerson, shows, makeRoom, passInvestorCheck, outbox } from "../../../../tests/setup/helpers";

beforeAll(async () => { await seedTaxonomy(db()); await seedSynergy(db()); });

type Co = Awaited<ReturnType<typeof company>>;
async function company(name: string, o: { industry?: string; works?: string[]; wanted?: string[]; city?: string; plan?: "standard" | "operator" | "house" } = {}) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name, ...(o.plan ? { plan: o.plan } : {}) });
  await db().updateTable("persons").set({ name: `${name} Owner` }).where("id", "=", p.id).execute();
  if (o.industry) await db().insertInto("company_industries").values({ company_id: co.id, industry_id: o.industry, main: true }).execute();
  for (const f of o.works ?? []) await db().insertInto("company_fields").values({ company_id: co.id, field_id: f, kind: "worked" }).execute();
  for (const f of o.wanted ?? []) await db().insertInto("company_fields").values({ company_id: co.id, field_id: f, kind: "wanted" }).execute();
  if (o.city) await db().updateTable("companies").set({ location: o.city }).where("id", "=", co.id).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
let seq = 0;
async function openJob(c: Co, fieldId: string, title: string, o: { price?: bigint; state?: string; holder?: string; society?: string } = {}) {
  const id = uuidv7();
  await db().insertInto("jobs").values({ id, code: `J-SY${String(++seq).padStart(5, "0")}`, company_id: c.co.id, field_id: fieldId, title, price: o.price ?? 50000n, currency: "GBP", state: o.state ?? "open", visibility: o.society ? "society" : "public", holder_company_id: o.holder ?? null, society_id: o.society ?? null, ...(o.state === "confirmed" ? { confirmed_at: new Date() } : {}) }).execute();
  return id;
}
const links = (a: string, b?: string) => db().selectFrom("synergy_links").selectAll().where((eb) => (b ? eb.or([eb.and([eb("from_company_id", "=", a), eb("to_company_id", "=", b)]), eb.and([eb("from_company_id", "=", b), eb("to_company_id", "=", a)])]) : eb.or([eb("from_company_id", "=", a), eb("to_company_id", "=", a), eb("for_company_id", "=", a)]))).execute();
const says = (r: { reasons: unknown }) => (r.reasons as { says: string }[]).map((x) => x.says).join(" | ");

describe("Synergy: the links it finds", () => {
  it("supply runs from the seller to the buyer, by the supply map, with its reasons in plain words", async () => {
    // @spec Checklist 90, 91.1, 92 · supply
    const w = await company("Oak Wholesale", { industry: "wholesale.food-drink" });
    const c = await company("Bean Café", { industry: "hospitality.cafes" });
    await refreshLinks([w.co.id, c.co.id]);
    const l = (await links(w.co.id, c.co.id)).find((x) => x.kind === "supply")!;
    expect(l).toBeTruthy();
    expect([l.from_company_id, l.to_company_id]).toEqual([w.co.id, c.co.id]); // the wholesaler helps the café
    expect(says(l)).toContain("a wholesaler sells to a café");
    expect((l.reasons as unknown[]).length).toBeLessThanOrEqual(3);
    expect(l.strength).toBeGreaterThan(0);
    const mine = await linksWith(c.actor, w.co.id);
    expect(mine.find((x) => x.kind === "supply")?.way).toBe("they_help");
    expect((await linksWith(w.actor, c.co.id)).find((x) => x.kind === "supply")?.way).toBe("you_help");
  });

  it("skills: one works in a field the other has a job open in", async () => {
    // @spec Checklist 91.2 · skills
    const d = await company("Pixel Brand", { works: ["DS"] });
    const c = await company("Corner Café", { industry: "hospitality.cafes" });
    await openJob(c, "DS", "A logo for the café");
    await refreshLinks([d.co.id]);
    const l = (await links(d.co.id, c.co.id)).find((x) => x.kind === "skills")!;
    expect(l.from_company_id).toBe(d.co.id);
    expect(l.field_id).toBe("DS");
    expect(says(l)).toContain("Has a job open in");
    expect(says(l)).toContain("A logo for the café");
  });

  it("same customers, different products: a gym and a physio, both ways", async () => {
    // @spec Checklist 91.3 · complement
    const g = await company("Iron Gym", { industry: "beauty.gyms" });
    const ph = await company("Bend Physio", { industry: "health.therapy" });
    await refreshLinks([g.co.id]);
    const l = (await links(g.co.id, ph.co.id)).find((x) => x.kind === "complement")!;
    expect(l.mutual).toBe(true);
    expect(says(l)).toContain("send each other customers");
    expect((await linksWith(g.actor, ph.co.id)).find((x) => x.kind === "complement")?.way).toBe("both");
  });

  it("money: only an accepted investor sees a raise matched to what it backs, and only in the Capital tab", async () => {
    // @spec Checklist 91.4, 93.6 · money, capital only for investors
    const inv = await company("North Capital");
    const r = await company("Codeworks", { industry: "technology.software" });
    await db().insertInto("onboarding_preferences").values({ person_id: inv.p.id, intents: ["fund"], fund_industries: ["technology"], fund_stages: ["Seed"], cheque_band: "50k-250k" }).execute();
    await openJob(r, "CP", "Seed round for Codeworks", { price: 30_000_000n });
    await refreshLinks([inv.co.id, r.co.id]);
    expect((await links(inv.co.id, r.co.id)).some((x) => x.kind === "money")).toBe(false); // not an accepted investor yet: no money link at all
    await passInvestorCheck(inv.co.id, "investor");
    await refreshLinks([inv.co.id]);
    const m = await capitalMatches(inv.actor);
    expect(m.map((x) => x.other.name)).toEqual(["Codeworks"]);
    expect(m[0]!.reasons.map((x) => x.says).join(" ")).toContain("Seed");
    expect(await capitalMatches(r.actor)).toEqual([]); // the raiser never sees it
    expect((await linksWith(r.actor, inv.co.id)).some((x) => x.kind === "money")).toBe(false);
    expect((await linksList(inv.actor)).links.some((x) => x.kind === "money")).toBe(false); // not in the Links list either
    await db().updateTable("companies").set({ investor_plan: null }).where("id", "=", inv.co.id).execute();
    expect(await capitalMatches(inv.actor)).toEqual([]); // a lapsed investor sees no matches, even before the next run
  });

  it("people: co-founder fit from the lines a person lets members read; a line set to Only me is never used", async () => {
    // @spec Checklist 91.5, 93.7, 95.2 · people
    const a = await company("Ana Solo"); const b = await company("Ben Solo");
    await db().insertInto("social_cards").values([
      { person_id: a.p.id, looking_for: ["cofounder"], posted_at: new Date(), shown: JSON.stringify({}) },
      { person_id: b.p.id, cofounding: true, posted_at: new Date(), shown: JSON.stringify({}) },
    ]).execute();
    await refreshLinks([a.co.id]);
    const l = (await links(a.co.id, b.co.id)).find((x) => x.kind === "people")!;
    expect(l.role).toBe("cofounder");
    expect([l.from_person_id, l.to_person_id]).toEqual([b.p.id, a.p.id]); // Ben would help Ana
    expect((await lifeMatches(a.actor)).map((x) => x.role)).toEqual(["cofounder"]);
    await db().updateTable("social_cards").set({ shown: JSON.stringify({ looking: "me" }) }).where("person_id", "=", a.p.id).execute();
    await refreshLinks([a.co.id]);
    expect((await links(a.co.id, b.co.id)).some((x) => x.kind === "people")).toBe(false);
  });

  it("shared ground: the same society and city make a link of their own", async () => {
    // @spec Checklist 91.7 · shared
    const a = await company("Leeds One", { city: "Leeds" }); const b = await company("Leeds Two", { city: "Leeds" });
    const room = await makeRoom(a.co.id);
    await db().insertInto("society_members").values([{ society_id: room, company_id: a.co.id, role: "owner" }, { society_id: room, company_id: b.co.id }]).execute();
    await refreshLinks([a.co.id]);
    const l = (await links(a.co.id, b.co.id)).find((x) => x.kind === "shared")!;
    expect(says(l)).toContain("Both in Room");
    expect(says(l)).toContain("Both in Leeds");
  });

  it("introductions: two companies you know who should meet; never through someone who hid their connections", async () => {
    // @spec Checklist 91.6, 95.2 · intro, hidden connections
    const m = await company("Middle Co", { works: ["BK"] });
    const x = await company("Farm Fresh Wholesale", { industry: "wholesale.food-drink" });
    const y = await company("Daily Grind Café", { industry: "hospitality.cafes" });
    await openJob(x, "BK", "Done", { state: "confirmed", holder: m.co.id });
    await openJob(y, "BK", "Done", { state: "confirmed", holder: m.co.id });
    await refreshLinks([m.co.id]);
    const intro = (await db().selectFrom("synergy_links").selectAll().where("for_company_id", "=", m.co.id).where("kind", "=", "intro").execute()).find((l) => l.via_company_id === null)!;
    expect(intro).toBeTruthy();
    expect(says(intro)).toContain("You know both");
    // someone you know who can reach what you need: M needs photos; X worked with a photographer
    const ph = await company("Snap Studio", { works: ["PH"] });
    await openJob(x, "PH", "Product photos", { state: "confirmed", holder: ph.co.id });
    await openJob(m, "PH", "Photos for our site");
    await refreshLinks([m.co.id]);
    const via = async () => (await linksList(m.actor, { kind: "intro" })).links.filter((l) => l.way === "via");
    expect((await via()).map((l) => [l.other.name, l.third?.name])).toContainEqual(["Snap Studio", "Farm Fresh Wholesale"]);
    await db().updateTable("companies").set({ hide_connections: true }).where("id", "=", x.co.id).execute();
    expect(await via()).toEqual([]); // hidden at once, in the read
    await refreshLinks([m.co.id]);
    expect((await db().selectFrom("synergy_links").select("id").where("for_company_id", "=", m.co.id).where("via_company_id", "=", x.co.id).execute())).toEqual([]); // and never found again
    // one tap makes the introduction: both are told, and it counts for the link
    shows(await introduce({ linkId: intro.id, note: "You should talk" }, { actor: m.actor }));
    const told = await db().selectFrom("notifications").select(["company_id", "kind"]).where("kind", "=", "synergy.introduced").execute();
    expect(new Set(told.map((t) => t.company_id))).toEqual(new Set([x.co.id, y.co.id]));
    expect((await db().selectFrom("synergy_links").select("led_to").where("id", "=", intro.id).executeTakeFirstOrThrow()).led_to).toContain("intro");
    expect((await introduce({ linkId: intro.id }, { actor: x.actor })).ok).toBe(false); // not theirs to make
  });

  it("a link from a private project is its owner's alone until revealed", async () => {
    // @spec Checklist 95.2 · private-project reveal
    const ph = await company("Lens People", { works: ["PH"] });
    const c = await company("Quiet Café"); // no industry: its only need is the private plan row
    const pid = uuidv7();
    await db().insertInto("projects").values({ id: pid, code: `P-SY${++seq}`, company_id: c.co.id, title: "New menu" }).execute();
    await db().insertInto("studio_plans").values({ id: uuidv7(), company_id: c.co.id, person_id: c.p.id, project_id: pid, objective: "Menu", rows: JSON.stringify([{ seq: 1, title: "Menu photos", fieldId: "PH", criteria: [] }]) }).execute();
    await refreshLinks([c.co.id]);
    const l = (await links(ph.co.id, c.co.id)).find((x) => x.kind === "skills")!;
    expect(l.private_to_company_id).toBe(c.co.id);
    expect((await linksList(ph.actor)).links.some((x) => x.id === l.id)).toBe(false); // the photographer sees nothing yet
    expect((await privateLinks(c.actor)).map((x) => x.id)).toContain(l.id);
    expect((await reveal({ linkId: l.id }, { actor: ph.actor })).ok).toBe(false); // only the owner reveals
    expect((await reveal({ linkId: l.id }, { actor: c.actor })).ok).toBe(true);
    expect((await linksList(ph.actor)).links.some((x) => x.id === l.id)).toBe(true);
    await refreshLinks([c.co.id]);
    expect((await linksList(ph.actor)).links.some((x) => x.id === l.id)).toBe(true); // still revealed after the next run
  });
});

describe("Synergy: the rules", () => {
  it("not for sale: no plan or payment changes a link's strength or place", async () => {
    // @spec Checklist 95.4 · not for sale
    const c = await company("Fair Café", { industry: "hospitality.cafes" });
    await openJob(c, "SM", "Run our social media");
    const free = await company("Free Social", { works: ["SM"] });
    const paid = await company("Paid Social", { works: ["SM"], plan: "house" });
    await passInvestorCheck(paid.co.id, "investor_pro");
    await refreshLinks([c.co.id]);
    const s = async (co: string) => (await links(co, c.co.id)).find((x) => x.kind === "skills")!.strength;
    expect(await s(paid.co.id)).toBe(await s(free.co.id));
  });

  it("learns from results: useful marks lift a kind, not useful hides the link from that company, a paid job counts", async () => {
    // @spec Checklist 95.5 · learning from feedback
    const d = await company("Learn Design", { works: ["WD"] });
    const c = await company("Learn Shop", { wanted: ["WD"] });
    await refreshLinks([d.co.id]);
    const before = (await links(d.co.id, c.co.id)).find((x) => x.kind === "skills")!;
    shows(await markLink({ linkId: before.id, verdict: "useful" }, { actor: c.actor }));
    await refreshLinks([d.co.id]);
    const after = (await links(d.co.id, c.co.id)).find((x) => x.kind === "skills")!;
    expect(after.id).toBe(before.id);
    expect(after.strength).toBeGreaterThan(before.strength);
    expect(says(after)).toContain("Marked useful");
    // a paid job between them after the link was found: it led to something
    await openJob(c, "WD", "Shop screens", { state: "confirmed", holder: d.co.id });
    await markResults(db());
    expect((await db().selectFrom("synergy_links").select("led_to").where("id", "=", before.id).executeTakeFirstOrThrow()).led_to).toContain("paid_job");
    shows(await markLink({ linkId: before.id, verdict: "not_useful" }, { actor: d.actor }));
    expect((await linksList(d.actor)).links.some((x) => x.id === before.id)).toBe(false);
    expect((await linksList(c.actor)).links.some((x) => x.id === before.id)).toBe(true); // the other side still sees it
    expect((await markLink({ linkId: uuidv7(), verdict: "useful" }, { actor: d.actor })).ok).toBe(false);
  });

  it("quiet: only a strong link sends an alert; the rest wait in the Links list", async () => {
    // @spec Checklist 95.6 · quiet notifications
    const before = await db().selectFrom("notifications").select("id").where("category", "=", "links").execute();
    await db().updateTable("synergy_factors").set({ weight: "100" }).where("key", "=", "strong_at").execute();
    const a = await company("Quiet Seller", { industry: "wholesale.consumer" }); const b = await company("Quiet Shop", { industry: "shops.fashion" });
    await refreshLinks([a.co.id]);
    expect((await links(a.co.id, b.co.id)).length).toBeGreaterThan(0);
    expect((await db().selectFrom("notifications").select("id").where("category", "=", "links").execute()).length).toBe(before.length);
    await db().updateTable("synergy_factors").set({ weight: "1" }).where("key", "=", "strong_at").execute();
    const c = await company("Loud Seller", { industry: "wholesale.consumer" });
    await refreshLinks([c.co.id]);
    const told = await db().selectFrom("notifications").select(["company_id", "kind", "title"]).where("category", "=", "links").where("company_id", "in", [c.co.id, b.co.id]).execute();
    expect(told.some((t) => t.company_id === c.co.id && t.kind === "synergy.link")).toBe(true);
    const n = told.length;
    await refreshLinks([c.co.id]);
    expect((await db().selectFrom("notifications").select("id").where("category", "=", "links").where("company_id", "in", [c.co.id, b.co.id]).execute()).length).toBe(n); // told once
    await db().updateTable("synergy_factors").set({ weight: "60" }).where("key", "=", "strong_at").execute();
  });

  it("stored as data: an operator changes a factor and the supply map; nobody else can", async () => {
    // @spec Checklist 95.8 · stored as data
    const op = await makePerson({ operator: true }); const opActor = await actorFor(op.id);
    const plain = await company("Not Operator");
    expect((await setFactor({ key: "supply", weight: 50 }, { actor: plain.actor })).ok).toBe(false);
    shows(await setFactor({ key: "supply", weight: 50 }, { actor: opActor }));
    expect(Number((await db().selectFrom("synergy_factors").select("weight").where("key", "=", "supply").executeTakeFirstOrThrow()).weight)).toBe(50);
    expect((await setFactor({ key: "gender", weight: 5 }, { actor: opActor })).ok).toBe(false); // no such factor can be made
    shows(await setSupply({ seller: "media.photography", buyer: "beauty.salons", weight: 2, why: "photos for salons" }, { actor: opActor }));
    expect((await setSupply({ seller: "nowhere", buyer: "beauty.salons", weight: 2, why: "" }, { actor: opActor })).ok).toBe(false);
    await setFactor({ key: "supply", weight: 32 }, { actor: opActor });
  });

  it("receipts move the supply map: who actually pays whom", async () => {
    // @spec Checklist 90 · learning the supply map
    const s = await company("Vet Supplier", { industry: "manufacturing.chemicals" }); const b = await company("Town Vets", { industry: "health.vets" });
    await openJob(b, "SO", "Supplies", { state: "confirmed", holder: s.co.id });
    await learnSupply(db());
    const row = await db().selectFrom("supply_map").selectAll().where("seller", "=", "manufacturing.chemicals").where("buyer", "=", "health.vets").executeTakeFirstOrThrow();
    expect(row.source).toBe("receipts");
    expect(row.receipts).toBe(1);
    const w = Number(row.weight);
    await learnSupply(db());
    expect(Number((await db().selectFrom("supply_map").select("weight").where("seller", "=", "manufacturing.chemicals").where("buyer", "=", "health.vets").executeTakeFirstOrThrow()).weight)).toBe(w); // nothing new: nothing moves
  });

  it("learning starts from the hand weight once per new receipt, and leaves an operator's value alone (QA 18 Dec E-SY3)", async () => {
    // @spec Checklist 90 · learning the supply map
    const learn = Number((await db().selectFrom("synergy_factors").select("weight").where("key", "=", "receipts_learn").executeTakeFirstOrThrow()).weight) / 100;
    const step = (from: number, n: number) => Math.round((from + learn * (Math.min(3, 1 + Math.log2(1 + n)) - from)) * 100) / 100;
    const need = () => db().selectFrom("industry_field_needs").select(["weight", "receipts"]).where("industry", "=", "farming.fishing").where("field_id", "=", "LG").executeTakeFirstOrThrow();
    const line = () => db().selectFrom("supply_map").select(["weight", "receipts"]).where("seller", "=", "home.removals").where("buyer", "=", "farming.fishing").executeTakeFirstOrThrow();
    await db().insertInto("industry_field_needs").values({ industry: "farming.fishing", field_id: "LG", weight: "1", hand_weight: "1", source: "hand" }).execute();
    await db().insertInto("supply_map").values({ seller: "home.removals", buyer: "farming.fishing", weight: "1", hand_weight: "1", source: "hand" }).execute();
    const s = await company("Boat Movers", { industry: "home.removals" }); const b = await company("Harbour Fish", { industry: "farming.fishing" });
    await openJob(b, "LG", "Move the nets", { state: "confirmed", holder: s.co.id });
    await learnSupply(db());
    expect([Number((await need()).weight), (await need()).receipts]).toEqual([step(1, 1), 1]);
    await db().updateTable("supply_map").set({ weight: "7" }).where("seller", "=", "home.removals").where("buyer", "=", "farming.fishing").execute();
    await learnSupply(db()); await learnSupply(db());
    expect(Number((await need()).weight)).toBe(step(1, 1)); // no new receipt: nothing moves, however often it runs
    await openJob(b, "LG", "Move the boats", { state: "confirmed", holder: s.co.id });
    await learnSupply(db());
    expect(Number((await need()).weight)).toBe(step(1, 2)); // from the hand weight, not the last value
    expect(Number((await line()).weight)).toBe(step(1, 2));
    const op = await makePerson({ operator: true }); const opActor = await actorFor(op.id);
    shows(await setNeed({ industry: "farming.fishing", fieldId: "LG", weight: 2.5 }, { actor: opActor }));
    await openJob(b, "LG", "Move the crates", { state: "confirmed", holder: s.co.id });
    await learnSupply(db());
    expect(Number((await need()).weight)).toBe(2.5);
  });
});

describe("Synergy: where it shows", () => {
  it("adding someone on Pantara shows what you could do together, both ways, at once; the met-at note is yours alone", async () => {
    // @spec Checklist 93.1, 94 · the add-someone panel
    const me = await company("Adder Roastery", { industry: "manufacturing.food-drink" });
    const them = await company("Added Café", { industry: "hospitality.cafes" });
    const out = shows(await addSomeone({ handle: `@${them.co.handle}`, metAt: "Coffee fair 2023" }, { actor: me.actor })) as { addedId: string; companyId?: string };
    expect(out.companyId).toBe(them.co.id);
    const panel = await linksWith(me.actor, them.co.id);
    expect(panel.length).toBeGreaterThan(0); // no background run needed
    expect((await linksWith(them.actor, me.co.id)).length).toBe(panel.length); // both directions are there for them too
    expect(panel.some((l) => l.known)).toBe(true);
    const mine = await connectionWith(me.actor, them.co.id);
    expect(mine?.added?.metAt).toBe("Coffee fair 2023");
    const theirs = await connectionWith(them.actor, me.co.id);
    expect(theirs?.theyAdded).toBe(true);
    expect(theirs?.added).toBeNull(); // the note is never shown to them
    const facts = await factsOf(db()); // who knows whom is the adder's side only (QA 18 Dec N9)
    expect(facts.get(me.co.id)?.known.has(them.co.id)).toBe(true);
    expect(facts.get(them.co.id)?.known.has(me.co.id)).toBe(false);
    expect((await knownThrough(db(), me.co.id, [them.co.id])).get(them.co.id)).toMatchObject({ added: true, metAt: "Coffee fair 2023" }); // the shortlist and routing read it
    expect((await addSomeone({ handle: me.co.handle }, { actor: me.actor })).ok).toBe(false); // not yourself
    expect((await addSomeone({ handle: "no-such-handle-x" }, { actor: me.actor })).ok).toBe(false);
    expect((await addTarget(them.co.handle, them.p.id))?.person?.id).toBe(them.p.id); // the QR code names them
  });

  it("adding someone not on Pantara sends an invite; when they join they are linked to whoever added them", async () => {
    // @spec Checklist 93.1 · invite by email
    const me = await company("Inviter Co");
    shows(await addSomeone({ name: "Sam Field", email: "sam.field@example.test", metAt: "A meetup" }, { actor: me.actor }));
    expect((await outbox("sam.field@example.test")).map((m) => m.template)).toEqual(["synergy-invite"]);
    const invite = (await outbox("sam.field@example.test"))[0]!; // the met-at note is the adder's alone (QA 18 Dec E-SY2)
    expect(invite.data).not.toHaveProperty("metAt");
    expect(render({ to: invite.to_email, template: invite.template, data: { ...(invite.data as Record<string, unknown>), metAt: "A meetup" } }).text).not.toContain("A meetup");
    expect((await addSomeone({ name: "Sam Field", email: "sam.field@example.test" }, { actor: me.actor })).ok).toBe(false);
    expect((await addSomeone({ name: "No Way" }, { actor: me.actor })).ok).toBe(false); // an email or a link is needed
    const sam = await makePerson({ email: "sam.field@example.test" });
    const { createCompany } = await import("@/modules/companies/acts/create");
    shows(await createCompany({ name: "Sam's Studio", handle: `sam-${seq++}-studio`, kind: "company" }, { actor: await actorFor(sam.id) }));
    const row = await db().selectFrom("synergy_added").select(["added_company_id", "claimed_at"]).where("owner_company_id", "=", me.co.id).executeTakeFirstOrThrow();
    expect(row.added_company_id).toBeTruthy();
    expect(row.claimed_at).toBeTruthy();
    const id = (await db().selectFrom("synergy_added").select("id").where("owner_company_id", "=", me.co.id).executeTakeFirstOrThrow()).id;
    shows(await removeAdded({ id }, { actor: me.actor }));
  });

  it("an email never says which company is behind it: a member is invited like anyone, and linked once they add the adder back", async () => {
    // @spec Checklist 93.1 · invite by email (QA 18 Dec H4)
    const me = await company("Asker Co"), them = await company("Hidden Labs");
    const email = (await db().selectFrom("persons").select("email").where("id", "=", them.p.id).executeTakeFirstOrThrow()).email.toLowerCase();
    const r = await addSomeone({ name: "Amara", email }, { actor: me.actor });
    expect(r.ok && r.says).toBe("Added Amara and sent them an invite. When they join, what you could do together shows here.");
    const row = await db().selectFrom("synergy_added").select(["added_company_id"]).where("owner_company_id", "=", me.co.id).executeTakeFirstOrThrow();
    expect(row.added_company_id).toBeNull();
    const mail = (await outbox(email)).at(-1)!;
    expect(mail.template).toBe("synergy-invite");
    expect((mail.data as { addBack?: string }).addBack).toBe(me.co.handle);
    shows(await addSomeone({ handle: me.co.handle! }, { actor: them.actor }));
    const claimed = await db().selectFrom("synergy_added").select(["added_company_id", "claimed_at"]).where("owner_company_id", "=", me.co.id).executeTakeFirstOrThrow();
    expect(claimed.added_company_id).toBe(them.co.id);
    expect(claimed.claimed_at).toBeTruthy();
    expect(await addSomeone({ name: "Me", email: me.actor.email }, { actor: me.actor })).toMatchObject({ ok: false, code: "self" });
  });

  it("projects: on each brick, the people the owner already knows who could do it", async () => {
    // @spec Checklist 93.3 · plans and bricks
    const owner = await company("Plan Owner", { industry: "hospitality.cafes" });
    const pk = await company("Box Makers", { works: ["PK"] });
    shows(await addSomeone({ companyId: pk.co.id, metAt: "Trade show" }, { actor: owner.actor }));
    const pid = uuidv7();
    await db().insertInto("projects").values({ id: pid, code: `P-SY${++seq}`, company_id: owner.co.id, title: "Café launch" }).execute();
    await db().insertInto("studio_plans").values({ id: uuidv7(), company_id: owner.co.id, person_id: owner.p.id, project_id: pid, objective: "Launch", rows: JSON.stringify([{ seq: 1, title: "Cup packaging", fieldId: "PK", criteria: [] }]) }).execute();
    await refreshLinks([owner.co.id]);
    const b = await helpersForProject(owner.actor, pid);
    expect(b.map((x) => [x.title, x.helpers.map((h) => h.name)])).toEqual([["Cup packaging", ["Box Makers"]]]);
    expect(b[0]!.helpers[0]!.metAt).toBe("Trade show");
    expect(await helpersForProject(pk.actor, pid)).toEqual([]); // another company's project
    expect((await knownHelpers(db(), owner.co.id, ["PK"])).length).toBe(1);
    expect((await newLinksFor(db(), owner.co.id, new Date(Date.now() - 3600_000))).length).toBeGreaterThan(0); // the weekly brief's lines
  });

  it("societies: members with a strong link see a job posted there first, and the poster sees who they are", async () => {
    // @spec Checklist 93.4 · first look
    await db().updateTable("synergy_factors").set({ weight: "1" }).where("key", "=", "strong_at").execute();
    const poster = await company("Room Poster", { industry: "hospitality.restaurants" });
    const near = await company("Room Wholesaler", { industry: "wholesale.food-drink" });
    const far = await company("Room Stranger");
    const room = await makeRoom(poster.co.id);
    await db().insertInto("society_members").values([{ society_id: room, company_id: poster.co.id, role: "owner" }, { society_id: room, company_id: near.co.id }, { society_id: room, company_id: far.co.id }]).execute();
    await refreshLinks([poster.co.id]);
    const { post } = await import("@/modules/jobs/acts/post");
    await db().insertInto("fields").values({ id: "SO", name: "Sourcing", hue_solid: "#000000", hue_room: "#ffffff", hue_deep: "#000000", position: 99 }).onConflict((oc) => oc.doNothing()).execute();
    const j = shows(await post({ title: "Find us a produce supplier", description: "", fieldId: "SO", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 7 * 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "society", societyId: room }, { actor: poster.actor }));
    const seen = await firstLooksOf(db(), j.jobId, poster.co.id);
    expect(seen.map((s) => s.name)).toEqual(["Room Wholesaler"]);
    expect(await firstLooksOf(db(), j.jobId, near.co.id)).toEqual([]); // the poster's to read
    expect((await db().selectFrom("notifications").select("kind").where("company_id", "=", near.co.id).where("kind", "=", "synergy.first_look").execute()).length).toBe(1);
    await db().updateTable("synergy_factors").set({ weight: "60" }).where("key", "=", "strong_at").execute();
  });

  it("events queue one merged refresh for the companies they touch", async () => {
    // @spec Checklist 93.1 · keeps checking as both sides change
    const a = await company("Changer");
    const { queueRefresh } = await import("../events");
    await sql`delete from jobs_queue where kind = 'synergy.refresh'`.execute(db());
    await db().transaction().execute(async (t) => { await queueRefresh(t, [a.co.id]); await queueRefresh(t, [a.co.id, a.p.id]); });
    const q = await db().selectFrom("jobs_queue").select("payload").where("kind", "=", "synergy.refresh").where("done_at", "is", null).execute();
    expect(q.length).toBe(1);
    expect(new Set((q[0]!.payload as { companyIds: string[] }).companyIds)).toEqual(new Set([a.co.id, a.p.id]));
    await sql`delete from jobs_queue where kind = 'synergy.refresh'`.execute(db());
  });
});

describe("Synergy: the Market, routing, Ideas and the brief read it", () => {
  it("the shortlist knows who the owner added; routing step 5 offers work to them first", async () => {
    // @spec Checklist 93.5 · shortlists show who the owner knows; routing uses Synergy links
    const owner = await company("Router Co");
    const met = await company("Met Designers", { works: ["DS"] });
    const stranger = await company("Stranger Designers", { works: ["DS"] });
    shows(await addSomeone({ companyId: met.co.id, metAt: "a design meetup" }, { actor: owner.actor }));
    const job = await openJob(owner, "DS", "A menu design");
    for (const c of [met, stranger]) await db().insertInto("counter_offers").values({ id: uuidv7(), job_id: job, by_company_id: c.co.id, by_person_id: c.p.id, currency: "GBP", price: null }).execute();
    const read = await askersOf(db(), job);
    const known = read!.askers.find((a) => a.companyId === met.co.id)!.known!;
    expect(known).toMatchObject({ added: true, metAt: "a design meetup" });
    expect(read!.askers.find((a) => a.companyId === stranger.co.id)!.known ?? null).toBeNull();
    expect((await linksTo(db(), owner.co.id, [met.co.id, stranger.co.id])).get(met.co.id)).toBe("added");
    const k = await knownFor(db(), owner.co.id, "DS");
    expect(k.map((x) => x.id)).toContain(met.co.id);
    expect(k.map((x) => x.id)).not.toContain(stranger.co.id);
  });

  it("Ideas suggest someone you know for work the project has no piece for; the weekly brief lists new links", async () => {
    // @spec Checklist 93.3, 93.8 · Ideas and the weekly brief
    const owner = await company("Idea Owner", { industry: "hospitality.cafes" });
    const books = await company("Ledger Friends", { works: ["BK"] });
    shows(await addSomeone({ companyId: books.co.id }, { actor: owner.actor }));
    const pid = uuidv7();
    await db().insertInto("projects").values({ id: pid, code: `P-SY${++seq}`, company_id: owner.co.id, title: "Café" }).execute();
    await openJob(owner, "BK", "Year-end books"); // the company's own job, outside the project: the project has no piece in it
    await refreshLinks([owner.co.id, books.co.id]);
    await enqueue("projects.readIdeas", { projectId: pid });
    await runOnce(20_000);
    const ideas = await db().selectFrom("project_ideas").select(["key", "noticed", "evidence_href", "field_id"]).where("project_id", "=", pid).execute();
    const mine = ideas.find((i) => i.key === `synergy:${books.co.id}:BK`);
    expect(mine?.noticed).toContain("Ledger Friends, whom you know");
    expect(mine?.evidence_href).toMatch(/^\/network\/links#l-/);
    const lines = await briefLines(db(), pid, "weekly");
    expect(lines.some((l) => l.section === "links" && l.text.includes("Ledger Friends") && l.href.startsWith("/network/links#l-"))).toBe(true);
  });
});
