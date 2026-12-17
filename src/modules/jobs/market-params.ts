// What a Market address asks for, read once for the page and again, server-side, for each page the feed loads as it scrolls: the
// filters are re-derived from the URL every time, never taken from the browser, so a plan's filters cannot be sent by hand.
import { toMinor, CURRENCIES } from "@/core/money";
import { fieldCode, dayEdge } from "@/core/params";
import type { MarketParams } from "./queries";

export type MarketSP = { q?: string; field?: string; min?: string; max?: string; cur?: string; due?: string; sort?: string; state?: string; pay?: string; cursor?: string; fits?: string; recut?: string; quiet?: string; soon?: string; hot?: string; /** "1": only jobs whose whole price is paid in and held (Funded, Take-Rate §6) */ funded?: string; /** "1": only the jobs this company saved */ saved?: string; /** "grid": three compact cards to a row instead of the feed */ view?: string; shape?: string; society?: string; score?: string; ontime?: string; newp?: string; /** the poster's industry: a sub-bracket or a whole bracket (client checklist, item 74.6) */ industry?: string };
const SCORES = ["40", "60", "80"];
// the poster's score, payment terms, society, posters who pay on time and new posters are Operator and House filters (Plans p2 "Market filters")
const MORE = ["pay", "society", "score", "ontime", "newp"] as const;
export const SHAPE = ["project", "solo", "ready"] as const;
export type Lens = "fits" | "recut" | "quiet" | "soon" | "hot" | "funded";

export function readMarket(asked: MarketSP, o: { more: boolean; member: boolean; timezone: string; currency?: string }) {
  const read = o.more ? asked : Object.fromEntries(Object.entries(asked).filter(([k]) => !(MORE as readonly string[]).includes(k))) as MarketSP;
  const several = (read.field ?? "").split(",").map(fieldCode).filter((f): f is string => !!f);
  const sp: MarketSP = { ...read, field: several.length > 1 ? several.join(",") : fieldCode(read.field), cur: (CURRENCIES as readonly string[]).includes(read.cur ?? "") ? read.cur : undefined, shape: (SHAPE as readonly string[]).includes(read.shape ?? "") ? read.shape : undefined, score: SCORES.includes(read.score ?? "") ? read.score : undefined, ontime: read.ontime === "1" ? "1" : undefined, newp: read.newp === "1" ? "1" : undefined, view: read.view === "grid" ? "grid" : undefined, industry: read.industry && /^[a-z][a-z0-9.-]{1,60}$/.test(read.industry) ? read.industry : undefined }; // an unknown code, currency or shape is no filter, not a fault
  const societyId = sp.society && /^[0-9a-f-]{36}$/.test(sp.society) ? sp.society : undefined;
  const priceMin = sp.min ? toMinor(sp.min) ?? undefined : undefined; const priceMax = sp.max ? toMinor(sp.max) ?? undefined : undefined;
  // a price range is in one currency: the one chosen, else the member's own (Settings), else pounds; amounts never compare across currencies
  const priceCur = sp.cur ?? (priceMin !== undefined || priceMax !== undefined ? o.currency ?? "GBP" : undefined);
  const lensOn: Lens | null = sp.fits === "1" && o.member ? "fits" : sp.recut === "1" ? "recut" : sp.quiet === "1" ? "quiet" : sp.soon === "1" ? "soon" : sp.hot === "1" ? "hot" : sp.funded === "1" ? "funded" : null;
  const filters = {
    q: sp.q?.slice(0, 120), field: several.length > 1 ? undefined : sp.field?.slice(0, 8), fields: several.length > 1 ? several.slice(0, 12) : undefined, state: sp.state, paymentKind: sp.pay, societyId, priceMin, priceMax, currency: priceCur,
    dueBefore: dayEdge(sp.due, o.timezone, "end"), fits: sp.fits === "1", recut: sp.recut === "1", quiet: sp.quiet === "1", soon: sp.soon === "1", hot: sp.hot === "1", funded: sp.funded === "1", saved: sp.saved === "1" && o.member, shape: sp.shape as (typeof SHAPE)[number] | undefined, // "due by" a day takes in that whole day
    posterScore: sp.score ? Number(sp.score) : undefined, paysOnTime: sp.ontime === "1", newPosters: sp.newp === "1", industry: sp.industry,
  };
  const filtered = !!(sp.saved === "1" || sp.q || sp.field || sp.industry || sp.min || sp.max || sp.cur || sp.due || sp.pay || sp.shape || sp.score || sp.ontime || sp.newp || lensOn || societyId || (sp.state && sp.state !== "open"));
  const sort: MarketParams["sort"] = (sp.sort as MarketParams["sort"]) ?? (lensOn === "soon" ? "deadline" : "newest");
  return { sp, several, societyId, priceCur, lensOn, filters, filtered, sort };
}
