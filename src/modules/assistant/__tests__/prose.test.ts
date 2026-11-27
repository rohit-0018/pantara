import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { blocks, Prose } from "../ui/Prose";

describe("an answer's text on the page", () => {
  it("paragraphs, lists, bold and a pipe table are read as such; a heading is its own block", () => {
    // SPEC §The assistant · 1 (answers people can read); design/21: no raw markdown on a screen
    const b = blocks("## Owed\nYou are owed **£950**.\n\n- J-1 from Kestrel\n- J-2 from Kestrel\n\n1. first\n2. second\n\n| Component | Points |\n|---|---|\n| identity | 20 |\n| delivery | 11 |");
    expect(b).toEqual([
      { kind: "h", level: 2, text: "Owed" },
      { kind: "p", lines: ["You are owed **£950**."] },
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

describe("links, italics, quotes and colours in an answer (live Studio 2026-11-23)", () => {
  const html = (text: string) => renderToStaticMarkup(createElement(Prose, { text }));
  it("draws them instead of showing the marks", () => {
    const h = html("*Working name, to check.*\n\n> Memes. Zoomies.\n> One very good boy.\n\nSee the [case study](https://example.com/a?b=1) · accent #dfff4f");
    expect(h).toContain("<em>Working name, to check.</em>");
    expect(h).toContain("<blockquote");
    expect(h).toContain("Memes. Zoomies.<br/>One very good boy.");
    expect(h).toContain('href="https://example.com/a?b=1" target="_blank" rel="noopener noreferrer"');
    expect(h).toContain(">case study</a>");
    expect(h).toContain("background:#dfff4f");
    expect(h).toContain("#DFFF4F");
    expect(h).not.toContain("](");
    expect(h).not.toContain("&gt; Memes");
  });
  it("a link labelled as one site but going to another shows where it goes", () => {
    expect(html("[pantara.com/billing](https://evil.example/pay)")).toContain("(evil.example)");
    expect(html("[case study](https://off-office.co/p)")).not.toContain("(off-office.co)");
    expect(html("[off-office.co](https://www.off-office.co/p)")).not.toContain("(off-office.co)");
  });
  it("only http(s) links become links; a lone asterisk stays as typed", () => {
    const h = html("[x](javascript:alert(1)) and 2 * 3 * 4");
    expect(h).not.toContain("<a");
    expect(h).toContain("2 * 3 * 4");
    expect(html("2*3 and 4*5")).not.toContain("<em>"); // a product, not italics (review 2026-11-23)
    for (const bad of ["[x](data:text/html,hi)", "[x](vbscript:msgbox(1))"]) expect(html(bad)).not.toContain("<a");
  });
  it("a quote in a link's address never breaks out of href", () => {
    const h = html('[x](https://a.test/"onmouseover=1)');
    expect(h).not.toMatch(/\sonmouseover=/);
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

  it("reads callouts, rules, nested and numbered lists, a code block's language, and links of every kind (user 2026-11-26)", () => {
    expect(blocks("> [!WARNING] Rents are asking prices.\n> Check with the agent.\n\n---\n\n3. third\n4. fourth\n  - a detail\n\n```ts\nconst a = 1;\n```")).toEqual([
      { kind: "callout", tone: "warning", lines: ["Rents are asking prices.", "Check with the agent."] },
      { kind: "hr" },
      { kind: "ol", items: ["third", "fourth"], start: 3, nest: { 1: { kind: "ul", items: ["a detail"] } } },
      { kind: "code", text: "const a = 1;", lang: "ts" },
    ]);
    const html = renderToStaticMarkup(createElement(Prose, { text: "See https://www.rightmove.co.uk/commercial, [your jobs](/jobs) and ![plan](https://x.test/p.png). Not [this](//evil.test)." }));
    expect(html).toContain('href="https://www.rightmove.co.uk/commercial"');
    expect(html).toContain('href="/jobs"');
    expect(html).not.toMatch(/href="\/jobs"[^>]*target/);
    expect(html).toContain('href="https://x.test/p.png"');
    expect(html).not.toContain("<img");
    expect(html).not.toContain('href="//evil.test"');
    const sneaky = renderToStaticMarkup(createElement(Prose, { text: "[home](/\\evil.test) and [x](/a\\b)" }));
    expect(sneaky).not.toContain("<a");
    expect(renderToStaticMarkup(createElement(Prose, { text: "```py\nprint(1)\n```" }))).toContain("Copy");
  });
});
