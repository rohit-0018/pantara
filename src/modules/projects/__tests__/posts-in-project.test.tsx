// @spec client call 2026-12-07 · completion checks for posts: a social-content piece opened on its project page (where a finished project
// piece lives) shows the same "Ready to post" list as the piece's own page.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const live = vi.hoisted(() => ({ w: null as unknown }));
vi.mock("@/modules/agent/ui/useWorkLive", () => ({ useWorkLive: () => ({ w: live.w, gone: false }) }));
vi.mock("@/app/_actions/studio-ai", () => ({}));
const { WorkResult } = await import("../ui/WorkResult");

const piece = (excerpt: string, form = "text") => ({ id: "w1", root: "w1", planId: "p1", seq: 1, ask: null, title: "Posts", state: "done", form, excerpt, svg: null, concepts: [], error: null, startedAt: "", typical: null, download: "/d", preview: null, file: null, versions: [], draft: null });

describe("posts opened on the project page", () => {
  it("a piece with posts shows Ready to post with each post; one without shows nothing more", () => {
    live.w = piece("Plan.\n\n### Post 1 · X\nWe open Monday.\n\n### Post 2 · Instagram\nBook at [link].");
    const html = renderToStaticMarkup(<WorkResult workId="w1" title="Posts" />);
    expect(html).toContain(">Ready to post</h2>");
    expect(html).toContain("1 of 2 posts ready to publish; 1 needs a fix first.");
    expect(html).toContain("A placeholder is left in: &quot;[link]&quot;.");
    live.w = piece("A research report with no posts.");
    expect(renderToStaticMarkup(<WorkResult workId="w1" title="Report" />)).not.toContain("Ready to post");
  });
});
