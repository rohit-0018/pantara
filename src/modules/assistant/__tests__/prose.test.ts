import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { blocks, Prose } from "../ui/Prose";

describe("an answer's text on the page", () => {
  it("paragraphs, lists, bold and a pipe table are read as such; headings lose their hashes", () => {
    // SPEC §The assistant · 1 (answers people can read); design/21: no raw markdown on a screen
    const b = blocks("## Owed\nYou are owed **£950**.\n\n- J-1 from Kestrel\n- J-2 from Kestrel\n\n1. first\n2. second\n\n| Component | Points |\n|---|---|\n| identity | 20 |\n| delivery | 11 |");
    expect(b).toEqual([
      { kind: "p", lines: ["**Owed**", "You are owed **£950**."] },
      { kind: "ul", items: ["J-1 from Kestrel", "J-2 from Kestrel"] },
      { kind: "ol", items: ["first", "second"] },
      { kind: "table", head: ["Component", "Points"], rows: [["identity", "20"], ["delivery", "11"]] },
    ]);
    const html = renderToStaticMarkup(createElement(Prose, { text: "You are owed **£950**.\n\n| A | B |\n|---|---|\n| 1 | 2 |" }));
    expect(html).toContain("<b>£950</b>");
    expect(html).toContain("<table");
    expect(html).not.toContain("**");
  });

  it("nothing in the text becomes markup: tags arrive escaped, a lone pipe or asterisk stays as typed", () => {
    const html = renderToStaticMarkup(createElement(Prose, { text: "<img src=x onerror=alert(1)> **<script>x</script>** a | b * c" }));
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script");
    expect(html).toContain("&lt;img");
    expect(html).toContain("a | b * c");
  });
});

describe("reading help in an answer", () => {
  const html = (text: string, p: { lead?: boolean; fold?: number } = {}) => renderToStaticMarkup(createElement(Prose, { text, ...p }));
  it("picks out amounts, job codes and dates, and leads with the first paragraph", () => {
    const h = html("J-FEAAABS holds 500 USDC, paid 16 Oct 2026 (£1,200.50).\n\nMore.", { lead: true });
    expect(h).toContain('font-mono text-[0.92em] font-medium text-ink-2 whitespace-nowrap">J-FEAAABS');
    expect(h).toContain('whitespace-nowrap">500 USDC<');
    expect(h).toContain('whitespace-nowrap">16 Oct 2026<');
    expect(h).toContain('whitespace-nowrap">£1,200.50<');
    expect(h).toContain("text-[16px]");
  });
  it("folds a long reply behind Show more", () => {
    const long = Array.from({ length: 8 }, (_, i) => `Para ${i}`).join("\n\n");
    const h = html(long, { fold: 6 });
    expect(h).toContain("Para 5"); expect(h).not.toContain("Para 6"); expect(h).toContain("Show more");
    expect(html(long)).toContain("Para 7");
  });
  it("keeps a fenced block as typed text, markup included (QA 2026-11-14)", () => {
    expect(blocks("Run it:\n```\n<b>npm</b> test\n  --watch\n```\nDone.")).toEqual([{ kind: "p", lines: ["Run it:"] }, { kind: "code", text: "<b>npm</b> test\n  --watch" }, { kind: "p", lines: ["Done."] }]);
  });
});
