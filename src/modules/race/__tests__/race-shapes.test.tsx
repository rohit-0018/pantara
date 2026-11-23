import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, scroll: _s, children, ...rest }: { href: string; scroll?: boolean; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { readFileSync } from "node:fs";
import { Hero } from "../ui/Hero";
import { BreadthGrid } from "../ui/Shapes";
import { Aside } from "../ui/Aside";
import { FACE_TONE } from "@/ui/FaceName";
import { FIELDS } from "../../../../db/seed/system/fields";
import { boardsFor } from "../ui/boards";
import type { RaceBoard, RaceRow } from "../race-queries";

const row = (i: number, over: Partial<RaceRow> = {}): RaceRow => ({ id: `c${i}`, handle: `co-${i}`, name: `Company ${i}`, score: 50, demo: false, height: 20 - i, breadth: 2, face: null, weighted: 20 - i, accepters: 3,
  fields: { PR: 2 }, flow: { GBP: BigInt((20 - i) * 1000) }, projects: [{ closed: true, mine: 1, total: 2 }, { closed: false, mine: 1, total: 3 }], landed: 1, carried: 2, ...over });
const rows = Array.from({ length: 15 }, (_, i) => row(i, i === 0 ? { face: "Gold", name: "Gold Co" } : {}));
const r = { lists: { height: rows, weighted: rows, breadth: rows, chain: rows, "flow:GBP": rows }, currencies: ["GBP"], fields: [{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed" }, { id: "DS", name: "Design", hue_solid: "#ff8800" }],
  entrants: 15, unranked: 0, unrankedNamed: [], range: {}, faces: [], myId: null, me: null } as unknown as RaceBoard;
const draw = (id: string, more?: string) => { const boards = boardsFor({ currencies: r.currencies }); return renderToStaticMarkup(<Hero r={r} board={boards.find((b) => b.id === id)!} boards={boards} more={more} canAct={{ ok: true }} />); };

describe("each board in its own shape (Week 3 close, A1)", () => {
  it("Breadth is a table of company × field with headers, a cell per field, and its own scroll box; the chips carry each leader's figure", () => {
    const html = draw("breadth");
    expect(html).toContain('role="region" aria-label="Breadth: companies by field"');
    expect(html).toMatch(/<th scope="col"[^>]*><abbr title="Protocol Engineering"/);
    expect(html).toContain('<th scope="row"');
    expect(html).toContain('title="Company 1 · Design: none"');
    expect(html).toContain("12 of 15 on this board.");
    expect(html).toContain('href="/race?b=breadth&amp;more=15"');
    expect(html).toContain("£200"); // Flow's chip: its leader's figure
  });

  it("Flow is a river with its figures as text, Chain a ladder that says finished of carried, and a face inks its name on the dark room", () => {
    const flow = draw("flow");
    expect(flow).toContain('aria-label="Flow, paid out in GBP, highest first"');
    expect(flow).toContain('style="color:var(--color-gold-lit)"');
    expect(flow).toContain('aria-label="Gold face"');
    const chain = draw("chain");
    expect(chain).toContain("1 finished of 2 carried");
    expect(draw("chain", "15")).toContain("All 15 on this board.");
    expect(draw("chain", "9")).toContain("There is no step “9” on this board.");
  });
});

describe("the Race's text reads at AA 4.5:1 (Week 3 close QA, axe colour-contrast)", () => {
  // the paper's tokens, each at its first (:root) definition: the night redefines them further down, and the last one used to win
  const tokens: Record<string, string> = {};
  for (const m of readFileSync("src/app/globals.css", "utf8").matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)) tokens[m[1]!] ??= m[2]!;
  const hex = (c: string) => (c.startsWith("var(--color-") ? tokens[c.slice(12, -1)]! : c === "#fff" ? "#ffffff" : c);
  const lum = (c: string) => { const n = parseInt(hex(c).slice(1), 16); const ch = (x: number) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255); };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

  it("a Breadth cell's figure clears 4.5:1 on every field's hue", () => {
    const board = { ...r, fields: FIELDS.map((f) => ({ id: f.id, name: f.name, hue_solid: f.solid })) } as unknown as RaceBoard;
    const html = renderToStaticMarkup(<BreadthGrid r={board} rows={[row(0, { fields: Object.fromEntries(FIELDS.map((f) => [f.id, 75])) })]} />);
    for (const f of FIELDS) {
      const m = new RegExp(`title="Company 0 · ${f.name.replace("&", "&amp;")}: 75 confirmed"[^>]*style="background:([^;]+);color:([^"]+)"`).exec(html)!;
      expect(ratio(m[1]!, m[2]!), f.id).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("the Faces panel writes every face's row at full ink, worn or not, and a face's ink on a name clears 4.5:1 on paper and on the dark room", () => {
    const board = { ...r, faces: [{ at: 125, name: "Gold", wearing: 0, past: 0 }, { at: 75, name: "Verdigris", wearing: 0, past: 0 }, { at: 25, name: "Iron", wearing: 1, past: 1 }] } as unknown as RaceBoard;
    const html = renderToStaticMarkup(<Aside r={board} boards={boardsFor({ currencies: ["GBP"] })} />);
    expect(html).toContain("at 125 confirmed");
    expect(html).not.toContain("auto;opacity:0.55"); // the row, not its mark
    for (const t of Object.values(FACE_TONE)) {
      for (const g of ["surface", "paper"]) expect(ratio(t.write, `var(--color-${g})`)).toBeGreaterThanOrEqual(4.5);
      for (const g of ["brand-deep", "brand-deep2"]) expect(ratio(t.lit, `var(--color-${g})`)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
