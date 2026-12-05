// Rohit 2026-12-02: JavaScript only on the client; the one runtime is added at serve and download, allowed by its hash.
import { describe, it, expect, vi } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { sanitiseHtml, PREVIEW_CSP } from "../html";
import { SITE_RUNTIME, RUNTIME_HASH, withRuntime } from "../site-runtime";
import { downloadOf } from "@/modules/studio/ai-download";
import { draftOf } from "@/modules/studio/ai-queries";
import { SITE_SANDBOX } from "../sandbox";

const stored = sanitiseHtml(`<style>.a{color:red}</style><main><h1>Hi</h1><p>x</p></main>`)!;
const WORK = "01a236e1-628a-76d3-af9e-cc437db9bd93", PLAN = "01a236d8-2ddc-78a3-933e-3ba2a63cda51";
const scripts = (h: string) => h.match(/<script\b/g)?.length ?? 0;

vi.mock("@/core/session", () => ({ viewer: async () => ({ companyId: "c1" }) }));
vi.mock("@/modules/studio/ai-queries", async (orig) => ({
  ...(await orig<typeof import("@/modules/studio/ai-queries")>()),
  aiWorkById: async () => ({ plan_id: PLAN, html: stored }),
  sharedWork: async () => ({ html: stored }),
  siteLogo: async () => null,
}));

describe("the runtime's hash", () => {
  const bytes = `<script>${SITE_RUNTIME}</script>`;
  const hash = `'sha256-${createHash("sha256").update(readFileSync("src/core/engine/site-runtime/runtime.js", "utf8"), "utf8").digest("base64")}'`;
  it("is the sha256 of the exact injected bytes, in the header and in the meta", () => {
    const out = withRuntime(stored);
    expect(RUNTIME_HASH).toBe(hash);
    expect(out).toContain(bytes);
    expect(SITE_RUNTIME).not.toMatch(/<\/script/i);
    expect(PREVIEW_CSP).toContain(`script-src ${hash};`);
    expect(out.match(/Content-Security-Policy" content="([^"]*)"/)![1]).toContain(`script-src ${hash};`);
  });
  it("never opens a door: no unsafe-inline, no connect, no form, no frame, images and fonts are data only", () => {
    for (const p of [PREVIEW_CSP, withRuntime(stored).match(/content="([^"]*)"/g)!.at(-1)!]) {
      expect(p).toContain("default-src 'none'");
      expect(p).toContain("connect-src 'none'");
      expect(p).toContain("form-action 'none'");
      expect(p).toContain("img-src data:;");
      expect(p).toContain("font-src data:;");
      expect(p).not.toMatch(/script-src[^;]*(unsafe|strict-dynamic)/);
    }
  });
});

describe("where it is added", () => {
  it("never in the stored page", () => {
    expect(scripts(stored)).toBe(0);
    expect(stored).not.toContain("sha256-");
  });
  it("once in each serve route and in the download", async () => {
    const pv = await import("@/app/(member)/studio/[id]/ai/[workId]/preview/route");
    const sh = await import("@/app/(public)/p/[handle]/[id]/site/route");
    const a = await pv.GET(new Request("http://x/"), { params: Promise.resolve({ id: PLAN, workId: WORK }) });
    const b = await sh.GET(new Request("http://x/"), { params: Promise.resolve({ handle: "acme", id: "AbCdEfGhIjKl" }) });
    for (const r of [a, b]) {
      const t = await r.text();
      expect(scripts(t)).toBe(1);
      expect(t).toContain(`<script>${SITE_RUNTIME}</script>`);
      expect(r.headers.get("content-security-policy")).toBe(PREVIEW_CSP);
    }
    const d = downloadOf({ title: "T", version: 1, html: stored, svg: null, body: null })!;
    expect(scripts(d.body)).toBe(1);
  });
  it("?still=1 serves the finished page with no script, the live page keeps the runtime (owner 2026-12-02)", async () => {
    const pv = await import("@/app/(member)/studio/[id]/ai/[workId]/preview/route");
    const r = await pv.GET(new Request("http://x/?still=1"), { params: Promise.resolve({ id: PLAN, workId: WORK }) });
    const t = await r.text();
    expect(scripts(t)).toBe(0);
    expect(t).toContain("<h1>Hi</h1>");
    expect(t).toContain("animation:none!important");
    expect(r.headers.get("content-security-policy")).toBe(PREVIEW_CSP);
    const live = await pv.GET(new Request("http://x/?still=0"), { params: Promise.resolve({ id: PLAN, workId: WORK }) });
    expect(scripts(await live.text())).toBe(1);
  });
  it("not in a draft", () => {
    const d = draftOf("```html\n<main><h1>Hi</h1></main>\n```", "site")!;
    expect(d).toContain("<h1>Hi</h1>");
    expect(scripts(d)).toBe(0);
  });
});

describe("the sandbox", () => {
  it("lets scripts run and a click open the mail or phone app, nothing else; the chat cards stay still, every one-at-a-time view is live (owner 2026-12-03)", () => {
    expect(PREVIEW_CSP.match(/(?:^|; )sandbox ([^;]*)/)![1]).toBe(SITE_SANDBOX);
    expect(SITE_SANDBOX.split(" ").sort()).toEqual(["allow-scripts", "allow-top-navigation-by-user-activation", "allow-top-navigation-to-custom-protocols"]);
    const framesOf = (f: string) => [...readFileSync(f, "utf8").matchAll(/<iframe[^>]*\ssrc=\{[^>]*>/g)].map((m) => m[0]);
    for (const fr of framesOf("src/modules/agent/ui/WorkPart.tsx")) { expect(fr).toContain('sandbox=""'); expect(fr).toContain("?still=1"); }
    const live = ["src/modules/studio/ui/AiSite.tsx", "src/modules/agent/ui/WorkExpand.tsx", "src/modules/agent/ui/WorkPanel.tsx", "src/modules/projects/ui/WorkResult.tsx", "src/app/(public)/p/[handle]/[id]/page.tsx"];
    for (const f of live) {
      expect(framesOf(f).length, f).toBeGreaterThan(0);
      for (const fr of framesOf(f)) expect(fr, f).toContain("sandbox={SITE_SANDBOX}");
    }
    for (const f of [...live, "src/modules/agent/ui/WorkPart.tsx", "src/core/engine/sandbox.ts"]) expect(readFileSync(f, "utf8"), f).not.toMatch(/allow-(same-origin|popups|forms|modals|top-navigation(?!-by-user-activation|-to-custom-protocols))/);
  });
});

describe("the sanitiser still holds", () => {
  it("keeps name only on form fields", () => {
    const o = sanitiseHtml(`<main><img name="getElementById" alt="a"><form name="querySelector"><input name="q"><select name="s"></select><button name="b">x</button></form></main>`)!;
    expect(o).not.toMatch(/<img[^>]*name=|<form[^>]*name=|<button[^>]*name=/);
    expect(o.match(/<(input|select|textarea)[^>]*name=/g)).toHaveLength(2);
  });
  it("strips model scripts, handlers and javascript: urls, so only the runtime runs", () => {
    const o = withRuntime(sanitiseHtml(`<main><script>alert(1)</script><p onclick="x()" onmouseover="y()">a</p><a href="javascript:alert(1)">b</a><img src="javascript:x" onerror="z()"></main>`)!);
    expect(scripts(o)).toBe(1);
    expect(o.replace(SITE_RUNTIME, "")).not.toMatch(/alert|onclick|onmouseover|onerror|javascript:/);
  });
});

describe("links served (client 2026-12-05)", () => {
  it("drops a lone separator written between two links, so a stacked footer has no dot on its own line", async () => {
    const { servedSite } = await import("../site-runtime");
    const page = sanitiseHtml(`<style>.a{}</style><div class="k-page"><footer class="k-foot"><nav><a href="#a">A</a> · <a href="#b">B</a> | <a href="#c">C</a></nav><p>Tea · scones</p></footer></div>`)!;
    const out = servedSite(page, null, { still: true });
    expect(out).toContain(`<a href="#a">A</a> <a href="#b">B</a> <a href="#c">C</a>`);
    expect(out).toContain("Tea · scones"); // words between words stay
  });
});
