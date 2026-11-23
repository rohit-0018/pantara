"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act (contract: every action file, read-only too)
// The Market feed's next page, as it scrolls. The filters are read again from the page's own address, server-side, with the viewer's
// plan: nothing the browser sends can widen what the viewer may see or filter by. Visibility is the market query's, in SQL.
import { DEFAULT_FMT } from "@/core/when";
import { viewer } from "@/core/session";
import { readParams } from "@/core/params";
import { market, viewerPlan } from "@/modules/jobs/queries";
import { readMarket, type MarketSP } from "@/modules/jobs/market-params";
import { pageOf, postContext, Posts } from "@/app/(public)/market/_feed";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function moreMarketAction(query: string, cursor: string): Promise<{ posts: React.ReactNode; next: string | null }> {
  if (typeof cursor !== "string" || !UUID.test(cursor) || typeof query !== "string") return { posts: null, next: null };
  const actor = await viewer();
  const more = !!(await viewerPlan(actor?.companyId))?.features.more_filters;
  const asked = await readParams(Object.fromEntries(new URLSearchParams(query.slice(0, 2000))) as MarketSP);
  const m = readMarket(asked, { more, member: !!actor?.companyId, timezone: actor?.settings.timezone ?? DEFAULT_FMT.timezone, currency: actor?.settings.currency });
  const page = await market({ ...m.filters, sort: m.sort, cursor, limit: pageOf(m.sp.view), preferCurrency: actor?.settings.currency ?? "GBP" }, actor);
  const ctx = await postContext(page.rows, actor);
  return { posts: <Posts rows={page.rows} ctx={ctx} view={m.sp.view} />, next: page.nextCursor };
}
