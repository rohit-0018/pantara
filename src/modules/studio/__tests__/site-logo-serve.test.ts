// owner 2026-12-03: a website takes its brand's current logo and today's kit when served, shared or downloaded, never what was baked in.
import { describe, it, expect, vi } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { sanitiseHtml } from "@/core/engine/html";
import { svgDataUrl } from "@/core/engine/svg";
import { withKit, SITE_KIT } from "@/core/engine/site-craft";
import { logoSlot, LOGO_SLOT, withLogo } from "@/core/engine/site-runtime";
import { onPage } from "../svg-edit";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

const who = vi.hoisted(() => ({ companyId: "" }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => ({ companyId: who.companyId }) }));
const { GET: preview } = await import("@/app/(member)/studio/[id]/ai/[workId]/preview/route");
const { GET: download } = await import("@/app/(member)/studio/[id]/ai/[workId]/download/route");
const { GET: shared } = await import("@/app/(public)/p/[handle]/[id]/site/route");

const svg = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="30" cy="30" r="12" fill="${fill}"/><rect x="50" y="50" width="${parseInt(fill.slice(1, 3), 16)}" height="20" fill="${fill}"/></svg>`;
const url = (fill: string) => svgDataUrl(onPage(svg(fill)));
const PAGE = `<!doctype html><html><head><style>.k-page{color:red}</style></head><body><div class="k-page"><nav class="k-nav"><a class="k-nav-brand" href="#top"><img src="{{logo}}" alt="Ember"></a></nav><header class="k-film"><span class="k-film-mark"><img src="{{logo}}" alt=""></span><h1>Ember</h1></header></div></body></html>`;

let made = 0;
async function setUp(html: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name: "Ember Co" });
  await db().updateTable("companies").set({ state: "active" }).where("id", "=", co.id).execute();
  const plan = uuidv7(), site = uuidv7(), share = site.replace(/-/g, "").slice(-12);
  await db().insertInto("studio_plans").values({ id: plan, company_id: co.id, person_id: p.id, objective: "A bakery website", state: "draft", rows: "[]" }).execute();
  const drawing = async (fill: string, plan_: string = plan, company = co.id, person = p.id) => db().insertInto("studio_ai_works").values({ id: uuidv7(), company_id: company, person_id: person, plan_id: plan_, seq: 1, kind: "visual", title: "Logo", state: "done", credits: 10, svg: svg(fill), meta: { name: "Ember", palette: [] }, created_at: new Date(Date.now() + ++made * 1000) } as never).execute();
  await drawing("#111111");
  await db().insertInto("studio_ai_works").values({ id: site, company_id: co.id, person_id: p.id, plan_id: plan, seq: 2, kind: "site", title: "Ember website", state: "done", credits: 25, body: "# Site", html, share_id: share, shared_at: new Date() } as never).execute();
  who.companyId = co.id;
  const handle = (await db().selectFrom("companies").select("handle").where("id", "=", co.id).executeTakeFirstOrThrow()).handle;
  const serve = async (q = "") => (await preview(new Request(`http://x/${q}`), { params: Promise.resolve({ id: plan, workId: site }) })).text();
  return { co, p, plan, site, handle, share, drawing, serve };
}

describe("a website's logo and kit at serve (owner 2026-12-03)", () => {
  it("a light bar gets the logo in its own colours beside the dark bar's lifted one, row or stacked (owner 2026-12-03: Petal Post's petal went black)", () => {
    const nav = `<nav class="k-nav"><a class="k-nav-brand" href="#top"><img src="{{logo}}" alt="Petal Post"></a></nav>`;
    const row = withLogo(nav, "data:image/svg+xml;base64,TE9HTw==", { src: "data:dark", name: "Petal Post", named: true, light: "data:own" })!;
    expect(row).toContain('<img class="k-brand-row" src="data:dark" alt="Petal Post"><img class="k-brand-row k-brand-light" src="data:own" alt="">');
    const stacked = withLogo(nav, "data:image/svg+xml;base64,TE9HTw==", { src: "data:dark", name: "Petal Post", named: false, light: "data:own" })!;
    expect(stacked).toMatch(/src="data:dark"[^>]*><img class="k-brand-light" src="data:own" alt="">/);
    expect(withLogo(nav, "data:image/svg+xml;base64,TE9HTw==", { src: "data:dark", name: "Petal Post", named: true })).not.toContain("k-brand-light");
  });
  it("stores the logo as a slot the sanitiser keeps, and a redrawn logo shows on the made site's next serve, live and still", async () => {
    const stored = withKit(sanitiseHtml(logoSlot(PAGE)))!;
    expect(stored).toContain(LOGO_SLOT);
    const s = await setUp(stored);
    const first = await s.serve();
    expect(first).toContain(url("#111111"));
    expect(first).not.toContain(LOGO_SLOT);
    expect(first).toContain("<span>Ember</span>"); // a stacked mark in the bar keeps the name in words
    await s.drawing("#222222");
    for (const page of [await s.serve(), await s.serve("?still=1")]) {
      expect(page).toContain(url("#222222"));
      expect(page).not.toContain(url("#111111"));
    }
  });

  it("refreshes an old page's kit and swaps its baked logo for the current one; with no logo it is left as it was", async () => {
    const old = sanitiseHtml(PAGE.replaceAll("{{logo}}", url("#999999")).replace("<style>", "<style>/*k:v1*/.old-kit{}/*k*/"))!;
    const s = await setUp(old);
    const page = await s.serve();
    expect(page).toContain(SITE_KIT);
    expect(page).not.toContain(".old-kit");
    expect(page).not.toContain(url("#999999"));
    expect(page.split(url("#111111")).length - 1).toBe(2); // the bar's mark and the opening's logo
    await db().deleteFrom("studio_ai_works").where("company_id", "=", s.co.id).where("kind", "=", "visual").execute();
    expect(await s.serve()).toContain(url("#999999"));
  });

  it("serves a share with the sharing company's logo only, a short cache and an ETag", async () => {
    const s = await setUp(withKit(sanitiseHtml(logoSlot(PAGE)))!);
    const p2 = await makePerson(); const other = await makeCompany(p2.id, { name: "Other Co" });
    const plan2 = uuidv7();
    await db().insertInto("studio_plans").values({ id: plan2, company_id: other.id, person_id: p2.id, objective: "Another site", state: "draft", rows: "[]" }).execute();
    await s.drawing("#333333", plan2, other.id, p2.id);
    const r = await shared(new Request("http://x"), { params: Promise.resolve({ handle: s.handle, id: s.share }) });
    const page = await r.text();
    expect(page).toContain(url("#111111"));
    expect(page).not.toContain(url("#333333"));
    expect(r.headers.get("cache-control")).toContain("s-maxage=60");
    const etag = r.headers.get("etag")!;
    expect(etag).toMatch(/^"[\w-]+"$/);
    const again = await shared(new Request("http://x", { headers: { "if-none-match": etag } }), { params: Promise.resolve({ handle: s.handle, id: s.share }) });
    expect(again.status).toBe(304);
  });

  it("downloads the page with the current logo", async () => {
    const s = await setUp(withKit(sanitiseHtml(logoSlot(PAGE)))!);
    await s.drawing("#444444");
    const r = await download(new Request("http://x/?as=html"), { params: Promise.resolve({ id: s.plan, workId: s.site }) });
    const body = await r.text();
    expect(body).toContain(url("#444444"));
    expect(body).not.toContain(LOGO_SLOT);
  });

  it("a website in a chat with another business's logo keeps its own (owner 2026-12-03: Thistle & Steep's site took Wick & Wax's)", async () => {
    // @spec owner 2026-12-03 · "my sister is starting a candle shop … make a logo for her shop too"
    const p = await makePerson(); const co = await makeCompany(p.id);
    // plans made in one millisecond have no id order; real plans never are (CI flake 2026-12-14)
    const plan = async (objective: string) => { const id = uuidv7(Date.now() + ++made); await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective, state: "draft", path: "piece", rows: "[]" }).execute(); return id; };
    const logo = async (planId: string, name: string) => db().insertInto("studio_ai_works").values({ id: uuidv7(), company_id: co.id, person_id: p.id, plan_id: planId, seq: 1, kind: "visual", title: "Logo", state: "done", credits: 10, svg: svg("#222222"), meta: { name, palette: [] }, created_at: new Date(Date.now() + ++made * 1000) } as never).execute();
    const teaLogo = await plan("Thistle & Steep logo"), teaSite = await plan("One-page Thistle & Steep website"), candle = await plan("Wick & Wax logo"), plain = await plan("A one-page website for the shop");
    await logo(teaLogo, "Thistle & Steep"); await logo(candle, "Wick & Wax");
    await db().insertInto("assistant_threads").values({ id: uuidv7(), company_id: co.id, person_id: p.id, title: "t", screen: "/studio", surface: "studio", plan_ids: [teaLogo, teaSite, candle, plain] }).execute();
    const { siteLogo } = await import("../ai-queries");
    expect((await siteLogo(teaSite, co.id))?.name).toBe("Thistle & Steep");
    expect((await siteLogo(candle, co.id))?.name).toBe("Wick & Wax"); // its own drawing first
    expect((await siteLogo(plain, co.id))?.name).toBe("Wick & Wax"); // a brief naming no one takes the newest drawn before it
  });
});
