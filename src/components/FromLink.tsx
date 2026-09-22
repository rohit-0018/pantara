"use client";

/* ─── ROUND 19 · S2 · THE ONE PRESS BACK ─────────────────────────────────────

   Mounted once, in the topbar, beside the crumb that already says where you
   ARE. **It renders nothing at all when there is no return to make**, which is
   every route a member reaches any other way.

   ⚑ IT READS THE URL AND NOTHING ELSE. `lib/from.ts` owns the validation and
   both the writer and this reader call it — a second copy of "is this a local
   path" is how one of them ends up accepting `//evil.com`.                  */

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FROM, safeFrom, fromLabel } from "@/lib/from";

export function FromLink() {
  const sp = useSearchParams();
  const back = safeFrom(sp.get(FROM));
  if (!back) return null;
  return (
    <Link href={back} className="fromlink" aria-label={`Back to ${fromLabel(back)}`}>
      <span aria-hidden>←</span>
      <b className="fig">{fromLabel(back)}</b>
    </Link>
  );
}
