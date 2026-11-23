import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { companies, companiesPage, shortlistOf, suppliersFor } from "../queries";
import { mutualsWith } from "@/modules/network/queries";
import { shortlist, unshortlist } from "../acts/shortlist";
import { post } from "@/modules/jobs/acts/post";

import { deliver, confirm } from "@/modules/jobs/acts/move";
import { setFields } from "@/modules/companies/acts/company";
import { hitDetails } from "@/modules/search/find-queries";
import { recordSummary } from "@/modules/records/queries";
import { TOOLS } from "@/modules/assistant/tools";
import { actorFor, makeCompany, makePerson, shows, makeRoom, acceptNow } from "../../../../tests/setup/helpers";
import { recordFor } from "@/modules/records/queries";
import { recordExtras } from "@/modules/records/record-queries";

async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }, { id: "FE", name: "Front End", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 3 }]).onConflict((oc) => oc.doNothing()).execute(); }
async function settle(poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>, fieldId = "PR") {
  const j = shows(await post({ title: "Work", description: "", fieldId, price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
  await acceptNow({ jobId: j.jobId }, { actor: holder.actor }); await deliver({ jobId: j.jobId }, { actor: holder.actor });
  await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
  return j;
}

describe("one delivered count everywhere (26 Q-12)", () => {
  it("directory, search, the home card and the assistant count a real company's settled real work alike; a demo company counts its own demo work", async () => {
    // @spec §Signed out · U4; design/24 E-8, design/26-gaps/quality Q-12
    await fields();
    const tag = `one${Date.now().toString(36)}`;
    const me = await company(`${tag} Me`); const a = await company(`${tag} Alpha`); const b = await company(`${tag} Beta`);
    await settle(me, a); const demoJob = await settle(b, a);
    await db().updateTable("jobs").set({ demo: true }).where("id", "=", demoJob.jobId).execute(); // a demonstration row never counts for a real company
    const counts = async (demo = false) => {
      const dir = (await companies({ q: tag, demo }, null)).find((r) => r.id === a.co.id)!.deliveries;
      const hit = { kind: "company" as const, id: a.co.id, title: "", snippet: "", href: "", rank: 1 };
      const found = (await hitDetails({ companies: [hit], jobs: [], posts: [] }, null)).companies.get(a.co.id)!.delivered;
      const home = (await recordSummary(a.co.id)).confirmed;
      const told = (await TOOLS.find((t) => t.name === "company")!.run({ handle: a.co.handle }, me.actor)).text;
      return { dir: Number(dir), found, home, told: Number(/(\d+) confirmed deliveries/.exec(told)?.[1]) };
    };
    expect(await counts()).toEqual({ dir: 1, found: 1, home: 1, told: 1 });
    await db().updateTable("companies").set({ demo: true }).where("id", "=", a.co.id).execute();
    expect(await counts(true)).toEqual({ dir: 2, found: 2, home: 2, told: 2 });
  });
});

describe("the directory", () => {
  it("the mutual count on a card uses only open lines on the other side, as the pair page does (QA W3-1)", async () => {
    // @spec §Finding a company · 7
    await fields();
    const tag = `mut${Date.now().toString(36)}`;
    const me = await company(`${tag} Me`); const b = await company(`${tag} B`); const f = await company(`${tag} F`); const g = await company(`${tag} G`);
    await settle(me, b); const bf = await settle(b, f); await settle(b, g);
    await db().updateTable("jobs").set({ direct: true }).where("id", "=", bf.jobId).execute(); // B and F share only a direct job
    const card = async (id: string) => (await companies({ q: tag }, me.co.id)).find((r) => r.id === id)!.mutuals;
    expect(await card(f.co.id)).toBe(0);
    expect(await card(g.co.id)).toBe(1);
    for (const x of [f, g]) { const m = await mutualsWith(me.co.id, x.co.id); expect(await card(x.co.id)).toBe(m.named.length + m.unlisted); }
  });

  it("one query: filters, sort from the record, delivered counts, mutuals; listing choice honoured; nothing purchasable", async () => {
    // @spec §Finding a company · 1–5, 7, U1, U2
    await fields();
    const tag = `dir${Date.now().toString(36)}`;
    const me = await company(`${tag} Me`); const a = await company(`${tag} Alpha`); const b = await company(`${tag} Beta`); const c = await company(`${tag} Gamma`);
    await setFields({ worked: ["PR"], wanted: ["FE"] }, { actor: a.actor }); await setFields({ worked: ["FE"], wanted: [] }, { actor: b.actor });
    await db().updateTable("companies").set({ location: "Lisbon", size: "2-10" }).where("id", "=", a.co.id).execute();
    await db().updateTable("companies").set({ in_directory: false }).where("id", "=", c.co.id).execute();
    await settle(me, a); await settle(b, a); await settle(me, b);
    const all = await companies({ q: tag }, me.co.id);
    expect(all.find((r) => r.name === `${tag} Alpha`)).toMatchObject({ fields: ["PR"], wanted: ["FE"] }); // pills are worked fields; wanted is said separately
    expect(all.map((r) => r.name)).toEqual([`${tag} Alpha`, `${tag} Beta`, `${tag} Me`]); // most deliveries first, never plan
    expect(all[0]).toMatchObject({ deliveries: 2, mutuals: 1 }); // Beta worked with Alpha and with me
    expect(all.map((r) => r.name)).not.toContain(`${tag} Gamma`);
    expect((await companies({ q: tag, field: "PR" }, null)).map((r) => r.name).sort()).toEqual([`${tag} Alpha`, `${tag} Beta`]); // Alpha declares PR; Beta delivered a PR job for Alpha (SPEC §Finding a company · 5)
    expect((await companies({ q: tag, location: "lisb" }, null)).map((r) => r.name)).toEqual([`${tag} Alpha`]);
    expect((await companies({ q: tag, size: "2-10" }, null)).map((r) => r.name)).toEqual([`${tag} Alpha`]);
    expect((await companies({ q: tag, deliveredWithinDays: 1 }, null)).map((r) => r.name).sort()).toEqual([`${tag} Alpha`, `${tag} Beta`]);
    expect((await companies({ q: tag, sort: "name" }, null)).map((r) => r.name)).toEqual([`${tag} Alpha`, `${tag} Beta`, `${tag} Me`]);
    await db().insertInto("availability").values({ company_id: b.co.id, available: true }).execute();
    expect((await companies({ q: tag, available: true }, null)).map((r) => r.name)).toEqual([`${tag} Beta`]);
    const scores = (await companies({ q: tag, sort: "score" }, null)).map((r) => r.score);
    expect([...scores].sort((x, y) => y - x)).toEqual(scores);
  });

  it("a raise the company delivered never shows as a delivered title on its public card (audit 2026-11-10, bug 1)", async () => {
    await fields();
    await db().insertInto("fields").values({ id: "CP", name: "Capital", hue_solid: "#c79a18", hue_room: "#f8f0d9", hue_deep: "#775c0e", position: 11 }).onConflict((oc) => oc.doNothing()).execute();
    const tag = `cpt${Date.now().toString(36)}`;
    const poster = await company(`${tag} Poster`); const holder = await company(`${tag} Holder`);
    await settle(poster, holder, "FE");
    const raise = await settle(poster, holder, "FE");
    await db().updateTable("jobs").set({ field_id: "CP", title: "Seed round" }).where("id", "=", raise.jobId).execute();
    expect((await companies({ q: `${tag} Holder` }, null))[0]!.delivered_titles).toEqual(["Work"]);
    // nor on its record's wall, signed out; the company reads its own
    const wall = async (v: typeof holder.actor | null) => ((await recordFor(holder.co.handle, v))?.deliveries ?? []).map((d) => d.title);
    expect(await wall(null)).toEqual(["Work"]);
    expect(await wall(holder.actor)).toContain("Seed round");
    // nor in the poster's "accepted" list to another member, though the poster reads its own
    const accepted = async (k: "member" | "self") => (await recordExtras(poster.co.id, k, [])).accepted.map((a) => a.title);
    expect(await accepted("member")).toEqual(["Work"]);
    expect(await accepted("self")).toContain("Seed round");
  });
  it("a field filter never brings back a demo, opted-out or suspended company, whether it declared the field or delivered in it", async () => {
    // @spec §Finding a company · 2, U1 (C.md C8: an unbracketed `or` let them skip the listing, state and demo checks)
    await fields();
    const tag = `fld${Date.now().toString(36)}`;
    const poster = await company(`${tag} Poster`); const listed = await company(`${tag} Listed`);
    const demo = await company(`${tag} Demo`); const out = await company(`${tag} Out`); const susp = await company(`${tag} Suspended`);
    for (const x of [listed, demo, out, susp]) { await setFields({ worked: ["FE"], wanted: [] }, { actor: x.actor }); await settle(poster, x, "FE"); }
    await db().updateTable("companies").set({ demo: true }).where("id", "=", demo.co.id).execute();
    await db().updateTable("companies").set({ in_directory: false }).where("id", "=", out.co.id).execute();
    await db().updateTable("companies").set({ state: "suspended" }).where("id", "=", susp.co.id).execute();
    // drop the declared field too, so the "delivered in it" half of the filter is tested on its own
    await db().deleteFrom("company_fields").where("company_id", "in", [demo.co.id, out.co.id, susp.co.id]).execute();
    const names = async (p: Parameters<typeof companies>[0]) => (await companies({ q: tag, ...p }, poster.co.id, poster.actor)).map((r) => r.name);
    expect(await names({ field: "FE" })).toEqual([`${tag} Listed`]);
    expect((await companies({ q: tag, field: "FE" }, null))[0]!.delivered_titles).toEqual(["Work"]); // what they delivered, not only how many (a public job's title)
    await setFields({ worked: ["FE"], wanted: [] }, { actor: demo.actor }); // the declared half
    expect(await names({ field: "FE" })).toEqual([`${tag} Listed`]);
    expect(await names({ field: "FE", demo: true })).toEqual(expect.arrayContaining([`${tag} Listed`, `${tag} Demo`])); // shown only when asked for
    expect(await names({ field: "FE", demo: true })).not.toContain(`${tag} Out`);
  });

  it("shortlists are per company and compare from the record; suppliers come from delivered work in the field, or nobody", async () => {
    // @spec §Finding a company · 8, 9, 10, U3, U4
    await fields();
    await db().insertInto("fields").values({ id: "TK", name: "Mechanism & Tokenomics", hue_solid: "#f0a020", hue_room: "#fdf0db", hue_deep: "#8f5f13", position: 4 }).onConflict((oc) => oc.doNothing()).execute();
    const me = await company("Me"); const a = await company("Alpha"); const b = await company("Beta");
    expect(await shortlist({ companyId: me.co.id }, { actor: me.actor })).toMatchObject({ ok: false, code: "self" });
    expect((await shortlist({ companyId: a.co.id, note: "Fast on indexers" }, { actor: me.actor })).ok).toBe(true);
    expect((await shortlist({ companyId: b.co.id }, { actor: me.actor })).ok).toBe(true);
    expect((await shortlistOf(me.co.id, me.p.id)).map((s) => [s.name, s.note])).toEqual([["Beta", null], ["Alpha", "Fast on indexers"]]);
    expect(await shortlistOf(a.co.id, a.p.id)).toEqual([]);
    const j = shows(await post({ title: "Index", description: "", fieldId: "TK", price: "500", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: me.actor }));
    expect(await suppliersFor(j.jobId)).toEqual([]); // nothing rather than padding
    await settle(b, a, "TK"); await settle(b, a, "TK"); await settle(me, b, "FE");
    const s = await suppliersFor(j.jobId);
    expect(s.map((x) => [x.name, x.n])).toEqual([["Alpha", 2]]);
    expect((await shortlistOf(me.co.id, me.p.id)).find((x) => x.name === "Alpha")).toMatchObject({ deliveries: 2, volume: null }); // two jobs: their sum is their prices (24 E-9)
    await settle(me, a, "TK");
    expect((await shortlistOf(me.co.id, me.p.id)).find((x) => x.name === "Alpha")).toMatchObject({ deliveries: 3, volume: 3000n });
    expect((await unshortlist({ companyId: a.co.id }, { actor: me.actor })).ok).toBe(true);
    expect((await shortlistOf(me.co.id, me.p.id)).map((x) => x.name)).toEqual(["Beta"]);
  });

  it("a shortlist is stored per member: a colleague at the same company keeps a list of its own (SPEC l.234)", async () => {
    // @spec §Finding a company L234 · U3
    const me = await company("Me Co"); const a = await company("Alpha Co"); const b = await company("Beta Co");
    const colleague = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: colleague.id, company_id: me.co.id, role: "manager" }).execute();
    const other = await actorFor(colleague.id, me.co.id, "manager");
    shows(await shortlist({ companyId: a.co.id }, { actor: me.actor }));
    shows(await shortlist({ companyId: b.co.id }, { actor: other }));
    expect((await shortlistOf(me.co.id, me.p.id)).map((x) => x.name)).toEqual(["Alpha Co"]);
    expect((await shortlistOf(me.co.id, colleague.id)).map((x) => x.name)).toEqual(["Beta Co"]);
    expect(await unshortlist({ companyId: a.co.id }, { actor: other })).toMatchObject({ ok: true, says: "It was not on your shortlist." });
    expect((await shortlistOf(me.co.id, me.p.id)).map((x) => x.name)).toEqual(["Alpha Co"]);
  });

  it("two first adds at once by one member make one list holding both", async () => {
    const me = await company("Quick Co"); const a = await company("Alpha Q"); const b = await company("Beta Q");
    const both = await Promise.all([shortlist({ companyId: a.co.id }, { actor: me.actor }), shortlist({ companyId: b.co.id }, { actor: me.actor })]);
    expect(both.map((r) => r.ok)).toEqual([true, true]);
    expect((await shortlistOf(me.co.id, me.p.id)).map((x) => x.name).sort()).toEqual(["Alpha Q", "Beta Q"]);
  });

  it("a company-wide list from before 0060 goes to a current member, else the earliest owner it ever had, else its earliest member; a list nobody ever held is dropped", async () => {
    const p1 = await makePerson(); const p2 = await makePerson(); const target = await company("Listed Co"); const other = await company("Also Listed Co");
    const [gone, ownerless, empty] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
    await db().insertInto("companies").values([{ id: gone, handle: `g-${gone.slice(-8)}`, name: "Gone Co" }, { id: ownerless, handle: `o-${ownerless.slice(-8)}`, name: "Ownerless Co" }, { id: empty, handle: `e-${empty.slice(-8)}`, name: "Empty Co" }]).execute();
    const long = new Date(Date.now() - 86400_000 * 30); const later = new Date(Date.now() - 86400_000);
    await db().insertInto("memberships").values([
      { id: crypto.randomUUID(), person_id: p2.id, company_id: gone, role: "manager", created_at: long, removed_at: later },
      { id: crypto.randomUUID(), person_id: p1.id, company_id: gone, role: "owner", created_at: later, removed_at: later },
      { id: crypto.randomUUID(), person_id: p2.id, company_id: ownerless, role: "viewer", created_at: long, removed_at: later },
    ]).execute();
    await expect(db().transaction().execute(async (t) => {
      await sql.raw(readFileSync("db/migrations/0060_network_plans.down.sql", "utf8")).execute(t);
      for (const c of [gone, ownerless, empty]) await sql`insert into shortlists (id, company_id) values (${crypto.randomUUID()}, ${c})`.execute(t);
      await sql`insert into shortlist_items (shortlist_id, company_id, added_by) select id, ${target.co.id}, ${p1.id}::uuid from shortlists where company_id = ${gone}`.execute(t);
      // a second list the old check-then-insert could make: its items fold into the first, a company on both is kept once (review W3-close)
      const second = crypto.randomUUID();
      await sql`insert into shortlists (id, company_id, created_at) values (${second}, ${gone}, now() + interval '1 second')`.execute(t);
      await sql`insert into shortlist_items (shortlist_id, company_id, added_by) values (${second}, ${target.co.id}, ${p1.id}), (${second}, ${other.co.id}, ${p1.id})`.execute(t);
      await sql.raw(readFileSync("db/migrations/0060_network_plans.up.sql", "utf8")).execute(t);
      const rows = await t.selectFrom("shortlists").select(["company_id", "person_id", (eb) => eb.selectFrom("shortlist_items").select((x) => x.fn.countAll<number>().as("n")).whereRef("shortlist_id", "=", "shortlists.id").as("items")]).where("company_id", "in", [gone, ownerless, empty]).execute();
      expect(rows.map((r) => [r.company_id, r.person_id, Number(r.items)]).sort()).toEqual([[gone, p1.id, 2], [ownerless, p2.id, 0]].sort());
      throw new Error("rolled back");
    })).rejects.toThrow("rolled back");
  });

  it("lists obey the record's visibility: a hidden field and a members-only score vanish for a stranger, show to a member, and a filter on a hidden field cannot find it", async () => {
    // @spec §How a record looks · 5, U2; §A company record · 7
    await fields();
    const a = await company("Hidden Co"); const b = await company("Nosy Co");
    await db().updateTable("companies").set({ location: "Lisbon", score: 61, score_audience: "members", in_directory: true }).where("id", "=", a.co.id).execute();
    await db().insertInto("record_visibility").values({ company_id: a.co.id, field: "location", audience: "nobody" }).execute();
    const asStranger = (await companies({}, null, null)).find((c) => c.id === a.co.id)!;
    expect(asStranger.location).toBeNull(); expect(asStranger.score).toBeNull(); expect(asStranger.hidden).toEqual(expect.arrayContaining(["location", "score"]));
    const asMember = (await companies({}, b.co.id, b.actor)).find((c) => c.id === a.co.id)!;
    expect(asMember.score).toBe(61); expect(asMember.location).toBeNull(); // members may see the score; nobody sees the location
    const asSelf = (await companies({}, a.co.id, a.actor)).find((c) => c.id === a.co.id)!;
    expect(asSelf.location).toBe("Lisbon");
    expect((await companies({ location: "Lisbon" }, b.co.id, b.actor)).some((c) => c.id === a.co.id)).toBe(false); // the filter would otherwise reveal it
    expect((await companies({ location: "Lisbon" }, a.co.id, a.actor)).some((c) => c.id === a.co.id)).toBe(true);
    // the shortlist shows the same viewer-dependent view, and nothing more
    shows(await shortlist({ companyId: a.co.id }, { actor: b.actor }));
    const onList = (await shortlistOf(b.co.id, b.p.id, b.actor)).find((c) => c.id === a.co.id)!;
    expect(onList.score).toBe(61); expect(onList.location).toBeNull();
    expect((await shortlistOf(b.co.id, b.p.id, null)).find((c) => c.id === a.co.id)!.score).toBeNull();
    // ordering by score never reads a hidden one: for a stranger the members-only 61 ranks below a public 40
    const c = await company("Public Co");
    await db().updateTable("companies").set({ score: 40, score_audience: "public", in_directory: true }).where("id", "=", c.co.id).execute();
    const order = (await companies({ sort: "score" }, null, null)).map((x) => x.id);
    expect(order.indexOf(c.co.id)).toBeLessThan(order.indexOf(a.co.id));
    const memberOrder = (await companies({ sort: "score" }, b.co.id, b.actor)).map((x) => x.id);
    expect(memberOrder.indexOf(a.co.id)).toBeLessThan(memberOrder.indexOf(c.co.id));
  });

  it("a card draws the company's logo, and a logo the company hid from an audience is not handed to it (the record's rule, P1-4)", async () => {
    // @spec §How a record looks · 5, U2
    const a = await company("Logo Co"); const b = await company("Looker Co");
    const id = uuidv7();
    await db().insertInto("files").values({ id, owner_company_id: a.co.id, kind: "logo", mime: "image/png", bytes: 10, sha256: id.replace(/-/g, "").padEnd(64, "0"), storage_key: `t/${id}`, scan_result: "clean", scanned_at: new Date() }).execute();
    await db().updateTable("companies").set({ logo_file_id: id, in_directory: true }).where("id", "=", a.co.id).execute();
    const logoFor = async (viewerCo: string | null, actor: Awaited<ReturnType<typeof company>>["actor"] | null) => (await companies({ q: "Logo Co" }, viewerCo, actor)).find((c) => c.id === a.co.id)!.logo;
    expect(await logoFor(null, null)).toBe(id); // public by default, as the record shows it
    await db().insertInto("record_visibility").values({ company_id: a.co.id, field: "logo", audience: "members" }).execute();
    expect(await logoFor(null, null)).toBeNull();
    expect(await logoFor(b.co.id, b.actor)).toBe(id);
  });

  it("suppliers for a job: a company that left the directory is not put forward, and a score hidden from the viewer neither shows nor ranks (P1-3, P2-9)", async () => {
    await fields();
    const me = await company("Sup Me"); const hid = await company("Sup Hidden"); const pub = await company("Sup Public"); const gone = await company("Sup Gone"); const third = await company("Sup Third");
    for (const h of [hid, pub, gone]) await settle(third, h); // one delivery each in PR: the score alone breaks the tie
    await db().updateTable("companies").set({ score: 90, score_audience: "counterparties" }).where("id", "=", hid.co.id).execute();
    await db().updateTable("companies").set({ score: 40 }).where("id", "=", pub.co.id).execute();
    await db().updateTable("companies").set({ in_directory: false }).where("id", "=", gone.co.id).execute();
    const j = shows(await post({ title: "Need", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: me.actor }));
    const s = await suppliersFor(j.jobId, 10, me.actor);
    expect(s.map((x) => x.name)).not.toContain("Sup Gone");
    expect(s.map((x) => x.name).filter((n) => n.startsWith("Sup "))).toEqual(["Sup Public", "Sup Hidden"]); // the hidden 90 does not outrank a visible 40
    expect(s.find((x) => x.name === "Sup Hidden")!.score).toBeNull();
    expect((await suppliersFor(j.jobId, 10, third.actor)).find((x) => x.name === "Sup Hidden")!.score).toBe(90); // its counterparty sees it
  });

  it("the directory pages: every company past the first page is reached by browsing, none twice (P2-8)", async () => {
    // @spec §Finding a company · 1
    const tag = `page${Date.now().toString(36)}`;
    for (let i = 0; i < 5; i++) await company(`${tag} ${i}`);
    const seen: string[] = [];
    for (let page = 1; page <= 3; page++) {
      const p = await companiesPage({ q: tag, sort: "name", limit: 2, page }, null);
      seen.push(...p.rows.map((r) => r.name));
      expect(p.more).toBe(page < 3);
    }
    expect(seen).toEqual([0, 1, 2, 3, 4].map((i) => `${tag} ${i}`));
  });

  it("the shortlist's volume sums only public open-market jobs; a demo poster's job counts toward nothing; a demo company is marked; the account state is not passed (24 E-9, E-16)", async () => {
    await fields();
    const me = await company("Lister"); const a = await company("Target"); const p1 = await company("P1"); const fake = await company("Fake");
    for (let i = 0; i < 3; i++) await settle(p1, a);
    shows(await shortlist({ companyId: a.co.id }, { actor: me.actor }));
    const before = (await shortlistOf(me.co.id, me.p.id, me.actor)).find((x) => x.id === a.co.id)!;
    expect(before).toMatchObject({ deliveries: 3, volume: 3000n, demo: false });
    expect(before).not.toHaveProperty("state");
    const j = await settle(p1, a);
    await db().updateTable("jobs").set({ direct: true, visibility: "members", price: 77777 }).where("id", "=", j.jobId).execute(); // a direct offer
    const k = await settle(p1, a);
    await db().updateTable("jobs").set({ visibility: "society", society_id: await makeRoom(a.co.id), price: 55555 }).where("id", "=", k.jobId).execute(); // a room's job
    expect((await shortlistOf(me.co.id, me.p.id, me.actor)).find((x) => x.id === a.co.id)).toMatchObject({ deliveries: 5, volume: 3000n });
    await db().updateTable("companies").set({ demo: true }).where("id", "=", fake.co.id).execute();
    await settle(fake, a);
    expect((await shortlistOf(me.co.id, me.p.id, me.actor)).find((x) => x.id === a.co.id)).toMatchObject({ deliveries: 5, volume: 3000n });
    shows(await shortlist({ companyId: fake.co.id }, { actor: me.actor }));
    expect((await shortlistOf(me.co.id, me.p.id, me.actor)).find((x) => x.id === fake.co.id)).toMatchObject({ demo: true });
  });
});
