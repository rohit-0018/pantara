// A company's industry and fields of work (client checklist, Part 6 items 73-77): one main sub-bracket and up to two more, filled in from
// registered codes, "Something else" filed under the nearest sub-bracket and proposed once enough companies write it; fields up to five,
// today's fields moved into brackets, Capital and Introductions retired.
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { setRegistryForTests } from "@/core/ports/registry";
import { setIndustries, fillIndustryFromCodes, decideIndustryProposal } from "../acts/industry";
import { setFields } from "../acts/company";
import { industriesOf, industryProposals } from "../queries";
import { seedTaxonomy } from "../../../../db/seed/system/taxonomy";
import { actorFor, makePerson, makeCompany } from "../../../../tests/setup/helpers";

async function owner() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { co, actor: await actorFor(p.id, co.id) };
}

beforeAll(async () => {
  // the fields as they were before 0166's seed, so the move is seen on rows that already exist
  await db().insertInto("fields").values([
    { id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 },
    { id: "CP", name: "Capital", hue_solid: "#c79a18", hue_room: "#fbf1d6", hue_deep: "#7a5d0c", position: 11 },
  ]).onConflict((oc) => oc.doNothing()).execute();
  await seedTaxonomy(db());
});
afterEach(() => setRegistryForTests(undefined));

describe("fields of work", () => {
  // @spec client checklist · 77 "Move old fields … without breaking FKs"
  it("moves an existing field into its bracket under its new name, and keeps Capital as a retired row", async () => {
    expect(await db().selectFrom("fields").select(["name", "bracket_id", "retired_to"]).where("id", "=", "PR").executeTakeFirstOrThrow()).toEqual({ name: "Smart contracts and protocols", bracket_id: "software", retired_to: null });
    expect(await db().selectFrom("fields").select(["bracket_id", "retired_to"]).where("id", "=", "CP").executeTakeFirstOrThrow()).toEqual({ bracket_id: null, retired_to: "capital" });
    expect(Number((await db().selectFrom("field_brackets").select((eb) => eb.fn.countAll<string>().as("n")).executeTakeFirstOrThrow()).n)).toBe(13);
    await seedTaxonomy(db()); // a release runs it again: nothing changes
    expect(Number((await db().selectFrom("industries").select((eb) => eb.fn.countAll<string>().as("n")).executeTakeFirstOrThrow()).n)).toBe(121);
  });
  // @spec client checklist · 76 "each worker up to five"; 77 "Retire Capital (→ Capital tab) and Introductions (→ Synergy)"
  it("takes up to five fields of work and refuses a retired one in plain words", async () => {
    const { actor } = await owner();
    expect((await setFields({ worked: ["PR", "FE", "DS", "RS", "WR"], wanted: [] }, { actor })).ok).toBe(true);
    expect(await setFields({ worked: ["PR", "FE", "DS", "RS", "WR", "SM"], wanted: [] }, { actor })).toMatchObject({ ok: false, says: expect.stringMatching(/five|5/) });
    expect(await setFields({ worked: ["CP"], wanted: [] }, { actor })).toMatchObject({ ok: false, code: "retired-field", says: expect.stringMatching(/Capital tab/) });
    expect(await setFields({ worked: ["IT"], wanted: [] }, { actor })).toMatchObject({ ok: false, says: expect.stringMatching(/Synergy/) });
  });
});

describe("a company's industry", () => {
  // @spec client checklist · 74.3 "A business picks one main sub-bracket and up to two more"
  it("is one main sub-bracket and up to two more", async () => {
    const { co, actor } = await owner();
    expect((await setIndustries({ main: "hospitality.cafes", more: ["shops.food", "hospitality.catering"] }, { actor })).ok).toBe(true);
    const got = await industriesOf(co.id);
    expect(got.main?.id).toBe("hospitality.cafes");
    expect(got.more.map((m) => m.id).sort()).toEqual(["hospitality.catering", "shops.food"]);
    expect(await setIndustries({ main: "hospitality.cafes", more: ["shops.food", "hospitality.catering", "shops.online"] }, { actor })).toMatchObject({ ok: false });
    expect(await setIndustries({ main: "hospitality.knitting", more: [] }, { actor })).toMatchObject({ ok: false, code: "bad-industry" });
    expect(await setIndustries({ more: [] }, { actor })).toMatchObject({ ok: false, code: "no-industry" });
  });
  // @spec client checklist · 74.2 "a company's registered codes fill in its industry automatically"
  it("fills in from the codes Companies House holds, or from codes the company types", async () => {
    const { co, actor } = await owner();
    expect(await fillIndustryFromCodes({ codes: [] }, { actor })).toMatchObject({ ok: false, code: "no-register" }); // no key: plain words, no crash
    await db().updateTable("companies").set({ registered_in: "England and Wales", registration_number: "01234567" }).where("id", "=", co.id).execute();
    setRegistryForTests({ activityCodes: async (_c, n) => (n === "01234567" ? { scheme: "sic", codes: ["56102", "47240"], register: "Companies House" } : null) });
    expect(await fillIndustryFromCodes({ codes: [] }, { actor })).toMatchObject({ ok: true, says: expect.stringMatching(/Companies House/) });
    const got = await industriesOf(co.id);
    expect(got.main?.id).toBe("hospitality.cafes");
    expect(got.codes.map((c) => c.code)).toEqual(expect.arrayContaining(["56102", "47240"]));
    // typed codes: a NACE class
    const other = await owner();
    expect((await fillIndustryFromCodes({ codes: [{ scheme: "nace", code: "62.01" }] }, { actor: other.actor })).ok).toBe(true);
    expect((await industriesOf(other.co.id)).main?.id).toBe("technology.software");
    expect(await fillIndustryFromCodes({ codes: [{ scheme: "sic", code: "99999" }] }, { actor: other.actor })).toMatchObject({ ok: false, code: "no-match" });
    // "fill" leaves an industry the company picked itself alone
    expect((await setIndustries({ main: "media.design", more: [] }, { actor: other.actor })).ok).toBe(true);
    expect((await fillIndustryFromCodes({ codes: [{ scheme: "sic", code: "56102" }], mode: "fill" }, { actor: other.actor })).ok).toBe(true);
    expect((await industriesOf(other.co.id)).main?.id).toBe("media.design");
  });
  // @spec client checklist · 74.4 "Pantara AI files it under the nearest sub-bracket. When enough members write the same thing, it becomes a new sub-bracket"
  it("files Something else under the nearest sub-bracket, proposes it once three companies write it, and an operator adds it", async () => {
    const companies = [await owner(), await owner(), await owner()];
    const words = ["Dog grooming vans", "dog grooming van", "Dog Grooming Vans"];
    for (const [i, c] of companies.entries()) {
      expect((await setIndustries({ other: words[i], more: [] }, { actor: c.actor })).ok).toBe(true);
      expect((await industriesOf(c.co.id)).main?.id).toBe("home.pets");
    }
    const proposal = (await industryProposals()).find((p) => p.state === "waiting" && /grooming/i.test(p.words));
    expect(proposal).toMatchObject({ companies: 3, nearest: "Pet care and grooming" });
    const member = companies[0]!.actor;
    expect(await decideIndustryProposal({ id: proposal!.id, accept: true }, { actor: member })).toMatchObject({ ok: false });
    const op = await makePerson({ operator: true });
    const out = await decideIndustryProposal({ id: proposal!.id, accept: true, name: "Mobile dog grooming", bracketId: "home" }, { actor: await actorFor(op.id) });
    expect(out).toMatchObject({ ok: true, href: "/ops/industries" });
    const made = await db().selectFrom("industries").selectAll().where("name", "=", "Mobile dog grooming").executeTakeFirstOrThrow();
    expect(made).toMatchObject({ bracket_id: "home", proposed: true });
    for (const c of companies) expect((await industriesOf(c.co.id)).main?.id).toBe(made.id);
    expect(await decideIndustryProposal({ id: proposal!.id, accept: false }, { actor: await actorFor(op.id) })).toMatchObject({ ok: true, says: expect.stringMatching(/already accepted/) });
  });
});
