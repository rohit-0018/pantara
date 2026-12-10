// SEO & GEO, read the prototype's way (legacy/src/app/seo): your scans with what is behind them counted (sites read, the latest
// score, what fails, the jobs proposed), and the fields' own hues for the fixes. Every figure is from visibility_scans.
import { db } from "@/core/db/client";
import type { Hue } from "@/ui/proto";
import { scansOf, latestChecksOf } from "./queries";
import { MAX_WATCHED } from "./watch";

export type WeeklySite = { site: string; /** when it is next checked; null: not checked every week */ next: Date | null };
/** The sites the weekly check offers: the ones switched on, then the newest checked ones that are not. */
export async function weeklySitesOf(companyId: string): Promise<WeeklySite[]> {
  const [on, checked] = await Promise.all([
    db().selectFrom("site_watches").select(["site", "next_at"]).where("company_id", "=", companyId).orderBy("created_at").execute(),
    latestChecksOf(companyId, MAX_WATCHED),
  ]);
  return [...on.map((w) => ({ site: w.site, next: w.next_at })), ...checked.filter((c) => !on.some((w) => w.site === c.site)).map((c) => ({ site: c.site, next: null }))];
}

export async function seoBoard(companyId: string) {
  const [scans, fields, price, weekly] = await Promise.all([
    scansOf(companyId),
    db().selectFrom("fields").select(["id", "name", "hue_solid", "hue_room", "hue_deep"]).execute(),
    db().selectFrom("credit_prices").select("credits").where("kind", "=", "visibility").executeTakeFirst(), // what seo.scan meters, said on its button
    weeklySitesOf(companyId),
  ]);
  const hues: Record<string, { name: string; hue: Hue }> = Object.fromEntries(fields.map((f) => [f.id, { name: f.name, hue: { solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep } }]));
  const latest = scans.find((s) => s.findings) ?? null;
  return {
    scans: scans.map((s) => ({ ...s, markets: Array.isArray(s.markets) ? (s.markets as string[]) : [] })),
    hues,
    weekly,
    price: price?.credits ?? 0,
    behind: {
      sites: new Set(scans.map((s) => s.site).filter(Boolean)).size,
      score: latest?.findings?.score ?? null,
      failing: latest ? latest.findings!.findings.filter((f) => !f.ok && !f.note).length : null,
      checks: latest ? latest.findings!.findings.filter((f) => !f.note).length : null, // a note (a market it could not place or judge) is no check, as the score says
      proposed: latest ? latest.proposed.length : null,
    },
  };
}
export type SeoBoard = Awaited<ReturnType<typeof seoBoard>>;
