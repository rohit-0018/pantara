// Sign-up links and the work card drafted from them (client checklist, items 80.5 and 81): website, X, GitHub, Instagram; LinkedIn's
// sign-in for the name and photo only; every drafted line "Said by them" with who could confirm it, on the card only once kept.
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { LIMITS } from "@/core/rate";
import { sealIdentity } from "@/core/login-flow";
import { setEngineForTests, type DecisionEngine } from "@/core/ports/engine";
import { normaliseLink, pageFacts, draftByRules, type Page } from "../links";
import { draftCardFrom } from "../links-draft";
import { saveLinks, draftWorkCard, decideImportedLine, takeProviderProfile } from "../acts/links";
import { updateProfile } from "../acts/settings";
import { linksOf } from "../queries";
import { actorFor, makePerson } from "../../../../tests/setup/helpers";

afterEach(() => setEngineForTests(null));

const page = (kind: Page["kind"], over: Partial<Page> = {}): Page => ({ kind, url: `https://${kind}.example/ana`, title: "", description: "", text: "", ...over });

describe("links, read by rule", () => {
  // @spec client checklist · 80.5 "links: website, X, GitHub, Instagram"
  it("reads a typed link as a full public address, and refuses one for the wrong place", () => {
    expect(normaliseLink("x", "@ana")).toBe("https://x.com/ana");
    expect(normaliseLink("github", "ana-dev")).toBe("https://github.com/ana-dev");
    expect(normaliseLink("instagram", "https://instagram.com/ana.makes")).toBe("https://instagram.com/ana.makes");
    expect(normaliseLink("website", "anamakes.co.uk")).toBe("https://anamakes.co.uk/");
    expect(normaliseLink("website", "https://github.com/ana")).toBeNull(); // a profile elsewhere is not a website
    expect(normaliseLink("x", "https://github.com/ana")).toBeNull();
    expect(normaliseLink("website", "javascript:alert(1)")).toBeNull();
    expect(normaliseLink("website", "")).toBeNull();
  });
  it("takes a page's title, description and words, scripts left out", () => {
    const f = pageFacts(`<html><head><title>Ana Ruiz | Brand designer</title><meta name="description" content="I design brands for caf&eacute;s &amp; bakeries in Leeds."><script>var x = "secret"</script></head><body><h1>Hello</h1></body></html>`);
    expect(f.title).toBe("Ana Ruiz | Brand designer");
    expect(f.description).toMatch(/^I design brands for caf.+ & bakeries in Leeds\.$/);
    expect(f.text).toContain("Hello"); expect(f.text).not.toContain("secret");
  });
  // @spec client checklist · 80.5 "Pantara AI reads public pages, drafts work card, never copies LinkedIn"
  it("drafts a headline and a bio from the pages, never from LinkedIn or a login wall", async () => {
    const pages = [
      page("website", { title: "Ana Ruiz - Brand designer", description: "Brand identities for independent cafés and bakeries across the north." }),
      page("linkedin", { title: "Ana Ruiz - Head of Brand at Big Co", description: "Twelve years leading brand teams at Big Co and Bigger Co." }),
      page("instagram", { title: "Log in • Instagram", description: "Sign in to see photos" }),
    ];
    const lines = draftByRules(pages);
    expect(lines).toEqual([
      { part: "headline", body: "Ana Ruiz", kind: "website", url: "https://website.example/ana" },
      { part: "bio", body: "Brand identities for independent cafés and bakeries across the north.", kind: "website", url: "https://website.example/ana" },
    ]);
    expect(lines.some((l) => l.kind === "linkedin")).toBe(false);
    expect(await draftCardFrom("Ana", [pages[1]!])).toEqual([]); // LinkedIn alone: nothing is drafted
    // with Pantara AI on, its draft is used, and a LinkedIn page never reaches it
    let seen: Page[] = [];
    setEngineForTests({ draftCard: async ({ pages: p }: { pages: Page[] }) => { seen = p; return { ok: true, headline: { body: "Brand designer for cafés", from: "website" }, bio: null }; } } as unknown as DecisionEngine);
    expect(await draftCardFrom("Ana", pages)).toEqual([{ part: "headline", body: "Brand designer for cafés", kind: "website", url: "https://website.example/ana" }]);
    expect(seen.map((p) => p.kind)).not.toContain("linkedin");
  });
});

describe("the work card from links", () => {
  // @spec client checklist · 80.5 "Pantara AI reads public pages, drafts work card" (QA 18 Dec E-IND1)
  it("saving links is rate-limited per person, as each save reads the pages and asks the model", async () => {
    const p = await makePerson(); const actor = await actorFor(p.id);
    const [count] = LIMITS["seo.scan"];
    for (let i = 0; i < count; i++) expect((await saveLinks({ website: "anamakes.co.uk" }, { actor })).ok).toBe(true);
    expect(await saveLinks({ website: "anamakes.co.uk" }, { actor })).toMatchObject({ ok: false, code: "rate-limited" });
  });
  // @spec client checklist · 81 "Imported lines marked Said by them, with who could confirm them"
  it("keeps drafted lines aside, marked Said by them with who could confirm, until the person keeps one", async () => {
    const p = await makePerson(); const actor = await actorFor(p.id);
    expect(await saveLinks({ website: "nope nope" }, { actor })).toMatchObject({ ok: false, field: "website" });
    expect((await saveLinks({ website: "anamakes.co.uk", x: "@ana", linkedin: "https://www.linkedin.com/in/ana" }, { actor })).ok).toBe(true);
    const out = await draftWorkCard({
      lines: [
        { part: "headline", body: "Brand designer for cafés", kind: "website", url: "https://anamakes.co.uk/" },
        { part: "bio", body: "Twelve years at Big Co.", kind: "linkedin", url: "https://www.linkedin.com/in/ana" }, // never from LinkedIn
        { part: "bio", body: "Posts about type.", kind: "github", url: "https://github.com/ana" }, // not one of her links
      ],
      reads: [{ kind: "x", problem: "X asks for a login to read this page." }],
    }, { actor });
    expect(out.ok).toBe(true);
    const had = await linksOf(p.id);
    expect(had.lines).toHaveLength(1);
    expect(had.lines[0]).toMatchObject({ part: "headline", said_by_them: true, state: "suggested", source_kind: "website", confirm_hint: expect.stringMatching(/client or colleague/) });
    expect(had.links.find((l) => l.kind === "x")?.read_problem).toMatch(/login/);
    let me = await db().selectFrom("persons").select(["headline", "headline_said_by"]).where("id", "=", p.id).executeTakeFirstOrThrow();
    expect(me.headline).toBeNull(); // nothing on the card yet
    expect((await decideImportedLine({ id: had.lines[0]!.id, keep: true }, { actor })).ok).toBe(true);
    me = await db().selectFrom("persons").select(["headline", "headline_said_by"]).where("id", "=", p.id).executeTakeFirstOrThrow();
    expect(me).toEqual({ headline: "Brand designer for cafés", headline_said_by: "website" });
    // someone else's line is not theirs to keep
    const other = await makePerson();
    expect(await decideImportedLine({ id: had.lines[0]!.id, keep: true }, { actor: await actorFor(other.id) })).toMatchObject({ ok: false });
    // rewriting the headline in their own words drops the mark
    expect((await updateProfile({ headline: "Brand designer, Leeds" }, { actor })).ok).toBe(true);
    expect((await db().selectFrom("persons").select("headline_said_by").where("id", "=", p.id).executeTakeFirstOrThrow()).headline_said_by).toBeNull();
  });
  // @spec client checklist · 80.5 "LinkedIn sign-in for name and photo"
  it("takes only the name and photo from LinkedIn's sign-in, the photo through Pantara's own signed address", async () => {
    const p = await makePerson(); const actor = await actorFor(p.id);
    const identity = sealIdentity({ provider: "linkedin", subject: `li-${p.id}`, email: null, emailVerified: false, name: "Ana Ruiz", picture: "https://media.licdn.com/dms/image/abc/profile.jpg?e=1&v=beta" });
    expect((await takeProviderProfile({ identity }, { actor })).ok).toBe(true);
    const me = await db().selectFrom("persons").select(["name", "picture", "headline", "bio"]).where("id", "=", p.id).executeTakeFirstOrThrow();
    expect(me.name).toBe("Ana Ruiz");
    expect(me.picture).toMatch(/^photo:\/api\/photo\?u=https%3A%2F%2Fmedia\.licdn\.com[^&]+&s=[A-Za-z0-9_-]+$/);
    expect(me.headline).toBeNull(); expect(me.bio).toBeNull();
    expect(await takeProviderProfile({ identity: "x".repeat(40) }, { actor })).toMatchObject({ ok: false, code: "bad-ticket" });
  });
});
