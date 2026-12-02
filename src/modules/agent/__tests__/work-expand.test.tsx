// Client chat 2026-12-02 (Kirill): a finished piece opens over the chat; a message typed mid-reply waits for it.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { WorkLive } from "@/modules/studio/ai-queries";

vi.mock("../ui/useWorkLive", () => ({ useWorkLive: () => ({ w: null, gone: false, now: 0 }), Progress: () => null, OPEN_WORK: "pantara:open-work" }));
import { WorkExpand } from "../ui/WorkExpand";

const base: WorkLive = { id: "w1", title: "Landing", state: "done", form: "site", href: "/studio/p", preview: "/studio/p/ai/w1/preview", download: "/studio/p/ai/w1/download", excerpt: null, svg: null, error: null, startedAt: "2026-12-02T00:00:00Z", typical: null, versions: [], file: null, draft: null };
const html = (w: Partial<WorkLive>) => renderToStaticMarkup(<WorkExpand w={{ ...base, ...w }} onClose={() => {}} onBeside={() => {}} onChange={() => {}} />);

describe("a piece expanded in the chat (client chat 2026-12-02)", () => {
  it("shows a site in the same sandboxed frame as AiSite, never loosened", () => {
    const h = html({});
    expect(h).toContain('sandbox="allow-scripts"');
    expect(h).toContain('src="/studio/p/ai/w1/preview"');
    expect(h).not.toMatch(/allow-(same-origin|top|popups|forms|modals)/);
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

describe("a typed message sent while a reply streams (client chat 2026-12-02)", () => {
  const src = readFileSync(path.resolve(__dirname, "../ui/StudioChat.tsx"), "utf8");
  it("queues in submit instead of being dropped, and Stop and the remove button clear it", () => {
    expect(src).toMatch(/const submit = \(\) => \{[\s\S]*?if \(busy \|\| sending\.current\) \{[\s\S]*?queue\.current = q; setQueued\(q\)/);
    expect(src).toMatch(/const halt = \(\) => \{[^\n]*queue\.current = null; setQueued\(null\); if \(typed\) fillBox\(typed\)/);
    expect(src).toContain("Remove the queued message");
  });
});
