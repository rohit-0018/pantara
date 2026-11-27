"use client";
// Settings · Badges (client call 2026-11-26, 41:14: "you should be able to edit your badges"): every badge a company can wear beside its
// name, the ones it has earned bright with a switch, the rest quiet with how they are earned. Only the investor badge has a stored choice
// (premium.showInvestorBadge), so its switch saves; the others are always shown today, and their switches say "Coming soon" and keep
// nothing.
import { useState } from "react";
import { InstantForm } from "@/ui/InstantForm";
import { Switch } from "@/ui/Switch";
import { showInvestorBadgeAction } from "@/app/_actions/premium";
import { LIST } from "./SettingsRoom";

export type BadgeRow = {
  id: string; name: string; pill: React.ReactNode; earned: boolean;
  /** how it is earned, in a few words, while it is not */ how: string;
  /** the one with a stored choice (show_investor_badge) */ saves?: boolean; shown: boolean;
  /** said beside an earned badge instead of "Shown" (the investor badge waits on its checks) */ note?: string;
};

export function BadgeEditor({ rows, canEdit, why }: { rows: BadgeRow[]; canEdit: boolean; /** why this person cannot choose, when they cannot */ why?: string }) {
  const [soon, setSoon] = useState<string | null>(null);
  return (
    <div className="grid gap-3">
      <ul className={LIST}>
        {rows.map((b) => (
          <li key={b.id} className="flex items-center gap-x-4 gap-y-2 flex-wrap bg-surface px-4 py-3.5 md:px-5 min-h-14">
            <span className={`shrink-0 ${b.earned ? "" : "opacity-50 grayscale"}`}>{b.pill}</span>
            <span className="flex-1 min-w-[150px] text-[13px] text-ink-2">
              {!b.earned ? b.how : b.note ?? (b.shown ? "Shown on your record" : "Hidden")}
              {soon === b.id && <span role="status" className="ml-2 font-semibold text-ink">Coming soon</span>}
            </span>
            {b.earned && canEdit && (b.saves ? (
              <InstantForm action={showInvestorBadgeAction} className="flex items-center gap-3 flex-row-reverse">
                <Switch name="show" label={`Show the ${b.name} badge on your record`} defaultChecked={b.shown} />
              </InstantForm>
            ) : (
              // a choice not stored yet: drawn as it is (shown), and a press only says so
              <Switch label={`Show the ${b.name} badge on your record`} checked readOnly onClick={(e) => { e.preventDefault(); setSoon(b.id); }} />
            ))}
          </li>
        ))}
      </ul>
      {!canEdit && why && <p className="text-[13px] text-ink-2">{why}</p>}
    </div>
  );
}
