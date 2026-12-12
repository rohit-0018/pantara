"use client";
// The business checks on a project (client chat 2026-12-01, 2026-12-04): met, in progress or open, and the next step for an open one.
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";
import { Fold } from "./Fold";
import { Mark } from "@/ui/Mark";
import { STUDIO_SAY } from "@/modules/agent/ui/AskAbout";
import { addProjectBrickAction } from "@/app/_actions/project-map";
import type { BusinessCheck, CheckState } from "../checks-queries";

const WORD: Record<CheckState, string> = { met: "Done", doing: "In progress", open: "Open" };
const PLANNED = "Planned";
const PILL: Record<CheckState, string> = { met: "bg-verified-room text-verified-deep", doing: "bg-brand-soft text-brand-ink", open: "bg-sunk text-ink-2" };
const btn = "tap-44 inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink hover:border-ink/30 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const NEXT: Partial<Record<BusinessCheck["key"], string>> = { bank: "Add a bank account", identity: "Start the check" };

/** `canAct`: the reader may post, and the project's chat is beside the checks, so "Make it with Pantara AI" fills its box. */
export function BusinessChecks({ projectId, checks, canAct }: { projectId: string; checks: BusinessCheck[]; canAct: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [says, setSays] = useState<{ ok: boolean; text: string } | null>(null);
  const met = checks.filter((c) => c.state === "met").length;
  const post = (c: BusinessCheck) => start(async () => {
    const o = await addProjectBrickAction({ projectId, title: c.brick!.title, fieldId: c.brick!.fieldId });
    setSays({ ok: o.ok, text: o.says });
    if (o.ok) router.refresh();
  });
  const doing = checks.find((c) => c.state === "doing"), planned = checks.filter((c) => c.planned).length;
  return (
    <section aria-label="Business checks" className="min-w-0">
      <Fold title="Business checks" hash="business-checks" bar={checks.length ? met / checks.length : 0} short={`${met} of ${checks.length}`} line={`${met} of ${checks.length} done${doing ? ` · the ${doing.name.toLowerCase().replace(/\s+check$/, "")} check is in progress` : ""}${planned ? ` · ${planned} planned` : ""}`}>
      <ul className="@container grid divide-y divide-line rounded-[20px] border border-line bg-surface overflow-hidden ">
        {checks.map((c) => (
          <li key={c.key} className="grid gap-2 px-4 py-3.5 md:px-5 @min-[640px]:grid-cols-[minmax(0,1fr)_auto] @min-[640px]:items-center">
            <div className="flex items-start gap-3 min-w-0">
              <span className={`shrink-0 mt-0.5 inline-flex items-center gap-1 rounded-full px-2 h-5 text-[11px] font-semibold ${PILL[c.state]}`}>
                {c.state === "met" && <Icon name="check" size={11} />}{c.planned ? PLANNED : WORD[c.state]}
              </span>
              <div className="grid gap-0.5 min-w-0">
                <span className="text-[13.5px] font-semibold text-ink">{c.name}</span>
                {c.href ? <Link href={c.href} className="text-[12.5px] text-ink-2 underline-offset-2 hover:underline break-words w-fit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">{c.says}</Link>
                  : <span className="text-[12.5px] text-ink-2 break-words">{c.says}</span>}
              </div>
            </div>
            {c.state === "open" && canAct && (
              <div className="flex flex-wrap gap-2 @min-[640px]:justify-end">
                {c.ask && <button type="button" onClick={() => window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: c.ask }))} className={btn}><Mark size={13} />Make it with Pantara AI</button>}
                {c.brick && <button type="button" disabled={busy} onClick={() => post(c)} className={btn}>Post a brick</button>}
                {NEXT[c.key] && c.href && <Link href={c.href} className={btn}>{NEXT[c.key]}</Link>}
              </div>
            )}
          </li>
        ))}
      </ul>
      </Fold>
      {says && <p role={says.ok ? "status" : "alert"} className={`text-[12.5px] ${says.ok ? "text-ink-2" : "text-disputed-deep"}`}>{says.text}</p>}
    </section>
  );
}
