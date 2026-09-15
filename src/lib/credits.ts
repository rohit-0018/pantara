import { METERING } from "./content";
import { ME } from "./seed";
import { NOW, DAY } from "./taxonomy";
import { SURFACE_HUE } from "./palette";
import type { Meter, MeteringRow } from "./types";

/* ⛔ ONE POOL. THIS SUPERSEDES BRIEF-3 §I4.
   That line said the Clerk and the Analyst keep separate meters and are never
   pooled; §X2 reverses it — one balance, spent by both. The METER on a row is
   kept, because knowing WHICH of them spent your credits is the whole reason to
   show a breakdown, but there is one number and one allowance now.

   Everything set to run automatically spends from here too (§Z5), which is why
   the balance is on every screen rather than on a billing page: a person should
   see what an automation costs before they turn it on, not after. */

export const MONTHLY_CREDITS = 360;

/** what a thing costs, stated once so a surface can quote it before you commit */
export const PRICE = {
  analystQuestion: 1,
  decomposition: 4,
  search: 1,
  delegatedAction: 3,
  clerkCall: 8,
  clerkMinute: 1,
  inboxDailyBrief: 2,
  inboxSuggestion: 1,
  flowRun: 5,
  seoScan: 12,
} as const;

export interface Credits {
  allowance: number;
  spent: number;
  left: number;
  pct: number;
  low: boolean;
  byMeter: { meter: Meter; label: string; spent: number; hue: string }[];
  recent: MeteringRow[];
}

const LABEL: Record<Meter, string> = {
  analyst: "The Analyst",
  clerk: "The Clerk",
};
const HUE: Record<Meter, string> = {
  analyst: SURFACE_HUE.analyst.solid,
  clerk: SURFACE_HUE.clerk.solid,
};

export function creditsOf(handle = ME, days = 30): Credits {
  const since = NOW - days * DAY;
  const mine = METERING.filter((m) => m.handle === handle && m.at > since);
  const spent = mine.reduce((t, m) => t + m.cost, 0);
  const left = Math.max(0, MONTHLY_CREDITS - spent);
  const meters: Meter[] = ["analyst", "clerk"];
  return {
    allowance: MONTHLY_CREDITS,
    spent,
    left,
    pct: Math.min(1, spent / MONTHLY_CREDITS),
    low: left <= MONTHLY_CREDITS * 0.15,
    byMeter: meters.map((meter) => ({
      meter, label: LABEL[meter], hue: HUE[meter],
      spent: mine.filter((m) => m.meter === meter).reduce((t, m) => t + m.cost, 0),
    })),
    recent: [...mine].sort((a, z) => z.at - a.at).slice(0, 12),
  };
}
