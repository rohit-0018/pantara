import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { Canvas, type CanvasField } from "../Canvas";

const f = (id: string, n: number, value: number, open = true): CanvasField => ({ id, name: id, n, value, open, hue: "#2f6fed" });
const order = (fields: CanvasField[]) => [...renderToStaticMarkup(<Canvas fields={fields} lede="x" doors={null} figures={[]} />).matchAll(/class="cv-wide[\s\S]*/g)][0]![0]
  .match(/href="\/market\?field=([A-Z]+)"/g)!.map((h) => h.slice(20, -1));

describe("the front door's canvas ranks fields as the prototype does (Differences 7)", () => {
  it("by the value of open work, not the number of jobs; the count breaks a tie; a closed field comes last", () => {
    expect(order([f("FE", 10, 5_000), f("CP", 2, 90_000), f("LG", 3, 5_000), f("GR", 9, 999_999, false)]).slice(0, 3)).toEqual(["CP", "FE", "LG"]);
  });
});
