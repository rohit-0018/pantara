// @spec owner 2026-12-05: one download menu, edit a document piece
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DownloadMenu, downloadChoices } from "../ui/DownloadMenu";

const d = "/studio/p/ai/w1/download";
const at = (o: Partial<Parameters<typeof downloadChoices>[0]>) => ({ form: "text" as const, file: null, download: d, excerpt: "Some text", ...o });

describe("one Download for a made piece (owner 2026-12-05)", () => {
  it("lists only what the route serves: the piece's own form first, then its text", () => {
    expect(downloadChoices(at({ file: "pptx" }))).toEqual([{ name: "PowerPoint", ext: ".pptx", to: d }, { name: "Text", ext: ".md", to: `${d}?as=md` }]);
    expect(downloadChoices(at({ file: "docx" })).map((c) => c.name)).toEqual(["Word", "Text"]);
    expect(downloadChoices(at({ form: "site" })).map((c) => c.ext)).toEqual([".html", ".md"]);
    expect(downloadChoices(at({ form: "visual" })).map((c) => c.ext)).toEqual([".svg", ".md"]);
    expect(downloadChoices(at({ form: "picture" }))).toEqual([{ name: "Picture", ext: "", to: d }]);
    expect(downloadChoices(at({}))).toEqual([{ name: "Text", ext: ".md", to: d }]);
    expect(downloadChoices(at({ form: "site", excerpt: null }))).toHaveLength(1);
  });
  it("downloads straight away when there is one format", () => {
    const h = renderToStaticMarkup(<DownloadMenu w={at({})} />);
    expect(h).toContain(`href="${d}"`);
    expect(h).toContain('aria-label="Download Text (.md)"');
    expect(h).toContain("download");
    expect(h).not.toContain("aria-haspopup");
  });
  it("opens a labelled menu when there are several, closed until pressed", () => {
    const h = renderToStaticMarkup(<DownloadMenu w={at({ file: "docx" })} />);
    expect(h).toMatch(/<button[^>]*aria-label="Download"[^>]*aria-haspopup="menu"[^>]*aria-expanded="false"/);
    expect(h).not.toContain('role="menu"');
  });
});
