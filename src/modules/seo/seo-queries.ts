// SEO & GEO, read the prototype's way (legacy/src/app/seo): your scans with what is behind them counted (sites read, the latest
// score, what fails, the jobs proposed), and the fields' own hues for the fixes. Every figure is from visibility_scans.
import { db } from "@/core/db/client";
import type { Hue } from "@/ui/proto";
import { scansOf } from "./queries";

export async function seoBoard(companyId: string) {
  const [scans, fields, price] = await Promise.all([
    scansOf(companyId),
    db().selectFrom("fields").select(["id", "name", "hue_solid", "hue_room", "hue_deep"]).execute(),
    db().selectFrom("credit_prices").select("credits").where("kind", "=", "visibility").executeTakeFirst(), // what seo.scan meters, said on its button
  ]);
  const hues: Record<string, { name: string; hue: Hue }> = Object.fromEntries(fields.map((f) => [f.id, { name: f.name, hue: { solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep } }]));
  const latest = scans.find((s) => s.findings) ?? null;
  return {
    scans: scans.map((s) => ({ ...s, markets: Array.isArray(s.markets) ? (s.markets as string[]) : [] })),
    hues,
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
