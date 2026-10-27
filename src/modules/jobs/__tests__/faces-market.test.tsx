import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { db } from "@/core/db/client";
import { market } from "../queries";
import { cardFacts } from "../market-queries";
import { MarketCard, hueOf } from "../ui/market/MarketCard";
import { MarketWall } from "../ui/market/MarketWall";
import { makeFaced } from "../../../../tests/setup/helpers";

const IRON = 'aria-label="Iron face"';

describe("faces on the Market (Week 3 close, A2)", () => {
  it("a job card and the In brief line name an Iron poster in its ink; a poster off the Race reads plain", async () => {
    const tag = `mk${crypto.randomUUID().slice(0, 6).replace(/-/g, "")}`;
    const iron = await makeFaced("Iron Poster"); const off = await makeFaced("Plain Poster", true);
    for (const c of [iron, off]) await db().insertInto("jobs").values({ id: crypto.randomUUID(), code: `J-M${c.co.id.slice(-5).toUpperCase()}`, company_id: c.co.id, field_id: "PR", title: `Audit ${tag}`, price: 1000n, currency: "GBP", state: "open", visibility: "public", posted_at: new Date(), deadline: new Date(Date.now() + 7 * 86400_000) }).execute();
    const { rows } = await market({ q: tag }, iron.actor);
    expect(rows.map((r) => r.poster_face).sort()).toEqual(["Iron", null].sort());
    const facts = await cardFacts(rows.map((r) => r.id), iron.actor);
    const card = (id: string) => { const j = rows.find((r) => r.company_id === id)!; return renderToStaticMarkup(<MarketCard j={j} hue={hueOf(j, new Map())} typical={undefined} facts={facts} tz={iron.actor.settings} canSave={false} />); };
    expect(card(iron.co.id)).toContain(IRON);
    expect(card(off.co.id)).not.toContain(IRON);
    // past the first dozen a job is one line, and its poster is named there too
    const filler = Array.from({ length: 12 }, () => ({ ...rows.find((r) => r.company_id === off.co.id)!, id: crypto.randomUUID() }));
    const wall = renderToStaticMarkup(<MarketWall rows={[...filler, ...rows]} projects={[]} solids={new Map()} typical={new Map()} tz={iron.actor.settings} facts={facts} canSave={null} />);
    expect(wall.match(/aria-label="Iron face"/g)).toHaveLength(1);
  });
});
