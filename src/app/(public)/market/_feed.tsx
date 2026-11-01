// The Market feed's posts, drawn the same for the first page (page.tsx) and for each page the feed loads as it scrolls
// (_actions/market): what each post needs beside its row (saved, looks, re-cut, typical price, the field's colour) is read here once
// per page. Each post sits in a .feed-3d slot, whose scroll-driven tilt is in globals.css.
import { DEFAULT_FMT } from "@/core/when";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { cardFacts } from "@/modules/jobs/market-queries";
import { typicalPrices, noTypical, type Typical } from "@/modules/prices/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { JobPost, type PostRow } from "@/modules/jobs/ui/market/JobPost";
import type { Facts } from "@/modules/jobs/ui/market/MarketCard";

/** Posts a page of the feed draws, and each scroll after it. */
export const FEED_PAGE = 8;

export type PostCtx = { facts: Facts; typical: Map<string, Typical>; solids: Map<string, string>; tz: typeof DEFAULT_FMT; saver: string | null; now: number };

export async function postContext(rows: PostRow[], actor: Actor | null): Promise<PostCtx> {
  const [facts, all, fields] = await Promise.all([cardFacts([...new Set(rows.map((r) => r.id))], actor), typicalPrices(), fieldCatalogue()]);
  const typical = new Map<string, Typical>();
  for (const key of new Set(rows.map((j) => `${j.field_id}:${j.currency}`))) typical.set(key, all.get(key) ?? noTypical(key.split(":")[1]!));
  const saver = actor?.companyId && allowed(actor, "company.act", null).ok ? actor.companyId : null; // a viewer reads; Save gives way
  const now = Date.now();
  return { facts, typical, solids: new Map(fields.map((f) => [f.id, f.hue_solid])), tz: actor?.settings ?? DEFAULT_FMT, saver, now };
}

export function Posts({ rows, ctx }: { rows: PostRow[]; ctx: PostCtx }) {
  return rows.map((j) => (
    <div key={j.id} className="feed-3d min-w-0">
      <JobPost j={j} solids={ctx.solids} typical={ctx.typical.get(`${j.field_id}:${j.currency}`)} facts={ctx.facts} tz={ctx.tz} canSave={!!ctx.saver && ctx.saver !== j.company_id} now={ctx.now} />
    </div>
  ));
}
