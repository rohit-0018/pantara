"use client";
// The weekly checks of one project, switched on or off from its page (client call 2026-12-07, always-on monitoring): its website, and what
// AI assistants say about its brand. The acts are Business analytics' own, so a switch here and one there are the same switch.
import Link from "next/link";
import { setWeeklyAction, watchSiteAction } from "@/app/_actions/seo";
import { ActForm } from "@/ui/ActForm";
import type { ProjectWatch as Watch } from "../project-watch";
import { CHIP, ROWS, ROW_LI, TONE_CHIP, type Gate } from "./ai-ui";

const to = "tap-44 inline-flex items-center h-9 px-4 rounded-full border border-line bg-surface text-[13px] font-semibold text-ink hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function ProjectWatch({ w, when, gate }: { w: Watch; /** the next dates, in the reader's own time */ when: { site: string | null; brand: string | null }; gate: Gate }) {
  const row = (name: string, says: string, next: string | null, control: React.ReactNode) => (
    <li className={`${ROW_LI} flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3`}>
      <span className="grid gap-0.5 min-w-0 flex-1 basis-[180px]"><b className="text-[13.5px] text-ink">{name}</b><span className="text-[12.5px] text-ink-2 break-words">{says}</span></span>
      <span className={`${CHIP} ${next ? TONE_CHIP.good : TONE_CHIP.plain}`}>{next ? `Next ${next}` : "Off"}</span>
      {control}
    </li>
  );
  const { site, brand } = w;
  const house = <Link href="/premium#plan-house" className={to}>See House</Link>;
  const flip = (on: boolean, submit: string, action: typeof watchSiteAction, fields: Record<string, string>) => gate.ok && (
    <ActForm action={action} submit={submit} label={on ? "Stop" : "Check every week"} tone="line" busy="Saving" follow={false} className="grid gap-0 [&>div]:mt-0">
      {Object.entries({ ...fields, on: on ? "0" : "1" }).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
    </ActForm>
  );
  return (
    <ul className={ROWS}>
      {row("Website", site?.host ?? "No website address under Edit details, References", when.site,
        !site ? null : when.site ? flip(true, `Stop checking ${site.host} every week`, watchSiteAction, { site: site.url })
          : !w.included ? house
          : site.checked ? flip(false, `Check ${site.host} every week`, watchSiteAction, { site: site.url })
          : <Link href={`/seo/site?site=${encodeURIComponent(site.url)}`} className={to}>Check it once first</Link>)}
      {row("AI answers", brand ? `${brand.name}${brand.prompts ? ` · ${brand.credits} ${brand.credits === 1 ? "credit" : "credits"} a week at most` : " · no questions yet"}` : site ? `No brand set up for ${site.host}` : "No brand set up", when.brand,
        when.brand ? flip(true, "Stop the weekly AI answers", setWeeklyAction, { projectId: brand!.id })
          : !w.included ? (site ? null : house)
          : brand?.prompts ? flip(false, "Ask AI assistants every week", setWeeklyAction, { projectId: brand.id, repeats: "1" })
          : <Link href={brand ? `/seo/ai?p=${brand.id}` : "/seo/ai"} className={to}>{brand ? "Add questions" : "Set it up"}</Link>)}
    </ul>
  );
}
