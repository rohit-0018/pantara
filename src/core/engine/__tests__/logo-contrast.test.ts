// A website bar's logo against the bar it sits on (owner 2026-12-03: "a dark green logo on a brown header, nothing will be visible").
import { describe, it, expect } from "vitest";
import { parseColour, contrast, reads, oneInk, tokenOf, bestInk, roomFix, inner } from "../logo-contrast";
import { servedSite } from "../site-runtime";
import { barMarks, heroLogo } from "../site-runtime";
import { svgDataUrl } from "../svg";

const url = (svg: string) => svgDataUrl(svg);
const text = (u: string) => Buffer.from(u.split(",")[1]!, "base64").toString("utf8");
const LOGO = (mark: string, accent: string, word: string) => `<svg viewBox="0 0 300 100"><path fill="${mark}" d="M0 0h80v80H0z"/><path fill="${mark}" d="M10 10h20v20H10z"/><path fill="${accent}" d="M20 60h40v8H20z"/><text id="name" x="100" y="60" fill="${word}">Brand</text></svg>`;

describe("a logo in a website's bar", () => {
  it("reads colours as the page writes them, hex and oklch", () => {
    expect(parseColour("#fff")).toEqual([1, 1, 1]);
    expect(parseColour("oklch(62.8% 0.2577 29.23)")!.map((n) => Math.round(n * 100) / 100)).toEqual([1, 0, 0]);
    expect(parseColour("var(--k-ground)")).toBeNull();
    expect(contrast([0, 0, 0], [1, 1, 1])).toBeCloseTo(21, 0);
    expect(tokenOf(":root{--k-ink:var(--k-ground);--k-ink:#112233}", "--k-ink")).toEqual(parseColour("#112233"));
  });

  it("a word colour it cannot read (#abcd survives the SVG sanitiser) is skipped, never a throw on the public site", () => {
    expect(() => reads(LOGO("#000000", "#000000", "#abcd"), [1, 1, 1])).not.toThrow();
    expect(reads(LOGO("#000000", "#000000", "#abcd"), [1, 1, 1])).toBe(true);
  });

  it("a dark green logo on a brown bar turns one ink; a small quiet accent alone keeps the brand's colours", () => {
    const brown = parseColour("#6b4a2f")!;
    expect(reads(LOGO("#1f4d2b", "#1f4d2b", "#1f4d2b"), brown)).toBe(false);
    expect(oneInk(LOGO("#1f4d2b", "#e8a04a", "#1f4d2b"), [1, 1, 1])).not.toMatch(/#1f4d2b|#e8a04a/);
    const light = parseColour("oklch(98.5% .007 20)")!;
    expect(reads(LOGO("#1f4d2b", "#f4c7c3", "#1f4d2b"), light)).toBe(true);
    expect(reads(LOGO("#1f4d2b", "#1f4d2b", "#f4c7c3"), light)).toBe(false); // the name itself too pale
  });

  it("serves each bar a mark that reads on it, the light one always set so no filter turns the colours over", () => {
    const page = (room: string, ground: string) => `<style>:root{--k-ground:${ground};--k-room:${room};--k-ink:#1a1a1a}</style>`;
    const green = LOGO("#1f4d2b", "#1f4d2b", "#1f4d2b");
    const lifted = LOGO("#f5f3ef", "#f5f3ef", "#f5f3ef");
    const fine = barMarks(page("#14201c", "#fbf7f2"), { src: url(lifted), named: true, light: url(green) });
    expect(text(fine.src)).toBe(lifted);
    expect(text(fine.light!)).toBe(green);
    const brownBars = barMarks(page("#6b4a2f", "#8a6a4a"), { src: url(green), named: true });
    expect(text(brownBars.src)).toContain('fill="#ffffff"'); // no page colour reads on that brown: white does
    expect(text(brownBars.light!)).toContain('fill="#1a1a1a"');
    expect(bestInk(parseColour("#14201c")!, parseColour("#fbf7f2")!, parseColour("#1a1a1a")!)).toEqual(parseColour("#fbf7f2"));
    expect(barMarks("<p>no tokens</p>", { src: url(green), named: true })).toEqual({ src: url(green), named: true });
  });

  it("a mark whose cut-out has run into its own colour is rebuilt from the version that keeps them apart (owner 2026-12-05: the C on the dome vanished)", () => {
    // @spec owner 2026-12-05: logo contrast on the website's bar
    const dome = (body: string, c: string, word: string) => `<svg viewBox="0 0 426 124"><g><path d="M4 50 V40 C4 24 16 12 32 12 C48 12 60 24 60 40 V50 Q60 56 54 56 H10 Q4 56 4 50 Z" fill="${body}"/><path d="M43 27 L38 42 L30 30 Z" fill="${c}"/></g><text id="name" x="108" y="70" fill="${word}">Crumb</text></svg>`;
    const washed = dome("#f5f3ef", "#f6ead7", "#f5f3ef"), light = dome("#1b0b02", "#fdf9f6", "#1b0b02");
    expect(inner(washed)).toBeLessThan(1.5); expect(inner(light)).toBeGreaterThan(10);
    const page = `<style>:root{--k-ground:#fdf9f6;--k-room:#1b0b02;--k-ink:#1b0b02}</style>`;
    const got = text(barMarks(page, { src: url(washed), named: true, light: url(light) }).src);
    expect(inner(got)).toBeGreaterThan(3); // the C shows again
    expect(reads(got, parseColour("#1b0b02")!)).toBe(true); // and the mark reads on the dark bar
    expect(text(barMarks(page, { src: url(light), named: true, light: url(light) }).light!)).toBe(light); // a version that already reads is left alone
  });

  it("the opening's logo reads on its dark room and on the accent glow behind it, else one ink (owner 2026-12-03)", () => {
    const page = `<style>:root{--k-ground:#fbf7f2;--k-room:#3a2a1c;--k-ink:#1a1a1a;--k-accent:#e8a04a}</style>`;
    const cream = LOGO("#f5f3ef", "#f5f3ef", "#f5f3ef");
    expect(heroLogo(page, url(cream))).toBe(url(cream));
    const brown = LOGO("#5a3e26", "#5a3e26", "#5a3e26");
    expect(text(heroLogo(page, url(brown)))).toContain('fill="#fbf7f2"');
    expect(heroLogo("<p>no tokens</p>", url(brown))).toBe(url(brown));
  });

  it("a room the page made too light for the kit's light words is darkened until they clear 4.5:1, on every serve (owner 2026-12-03)", () => {
    const page = (room: string, room2 = "#22302b") => `<html><head><style>:root{--k-ground:#fbf7f2;--k-room:${room};--k-room-2:${room2};--k-ink:#1a1a1a}</style></head><body><div class="k-page"><h1>Hi</h1></div></body></html>`;
    expect(roomFix(page("#14201c"))?.css ?? null).toBeNull();
    const fix = roomFix(page("#d9c3a5", "#e6d6c0"))!;
    expect(contrast(parseColour("#fbf7f2")!, fix.room!)).toBeGreaterThanOrEqual(4.5);
    const now = /--k-room:(#[0-9a-f]{6})!important/.exec(fix.css)![1]!;
    expect(contrast(parseColour("#fbf7f2")!, parseColour(now)!)).toBeGreaterThanOrEqual(4.5);
    expect(fix.css).toMatch(/--k-room-2:#[0-9a-f]{6}!important/);
    const served = servedSite(page("#d9c3a5", "#e6d6c0"), null, { still: true });
    expect(served).toContain(fix.css);
    expect(servedSite(page("#14201c"), null, { still: true })).not.toContain(":root,.k-page{--k-room");
  });

  it("a button's words on a mid-tone accent take black or white, whichever reads (audit 2026-12-03)", () => {
    const page = (on: string) => `<style>:root{--k-ground:#fbf7f2;--k-room:#14201c;--k-accent:#d9622b;--k-on-accent:${on}}</style>`;
    expect(roomFix(page("#f6fbfd"))!.css).toContain("--k-on-accent:#000000!important");
    expect(roomFix(page("#1a0f08"))).toBeNull();
  });
});

