// Pictures (Studio as Claude, 2026-11-26): a picture row is priced without a model, made by the image model in the brand's colours, kept as the
// company's file, refunded when refused, changed from the version before, and read by its company only.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { _resetEnvForTests } from "@/core/env";
import { sniffMime } from "@/core/files";
import { aiMode, isPhotoTitle } from "@/core/engine/cut";
import { setEngineForTests, type DecisionEngine } from "@/core/ports/engine";
import { quoteAiWork, runAiWork, sizeAiChange, changeAiWork } from "../acts/ai-work";
import { doAiWork, aspectOf } from "../jobs";
import { workLive, pictureFile } from "../ai-queries";
import { formOf, aiRowOf } from "../ai-work";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const made = () => new Response(JSON.stringify({ data: [{ b64_json: PNG.toString("base64"), media_type: "image/png" }], usage: { cost: 0.034 } }), { status: 200 });
const eng: DecisionEngine = { name: "jev", async decompose() { return { outcome: "error" }; }, async answer() { return { outcome: "refused", reason: "no" }; }, async work() { throw new Error("a picture never reaches the text model"); } };
const row = (seq: number, title: string, fieldId = "DS") => ({ seq, title, fieldId, typeCode: null, price: null, currency: "GBP", criteria: [], scope: null, phase: "build", dependsOn: [], postedJobId: null, by: "ai", ai: { can: true, kind: "document", what: null } });

let fetch: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-or-test"); vi.stubEnv("ANTHROPIC_BASE_URL", "https://openrouter.ai/api"); _resetEnvForTests();
  fetch = vi.fn(async () => made()); vi.stubGlobal("fetch", fetch); setEngineForTests(eng);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); setEngineForTests(null); });

async function setUp(title = "Hero image for the cafe website") {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  const id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "Open a cafe in Central London", state: "draft", rows: JSON.stringify([row(1, title)]) }).execute();
  const ledger = () => db().selectFrom("credit_ledger").select(["delta", "reason"]).where("company_id", "=", co.id).where("reason", "~", "^(spend|refund):ai_").orderBy("at").execute();
  return { actor, id, co, p, ledger };
}
async function settled(workId: string) {
  await doAiWork(workId);
  for (let i = 0; i < 100; i++) {
    const w = await db().selectFrom("studio_ai_works").selectAll().where("id", "=", workId).executeTakeFirstOrThrow();
    if (w.state !== "running") return w;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error("still running");
}
const sent = (n: number) => JSON.parse(String((fetch.mock.calls[n] as unknown as [string, RequestInit])[1].body)) as { prompt: string; aspect_ratio: string; input_references?: { image_url: { url: string } }[] };

describe("what is a picture", () => {
  it("hero, banner, social and product images are Pantara AI's pictures; a photo shoot stays the market's, posters and logos stay drawings", () => {
    for (const t of ["Hero image for the website", "Instagram post images", "Social media posts for the opening", "Product render of the cup", "Banner image for the shop"]) expect(aiMode("DS", t)).toBe("full");
    for (const t of ["Product photography", "Photo shoot of the menu", "Print product images on packaging", "Shoot lifestyle shots in studio", "Install hero images on shopfront", "Print social media posts", "Image rights licensing", "Optimise images for SEO"]) expect(isPhotoTitle(t)).toBe(false);
    const form = (title: string) => formOf(aiRowOf([row(1, title)], 1)!);
    expect(["Hero image for the cafe", "Instagram post", "Lifestyle shot of the bar", "Pictures of the menu"].map(form)).toEqual(["photo", "photo", "photo", "photo"]);
    expect(["Poster for the opening", "Logo for the cafe", "Icon set", "Social media content calendar"].map(form)).toEqual(["visual", "visual", "visual", "text"]);
    expect(["First social posts for launch", "Social media graphics for launch"].map(form)).toEqual(["text", "photo"]); // posts are words; graphics are pictures (live check 2026-11-26)
    expect(formOf(aiRowOf([{ ...row(1, "Hero image for Ember & Oat website"), ai: { can: true, kind: "website", what: null } }], 1)!)).toBe("photo");
    expect(formOf(aiRowOf([{ ...row(1, "Website for Ember & Oat with a hero image"), ai: { can: true, kind: "website", what: null } }], 1)!)).toBe("site");
    expect(formOf(aiRowOf([{ ...row(1, "Launch campaign"), ai: { can: true, kind: "marketing plan", what: "instagram posts and a blog post with images" } }], 1)!)).toBe("text");
    expect([aspectOf("Hero image"), aspectOf("Instagram post"), aspectOf("Product render")]).toEqual(["16:9", "4:5", "1:1"]);
  });
});

describe("a picture piece", () => {
  it("is priced standard with no model asked, made in the brand's colours, and kept as the company's file", async () => {
    const s = await setUp();
    await db().insertInto("studio_ai_works").values({ id: uuidv7(), company_id: s.co.id, person_id: s.p.id, plan_id: s.id, seq: 9, kind: "visual", title: "Bean & Co mark", svg: "<svg/>", state: "done", meta: JSON.stringify({ name: "Bean & Co", palette: [{ name: "Roast", hex: "#6b3e26" }] }), finished_at: new Date() }).execute();
    const q = await quoteAiWork({ planId: s.id, seq: 1 }, { actor: s.actor });
    expect(q).toMatchObject({ ok: true, shows: { state: "quoted", size: "standard", credits: 10, delivers: "A picture made for Hero image for the cafe website, 1K, PNG, to download" } });
    expect(fetch).not.toHaveBeenCalled();
    const run = await runAiWork({ quoteId: (q as { shows: { quoteId: string } }).shows.quoteId }, { actor: s.actor });
    const w = await settled((run as { shows: { workId: string } }).shows.workId);
    expect(w).toMatchObject({ state: "done", kind: "photo", body: "A picture made for Hero image for the cafe website." });
    const f = await db().selectFrom("files").selectAll().where("id", "=", w.picture_id!).executeTakeFirstOrThrow();
    expect(f).toMatchObject({ kind: "ai_picture", owner_company_id: s.co.id, owner_person_id: s.p.id, mime: "image/png" });
    const body = sent(0);
    expect(body.aspect_ratio).toBe("16:9");
    expect(body.prompt).toContain("#6b3e26");
    expect(body.prompt).toContain("Bean & Co");
    expect(body.prompt).toContain("No text, letters or logos");
    expect(await s.ledger()).toEqual([{ delta: -10, reason: "spend:ai_work_std" }]);

    const live = await workLive(w.id, s.co.id, true);
    expect(live).toMatchObject({ form: "picture", preview: `/f/${w.picture_id}`, draft: null });
    const pic = await pictureFile(w.id, s.co.id);
    expect(pic).toMatchObject({ name: "hero-image-for-the-cafe-website-v1.png", type: "image/png" });
    expect(sniffMime(pic!.body)).toBe("image/png");
    const other = await makeCompany((await makePerson()).id);
    expect(await pictureFile(w.id, other.id)).toBeNull();
    expect(await workLive(w.id, other.id)).toBeNull();
  });

  it("a logo's live data carries its other directions, sanitised and capped (owner 2026-12-03)", async () => {
    const s = await setUp("Logo");
    const mk = (c: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="${c}"/></svg>`;
    const id = uuidv7();
    const meta = { name: "Bean", working: false, palette: [], concepts: [mk("#0f0"), "<svg><script>x</script></svg>", mk("#00f")] };
    await db().insertInto("studio_ai_works").values({ id, company_id: s.co.id, person_id: s.p.id, plan_id: s.id, seq: 1, kind: "visual", title: "Logo", body: "", svg: mk("#f00"), meta: JSON.stringify(meta), state: "done", credits: 0, version: 1, finished_at: new Date() }).execute();
    const live = await workLive(id, s.co.id);
    expect(live?.concepts.length).toBeLessThanOrEqual(3);
    expect(live?.concepts).toContain(mk("#0f0"));
    expect(live?.concepts.join("")).not.toContain("script");
  });

  it("a change sends the version before as the picture to edit, with the change as the brief", async () => {
    const s = await setUp("Instagram post for the opening");
    const q = await quoteAiWork({ planId: s.id, seq: 1 }, { actor: s.actor });
    const first = await settled((await runAiWork({ quoteId: (q as { shows: { quoteId: string } }).shows.quoteId }, { actor: s.actor }) as { shows: { workId: string } }).shows.workId);
    const sized = await sizeAiChange({ workId: first.id, ask: "Make the light warmer" }, { actor: s.actor });
    const ran = await changeAiWork({ quoteId: (sized as { shows: { quoteId: string } }).shows.quoteId }, { actor: s.actor });
    const next = await settled((ran as { shows: { workId: string } }).shows.workId);
    expect(next).toMatchObject({ state: "done", version: 2, kind: "photo" });
    expect(next.picture_id).not.toBe(first.picture_id);
    const body = sent(1);
    expect(body.prompt).toMatch(/^Edit this picture: Make the light warmer/);
    expect(body.aspect_ratio).toBe("4:5");
    expect(body.input_references?.[0]?.image_url.url).toMatch(/^data:image\/png;base64,/);
  });

  it("a refusal fails in words and gives the credits back", async () => {
    fetch.mockImplementation(async () => new Response(JSON.stringify({ error: { message: "Blocked by the provider's safety filter" } }), { status: 400 }));
    const s = await setUp();
    const q = await quoteAiWork({ planId: s.id, seq: 1 }, { actor: s.actor });
    const w = await settled((await runAiWork({ quoteId: (q as { shows: { quoteId: string } }).shows.quoteId }, { actor: s.actor }) as { shows: { workId: string } }).shows.workId);
    expect(w).toMatchObject({ state: "failed", picture_id: null });
    expect(w.error).toMatch(/^Pantara AI cannot make this picture: .*; your credits are back\.$/);
    expect(await s.ledger()).toEqual([{ delta: -10, reason: "spend:ai_work_std" }, { delta: 10, reason: "refund:ai_work_std" }]);
  });
});
