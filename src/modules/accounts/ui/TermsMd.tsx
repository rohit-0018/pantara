// The terms and data policy as plain blocks: our own markdown, no HTML from the DB trusted. While the terms are a draft, the note on how held
// money sits today stands under the Money heading, before the draft's first sentence about money, so the two never read as a contradiction
// (26 C-13, 27 R-8). A draft with no Money heading gets the note at its end.
import { Fragment, type ReactNode } from "react";
import { custodyGeneral } from "@/modules/jobs/ui/job/parts";

export function CustodyToday({ card }: { card: boolean }) {
  return (
    <div className="rounded-[14px] bg-sunk px-4 py-3 text-[13.5px] leading-[1.5] text-ink-2">
      <b className="text-ink">Today, before the draft below applies.</b> {custodyGeneral("GBP", card)} Held USDC sits at Pantara&apos;s treasury address. The draft paragraph that follows describes the arrangement once a regulated payment provider takes this over; that provider is not live yet, and counsel is reviewing the wording before launch.
    </div>
  );
}

const slug = (h: string) => h.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** The sections of a version, in order, for a contents list: each heading and the id TermsMd gives it under `anchor`. */
export const termsSections = (body: string, anchor: string) => body.split("\n").filter((l) => l.startsWith("## ")).map((l) => ({ name: l.slice(3).trim(), id: `${anchor}-${slug(l.slice(3))}` }));

/** `anchor`: give each section heading an id (`<anchor>-<section>`), so a contents list can open it; one page can show two versions. */
export function TermsMd({ body, today = null, anchor }: { body: string; today?: ReactNode; anchor?: string }) {
  const lines = body.split("\n").filter((l) => l.trim());
  const money = lines.findIndex((l) => /^## money\s*$/i.test(l.trim()));
  return (
    <div className="prose-pantara grid gap-2 text-[14px] leading-[1.55] text-ink-2">
      {lines.map((l, i) =>
        l.startsWith("# ") ? <h2 key={i} className="font-display font-[800] text-[22px] text-ink mt-2">{l.slice(2)}</h2>
        : l.startsWith("## ") ? <Fragment key={i}><h3 id={anchor ? `${anchor}-${slug(l.slice(3))}` : undefined} className="font-semibold text-ink mt-3 scroll-mt-20">{l.slice(3)}</h3>{i === money && today}</Fragment>
        : l.startsWith("- ") ? <p key={i} className="pl-4">· {l.slice(2)}</p>
        : <p key={i}>{l}</p>)}
      {money < 0 && today}
    </div>
  );
}
