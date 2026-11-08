// The Market feed's posts, drawn the same for the first page (page.tsx) and for each page the feed loads as it scrolls
// (_actions/market): what each post needs beside its row (saved, looks, re-cut, typical price, the field's colour) is read here once
// per page. In the feed each post sits in a .feed-3d slot, whose scroll-driven tilt is in globals.css; in the grid (?view=grid) each job
// is the same post drawn compact (JobPost compact), three to a row.
import { DEFAULT_FMT } from "@/core/when";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { cardFacts } from "@/modules/jobs/market-queries";
import { typicalPrices, noTypical, type Typical } from "@/modules/prices/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { JobPost, type PostRow } from "@/modules/jobs/ui/market/JobPost";
import type { Facts } from "@/modules/jobs/ui/market/MarketCard";
import { jobLocksFor } from "@/modules/jobs/queries";

/** Posts a page of the feed draws, and each scroll after it; the grid draws four rows of three. */
export const FEED_PAGE = 8;
export const pageOf = (view?: string) => (view === "grid" ? 12 : FEED_PAGE);

export type PostCtx = { /** open jobs that ask more of this member than they have (a licence, an investor check): locked for them */ locks: Map<string, { label: string; why: string }>; facts: Facts; typical: Map<string, Typical>; solids: Map<string, string>; tz: typeof DEFAULT_FMT; saver: string | null; now: number };

export async function postContext(rows: PostRow[], actor: Actor | null): Promise<PostCtx> {
  const [facts, all, fields, locks] = await Promise.all([cardFacts([...new Set(rows.map((r) => r.id))], actor), typicalPrices(), fieldCatalogue(), jobLocksFor(actor, rows)]);
  const typical = new Map<string, Typical>();
  for (const key of new Set(rows.map((j) => `${j.field_id}:${j.currency}`))) typical.set(key, all.get(key) ?? noTypical(key.split(":")[1]!));
  const saver = actor?.companyId && allowed(actor, "company.act", null).ok ? actor.companyId : null; // a viewer reads; Save gives way
  const now = Date.now();
  return { locks, facts, typical, solids: new Map(fields.map((f) => [f.id, f.hue_solid])), tz: actor?.settings ?? DEFAULT_FMT, saver, now };
}

export function Posts({ rows, ctx, view }: { rows: PostRow[]; ctx: PostCtx; view?: string }) {
  // the grid draws the same post, smaller, three to a row: everything the feed says, without the feed's scroll-driven tilt
  return rows.map((j) => (
    <div key={j.id} className={view === "grid" ? "min-w-0" : "feed-3d min-w-0"}>
      <JobPost compact={view === "grid"} lock={ctx.locks.get(j.id)} j={j} solids={ctx.solids} typical={ctx.typical.get(`${j.field_id}:${j.currency}`)} facts={ctx.facts} tz={ctx.tz} canSave={!!ctx.saver && ctx.saver !== j.company_id} now={ctx.now} />
    </div>
  ));
}
