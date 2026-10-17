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
