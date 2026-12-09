// Client chat 2026-12-02 (Kirill): a finished piece opens over the chat; a message typed mid-reply waits for it.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { WorkLive } from "@/modules/studio/ai-queries";

vi.mock("../ui/useWorkLive", () => ({ useWorkLive: () => ({ w: null, gone: false, now: 0 }), Progress: () => null, OPEN_WORK: "pantara:open-work" }));
import { WorkExpand } from "../ui/WorkExpand";
import { DirectionTiles } from "../ui/WorkDirections";

const base: WorkLive = { id: "w1", root: "w1", planId: "p", seq: 1, ask: null, title: "Landing", state: "done", form: "site", href: "/studio/p", project: null, preview: "/studio/p/ai/w1/preview", download: "/studio/p/ai/w1/download", excerpt: null, svg: null, concepts: [], error: null, startedAt: "2026-12-02T00:00:00Z", typical: null, versions: [], file: null, draft: null };
const html = (w: Partial<WorkLive>) => renderToStaticMarkup(<WorkExpand w={{ ...base, ...w }} onClose={() => {}} onBeside={() => {}} onChange={() => {}} />);

describe("a piece expanded in the chat (client chat 2026-12-02)", () => {
  it("shows a site live, animated, in a sandbox that allows scripts and a click to the mail app, nothing else (owner 2026-12-03)", () => {
    const h = html({});
    expect(h).toContain('sandbox="allow-scripts allow-top-navigation-to-custom-protocols allow-top-navigation-by-user-activation"');
    expect(h).toContain('src="/studio/p/ai/w1/preview"');
    expect(h).not.toMatch(/allow-same-origin|allow-popups|allow-forms/);
  });
  it("keeps the site in the window: no new-tab link, it is already live there (owner 2026-12-03)", () => {
    expect(html({})).not.toMatch(/target="_blank"|new tab/);
  });
  it("opened from the panel beside the chat, it offers no way back beside it", () => {
    expect(renderToStaticMarkup(<WorkExpand w={base} onClose={() => {}} onChange={() => {}} />)).not.toContain("Open beside the chat");
    expect(html({})).toContain("Open beside the chat");
  });
  it("shows a picture large, a drawing in its three versions, a text in full", () => {
    expect(html({ form: "picture", preview: "/f/abc" })).toContain('src="/f/abc"');
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#f00"/></svg>';
    const v = html({ form: "visual", svg });
    ["colour", "black and white", "on dark"].forEach((l) => expect(v).toContain(`Landing, ${l}`));
    expect(html({ form: "text", excerpt: "Whole text here" })).toContain("Whole text here");
  });
  it("keeps Open beside the chat, Change it and Download, and labels the dialog", () => {
    const h = html({});
    expect(h).toContain("Open beside the chat");
    expect(h).toContain("Change it");
    expect(h).toContain('href="/studio/p/ai/w1/download"');
    expect(h).toContain('aria-label="Landing"');
  });
});

describe("a logo made in several directions (owner 2026-12-03)", () => {
  const mk = (c: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="${c}"/></svg>`;
  const logo = { form: "visual" as const, svg: mk("#f00"), concepts: [mk("#0f0"), mk("#00f")] };
  it("shows every direction as a tile in the chat card, the first marked in use", () => {
    const h = renderToStaticMarkup(<DirectionTiles w={{ ...base, ...logo }} />);
    [1, 2, 3].forEach((n) => expect(h).toContain(`Direction ${n}`));
    expect(h).not.toContain("Direction 4");
    expect(h).toContain("in use");
  });
  it("expands to each direction in its three versions, with Use this one on the others", () => {
    const h = html(logo);
    [1, 2, 3].forEach((n) => ["colour", "black and white", "on dark"].forEach((l) => expect(h).toContain(`Landing, direction ${n}, ${l}`)));
    expect(h.match(/Use this one/g)).toHaveLength(2);
  });
  it("keeps today's three versions for one direction", () => {
    expect(html({ form: "visual", svg: logo.svg })).toContain("Landing, colour");
  });
});

describe("a typed message sent while a reply streams (client chat 2026-12-02)", () => {
  const src = readFileSync(path.resolve(__dirname, "../ui/StudioChat.tsx"), "utf8");
  it("queues in submit instead of being dropped, and Stop and the remove button clear it", () => {
    expect(src).toMatch(/const submit = \(\) => \{[\s\S]*?if \(busy \|\| sending\.current\) \{[\s\S]*?queue\.current = q; setQueued\(q\)/);
    expect(src).toMatch(/const halt = \(\) => \{[^\n]*queue\.current = null; setQueued\(null\); if \(typed\) fillBox\(typed\)/);
    expect(src).toContain("Remove the queued message");
  });
});
