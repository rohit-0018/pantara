/* ─── §AE4 · WHAT YOU WILL ACCEPT ────────────────────────────────────────────

   His words: "where you can say what you want to accept, which is important for
   matching and designated bricks which are matched to you based off what you
   want to do."

   A standing declaration, not a search. The difference matters: a search is a
   thing you do and forget; a declaration is a thing the market reads while you
   are asleep, so work arrives DESIGNATED to you. Every clause below is a
   refusal as much as a preference — a person who cannot carry a job unpaid for
   ninety days says so once here rather than declining twenty of them one at a
   time.

   It lives in the browser, like the rail: which work somebody wants is a
   preference, not a record, and nothing in it is a claim anybody else must
   verify. The seeded default is read from what this member has actually
   delivered, so the form is never blank and never invented. */

import { BRICKS, MEMBER_BY_HANDLE } from "./seed";
import { NOW, DAY } from "./taxonomy";
import { paySplit, readiness } from "./blocks";
import { totalGbp } from "./fmt";
import type { Acceptance, AssetKind, Brick, DomainId, PaymentTiming } from "./types";

export const ACCEPT_KEY = "pantara.accept.v1";

/** What the record already says this member takes. The form opens on the truth. */
export function defaultAcceptance(handle: string): Acceptance {
  const held = BRICKS.filter((b) => b.holder === handle);
  const closed = held.filter((b) => b.state === "settled" || b.state === "verified");
  const from = closed.length >= 3 ? closed : held;
  const domains = [...new Set(from.map((b) => b.domain))].slice(0, 5);
  const gbps = from.map((b) => totalGbp(b.consideration)).sort((a, z) => a - z);
  const lo = gbps.length ? gbps[0] : 2_000;
  const hi = gbps.length ? gbps[gbps.length - 1] : 60_000;
  const assets = [...new Set(from.flatMap((b) => b.consideration.map((p) => p.kind)))];
  return {
    handle,
    on: true,
    domains: domains.length ? domains : (["PR"] as DomainId[]),
    types: [],
    minGbp: Math.max(0, Math.round(lo / 500) * 500),
    maxGbp: Math.round(hi / 500) * 500,
    assets: assets.length ? assets : (["cash"] as AssetKind[]),
    timings: ["on-signing", "on-delivery", "on-confirmation"],
    takesBlockWork: true,
    takesBlocked: false,
    maxDays: 60,
    jurisdictions: [],
    note: "",
    updatedAt: NOW,
  };
}

export function readAcceptance(handle: string): Acceptance {
  if (typeof window === "undefined") return defaultAcceptance(handle);
  try {
    const raw = window.localStorage.getItem(ACCEPT_KEY);
    if (!raw) return defaultAcceptance(handle);
    return { ...defaultAcceptance(handle), ...(JSON.parse(raw) as Partial<Acceptance>) };
  } catch { return defaultAcceptance(handle); }
}

export function writeAcceptance(a: Acceptance) {
  try { window.localStorage.setItem(ACCEPT_KEY, JSON.stringify(a)); } catch { /* private window */ }
  window.dispatchEvent(new CustomEvent("pantara:accept", { detail: a }));
}

/* ─── The matching the declaration drives ────────────────────────────────── */

export interface Designation { brick: Brick; met: string[]; }

/** Every clause a job satisfies, named. A job arrives with its reasons attached
    or it does not arrive: "we thought you'd like this" is not a reason. */
export function clausesMet(b: Brick, a: Acceptance): string[] | null {
  if (b.state !== "open" || b.holder) return null;
  if (b.issuer === a.handle) return null;
  const met: string[] = [];
  if (a.domains.length) { if (!a.domains.includes(b.domain)) return null; met.push("the field"); }
  if (a.types.length) {
    if (!a.types.some((t) => b.typeCode === t || b.typeCode.startsWith(t))) return null;
    met.push("the type");
  }
  const gbp = totalGbp(b.consideration);
  if (gbp < a.minGbp || (a.maxGbp > 0 && gbp > a.maxGbp)) return null;
  met.push("the size");
  if (a.assets.length && !b.consideration.every((p) => a.assets.includes(p.kind))) return null;
  if (a.assets.length) met.push("paid in something you take");
  const shapes = [...new Set(b.consideration.map((p) => p.when))] as PaymentTiming[];
  if (a.timings.length && !shapes.every((w) => a.timings.includes(w))) return null;
  if (paySplit(b.consideration).upfront > 0 && a.timings.includes("on-signing")) met.push("pays up front");
  if (!a.takesBlockWork && b.block) return null;
  if (b.block && a.takesBlockWork) met.push("inside a project");
  const wait = readiness(b).state === "waiting";
  if (wait && !a.takesBlocked) return null;
  if (!wait) met.push("nothing in the way");
  const days = Math.round((b.deadline - NOW) / DAY);
  if (a.maxDays > 0 && days > a.maxDays) return null;
  if (days > 0) met.push("inside your window");
  if (a.jurisdictions.length && !a.jurisdictions.includes(b.jurisdiction)) return null;
  return met;
}

export function designatedFor(a: Acceptance, limit = 12): Designation[] {
  if (!a.on) return [];
  const out: Designation[] = [];
  for (const b of BRICKS) {
    const met = clausesMet(b, a);
    if (met) out.push({ brick: b, met });
  }
  return out
    .sort((x, z) => z.met.length - x.met.length || totalGbp(z.brick.consideration) - totalGbp(x.brick.consideration))
    .slice(0, limit);
}

/** How many jobs the declaration currently catches. Shown live beside the form,
    because a filter you cannot see the effect of is a filter nobody trusts. */
export function designatedCount(a: Acceptance): number {
  if (!a.on) return 0;
  let n = 0;
  for (const b of BRICKS) if (clausesMet(b, a)) n++;
  return n;
}

/** §AG2 · Does a DRAFT fall inside what this member accepts? The Analyst reads
    the declaration while it is still drafting, so a person decomposing an
    objective can see which parts of it they could take themselves — and which
    they are about to put up for somebody else. */
export function draftAccepted(d: { domain: DomainId; openingPrice: number; timing?: PaymentTiming }, a: Acceptance): boolean {
  if (!a.on) return false;
  if (a.domains.length && !a.domains.includes(d.domain)) return false;
  if (d.openingPrice > 0 && (d.openingPrice < a.minGbp || (a.maxGbp > 0 && d.openingPrice > a.maxGbp))) return false;
  if (d.timing && a.timings.length && !a.timings.includes(d.timing)) return false;
  return true;
}
