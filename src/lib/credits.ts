import { METERING } from "./content";
import { CAPS, tierOf } from "./escalation";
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

/* ⛔ ROUND NINE · THIS CONSTANT WAS A TIER SOLD AND NOT DELIVERED.
   `/premium` sold Operator 2,000 credits a month and House 12,000. This file
   returned 360 to all three, unconditionally, with no tier in the signature —
   so the rail, the Analyst and the Clerk all capped a House member paying £320
   at a Standard member's allowance. The allowance is read from the one cap
   table now and the flat constant is gone, so nothing can quote it again. */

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
  const allowance = CAPS[tierOf(handle)].credits;
  const left = Math.max(0, allowance - spent);
  const meters: Meter[] = ["analyst", "clerk"];
  return {
    allowance,
    spent,
    left,
    pct: Math.min(1, spent / allowance),
    low: left <= allowance * 0.15,
    byMeter: meters.map((meter) => ({
      meter, label: LABEL[meter], hue: HUE[meter],
      spent: mine.filter((m) => m.meter === meter).reduce((t, m) => t + m.cost, 0),
    })),
    recent: [...mine].sort((a, z) => z.at - a.at).slice(0, 12),
  };
}
