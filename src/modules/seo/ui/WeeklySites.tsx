"use client";
// The company's checked sites, each switched to a weekly check or off it (seo.watchSite; client call 2026-12-07, always-on monitoring).
import { watchSiteAction } from "@/app/_actions/seo";
import { ActForm } from "@/ui/ActForm";
import type { WeeklySite } from "../seo-queries";
import { hostOf } from "../report";
import { CHIP, H2, ROWS, ROW_LI, TONE_CHIP, type Gate } from "./ai-ui";

export function WeeklySites({ sites, gate }: { sites: (WeeklySite & { when: string | null })[]; /** refused: the rows still read, and the page has already said why */ gate: Gate }) {
  if (!sites.length) return null;
  return (
    <section aria-labelledby="weekly-h" className="grid gap-3">
      <h2 id="weekly-h" className={H2}>Weekly check</h2>
      <ul className={ROWS}>
        {sites.map((s) => (
          <li key={s.site} className={`${ROW_LI} flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3`}>
            <b className="text-[15px] text-ink break-all min-w-0 flex-1 basis-[160px]">{hostOf(s.site)}</b>
            <span className={`${CHIP} ${s.when ? TONE_CHIP.good : TONE_CHIP.plain}`}>{s.when ? `Next ${s.when}` : "Off"}</span>
            {gate.ok && <ActForm action={watchSiteAction} submit={`${s.when ? "Stop checking" : "Check"} ${hostOf(s.site)} every week`} label={s.when ? "Stop" : "Check every week"} tone="line" busy="Saving" className="grid gap-0 [&>div]:mt-0">
              <input type="hidden" name="site" value={s.site} />
              <input type="hidden" name="on" value={s.when ? "0" : "1"} />
            </ActForm>}
          </li>
        ))}
      </ul>
    </section>
  );
}
