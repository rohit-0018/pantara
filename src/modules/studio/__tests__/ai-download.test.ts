// A Pantara AI result downloads in the form it was made in (client call 2026-11-24, 01:44:00).
import { describe, it, expect } from "vitest";
import { downloadOf, fileStem } from "../ai-download";

describe("downloading a Pantara AI result", () => {
  const w = { title: "Biography text for the site — Café Kiln!", version: 2, html: null, svg: null, body: "Kiln opened in 2026." };
  it("names the file for the title and version, safely", () => {
    expect(fileStem(w.title)).toBe("biography-text-for-the-site-cafe-kiln");
    expect(fileStem("!!!")).toBe("pantara-ai");
  });
  it("gives a site as html, a drawing as svg, text as markdown, or the form asked for when it has it", () => {
    expect(downloadOf(w)).toEqual({ name: "biography-text-for-the-site-cafe-kiln-v2.md", type: "text/markdown; charset=utf-8", body: `# ${w.title}\n\nKiln opened in 2026.\n` });
    expect(downloadOf({ ...w, svg: "<svg/>" })!.name).toMatch(/\.svg$/);
    expect(downloadOf({ ...w, svg: "<svg/>", html: "<p>x</p>" })!.type).toMatch(/^text\/html/);
    expect(downloadOf({ ...w, svg: "<svg/>" }, "md")!.name).toMatch(/\.md$/);
    expect(downloadOf(w, "svg")).toBeNull();
    expect(downloadOf({ ...w, body: "  " })).toBeNull();
  });
});
