// The Studio's first screen after Kirill's review of 2026-11-27 (through the user): the templates on a reel bent round a drum (ui/Reel) across
// the conversation's full width, the ideas under the box left on Rohit's turning ellipse, every template photo re-cut to the cards' own 4:5 so
// none is cropped, and a card's words on a full-width band of glass.
import { describe, it, expect, vi } from "vitest";
import { GoalPick } from "../ui/GoalPick";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }), usePathname: () => "/studio" }));
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { Reel } from "../ui/Reel";
import { TemplateCards } from "../ui/TemplateCards";
import { TEMPLATE_PHOTOS, photoFile } from "@/modules/studio/ui/templates/photos";

const UI = path.resolve(__dirname, "../ui");
const src = (f: string) => readFileSync(path.join(UI, f), "utf8");
const css = (f: string) => src(f).replace(/\/\*[\s\S]*?\*\//g, "");
/** the body of the innermost `selector { body }` block with exactly this selector */
const rule = (sheet: string, sel: string) => [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((m) => m[1]!.trim() === sel)?.[2] ?? "";

/** A JPEG's size from its frame header (any SOF marker; not DHT, JPG or DAC, which share the range). */
function jpegSize(b: Buffer): { w: number; h: number } | null {
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff || b[i + 1] === 0xff) { i++; continue; }
    const m = b[i + 1]!;
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

describe("the templates' reel (user 2026-11-27: the client \"wants some advanced animation and he wants it bigger\")", () => {
  const items = ["Open a bakery", "Launch an app", "Run validators"];
  const html = renderToStaticMarkup(<Reel items={items} keyOf={(t) => t} label="Templates" card={(t, ghost) => <button type="button" tabIndex={ghost ? -1 : undefined}>{t}</button>} />);

  it("rides three copies of its cards, the middle one real (in the tab order, read out), the two round it for the eye and the pointer", () => {
    expect(html).toMatch(/^<div role="group" aria-label="Templates" class="reel">/);
    const cells = html.split('class="reel-cell"').slice(1).map((s) => ({ ghost: s.startsWith(' aria-hidden="true"'), out: /^<button[^>]*tabindex="-1"/.test(s.slice(s.indexOf("<button"))), name: /<button[^>]*>([^<]+)</.exec(s)?.[1] }));
    expect(cells).toHaveLength(9);
    expect(cells.slice(3, 6)).toEqual(items.map((name) => ({ ghost: false, out: false, name })));
    expect([...cells.slice(0, 3), ...cells.slice(6)].every((c) => c.ghost && c.out)).toBe(true);
  });

  it("bends the belt round a drum in its own 3D space, takes a sideways drag, stops drawing off screen and stands still for reduced motion", () => {
    const r = css("reel.css");
    // every card on screen takes the pointer: the belt's own flat box sat in front of the cards that sink back (user 2026-11-27)
    expect(rule(r, ".reel-belt")).toMatch(/pointer-events: none;/);
    expect(rule(r, ".reel-cell")).toMatch(/pointer-events: auto;/);
    expect(rule(r, ".reel")).toMatch(/perspective: 1100px;/);
    expect(rule(r, ".reel")).toMatch(/touch-action: pan-y;/); // a drag sideways is the reel's, up and down still scrolls the page
    expect(rule(r, ".reel-belt")).toMatch(/transform-style: preserve-3d;/);
    expect(rule(r, ".reel-still")).toMatch(/overflow-x: auto;/);
    // the rise as it shows is on the card, never the cell, whose transform is the drum's (an animation would override it)
    expect(r).toMatch(/\.reel-cell > \* \{ animation: reel-in /);
    const reel = src("Reel.tsx");
    expect(reel).toMatch(/rotateY\(/); expect(reel).toMatch(/translateZ\(/);
    expect(reel).toMatch(/new IntersectionObserver/);
    expect(reel).toMatch(/matchMedia\("\(prefers-reduced-motion: reduce\)"\)/);
    expect(reel).toMatch(/setPointerCapture/);
  });

  it("runs the templates across the conversation's full width; the ideas under the box keep Rohit's turning ellipse", () => {
    // @spec user 2026-11-27 · "can this go full width, just this"; "i never asked you to change this one" (the ideas)
    expect(src("TemplateCards.tsx")).toMatch(/<Reel items=\{belt\} keyOf=\{\(b\) => b\.key\} label="Templates" speed=\{34\}/);
    const chat = src("StudioChat.tsx");
    expect(chat).toMatch(/<div className="@container\/studio min-h-full grid grid-cols-\[minmax\(0,1fr\)\] w-full content-center py-6">\s*\{\/\*[^*]*\*\/\}\s*\{!scoped && <div className="mb-11 min-w-0"><TemplateCards /);
    expect(chat).toMatch(/const ORBIT = 9, TURN_MS = 2800;/);
    expect(chat).not.toMatch(/<Reel /);
  });

  it("finds the card under the pointer itself every frame, so the hover stays on the card a still pointer is over while the belt glides", () => {
    // @spec user 2026-11-27 · "there are some issues when im hovering over the templates marquee, its not hovering animation properly"
    const reel = src("Reel.tsx");
    expect(reel).toMatch(/document\.elementFromPoint\(px, py\)\?\.closest<HTMLElement>\("\.reel-cell"\)/);
    expect(reel).toMatch(/cells\[i\]!\.dataset\.hot = ""/);
    const t = css("templates.css");
    expect(t).toMatch(/\.tpl-media:hover:not\(:disabled\), \.tpl-media:focus-visible, \.reel-cell\[data-hot\] > \.tpl-media \{ box-shadow: 0 0 0 2px/);
    // a running reel's :hover draws nothing on a card the reel has not marked (it may have slid away); a still reel keeps the plain :hover
    expect(t).toMatch(/\.reel:not\(\.reel-still\) \.reel-cell:not\(\[data-hot\]\) > \.tpl-media:hover:not\(:focus-visible\) \{ box-shadow: 0 1px 2px/);
  });
});

describe("the Studio's first screen around the reel (user 2026-11-27)", () => {
  it("every template is the house's orange button hung off the right of the three choices (Checklist 24), under the row's right end when narrow", () => {
    // @spec user 2026-11-27 · "leave it hanging to the right side of the something else, just that button hanging, it should be the typical
    // orange button"; user 2026-12-01 · "templates used to hang on the right side ... revert it back", "it used to be smaller"
    const chat = src("StudioChat.tsx");
    expect(chat).toMatch(/aside=\{!p\.projectHome && \(\s*<ButtonLink href="\/studio\/templates" tone="brand" className=\{TEMPLATES_HANG\}>/);
    expect(chat).toMatch(/"@min-\[1064px\]\/studio:absolute @min-\[1064px\]\/studio:left-\[calc\(100%\+12px\)\] @min-\[1064px\]\/studio:top-1\/2 @min-\[1064px\]\/studio:-translate-y-1\/2"/);
    expect(chat).not.toMatch(/<TemplateCards open=|tpl-cta/);
    const html = renderToStaticMarkup(<GoalPick goal={null} onPick={() => {}} onOther={() => {}} aside={<span data-aside="">Templates</span>} />);
    expect(html).toMatch(/<div class="relative grid gap-2"><div class="grid [^"]*sm:grid-cols-3">.*Something else.*<\/button><\/div><span data-aside="">Templates<\/span><\/div>/);
  });

  it("House's buttons and Made by Pantara AI sit a breath apart in the column", () => {
    // @spec user 2026-11-27 · "give some gap between house and made by pantara ai"
    expect(src("Sidebar.tsx")).toMatch(/<HouseBox [^>]*\/>\s*\{\/\*[^*]*\*\/\}\s*<Link href="\/studio\/made" onClick=\{go\} className="group\/made btn-depth mt-2 /);
  });
});

describe("the template cards (user 2026-11-27: \"apple glass way with text on the image itself\", \"full width, same height\")", () => {
  const html = renderToStaticMarkup(<TemplateCards cards={[{ label: "starter-bakery", title: "Open a bakery", jobs: 12, ai: 3, steps: [] }]} onPick={() => {}} />);

  it("the first screen's reel is the photos, each card's name on the glass over its photo, never on a dark band under it", () => {
    expect(html).toContain('aria-label="Templates" class="reel tpl-reel"');
    expect(html).toContain('class="tpl-media tpl-media-sm"');
    expect(html).toMatch(/<span aria-hidden="true" class="tpl-glass"><span class="tpl-glass-words"><span class="tpl-media-title">Open a bakery<\/span>/);
    expect(html).not.toContain("tpl-media-text");
  });

  it("the glass is a band across the card's whole foot, one height on every card, flat, its words in the body face", () => {
    const t = css("templates.css");
    const glass = rule(t, ".tpl-glass");
    expect(glass).toMatch(/left: 0; right: 0; bottom: 0; height: 80px;/);
    expect(glass).toMatch(/backdrop-filter: blur\(\d+px\)/);
    expect(glass).not.toMatch(/gradient|border-radius/);
    // the reel's smaller card (client 2026-11-30: "cleaner, bolder titles"): one flat dark band, no frosted glass, the name in the display face
    const small = rule(t, ".tpl-media-sm .tpl-glass");
    expect(small).toMatch(/height: 60px;/); expect(small).toMatch(/[^-]backdrop-filter: none;/); expect(small).not.toMatch(/gradient/);
    expect(rule(t, ".tpl-media-sm .tpl-media-title")).toMatch(/font-family: var\(--font-display\); font-weight: 800;/);
    // @spec user 2026-11-27 · "build a mobile app and pounds wks and jobs just use normal font"
    expect(rule(t, ".tpl-media-title")).toMatch(/font-family: var\(--font-sans\);/);
    expect(rule(t, ".tpl-glass-meta")).toMatch(/font-family: var\(--font-sans\);/);
    expect(rule(t, ".tpl-media-art")).toMatch(/position: absolute; inset: 0;/); // the photo fills the whole card
    expect(rule(t, ".tpl-media")).toMatch(/aspect-ratio: 4 \/ 5;/);
  });

  it("every template photo is cut to the cards' own 4:5 at 1080×1350, so the card never crops it, and no two are the same", () => {
    // @spec user 2026-11-27 · "a clear hd pic which does not cut off, should match each job perfectly"
    const dir = path.resolve(__dirname, "../../../../public/templates");
    const seen = new Set<string>();
    for (const label of TEMPLATE_PHOTOS) {
      const b = readFileSync(path.join(dir, photoFile(label)));
      expect(jpegSize(b), label).toEqual({ w: 1080, h: 1350 });
      seen.add(createHash("sha1").update(b).digest("hex"));
    }
    expect(seen.size).toBe(TEMPLATE_PHOTOS.size);
    const credits = readFileSync(path.join(dir, "CREDITS.txt"), "utf8");
    // from Unsplash, or a photo the team sent (user 2026-11-27: "in downloads I've placed 3 images, use them"; 2026-12-01: nine more, "add
    // them to their respective templates")
    for (const label of TEMPLATE_PHOTOS) expect(credits, label).toMatch(new RegExp(`^${photoFile(label).replace(".", "\\.")}  (https://unsplash\\.com/photos/|supplied by the team, )`, "m"));
    expect(credits.match(/^\S+\.jpg {2}supplied by the team, /gm)?.map((l) => l.split(".")[0]!.replace(/-\d+$/, ""))).toEqual(["nft-collection", "payments-product", "starter-meme-coin", "starter-mobile-app", "starter-nft-collection", "starter-online-shop",
      "starter-restaurant", "starter-saas-product", "starter-shoe-brand", "starter-telegram-mini-app", "swimming-pool"]);
  });
});
