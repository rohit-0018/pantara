"use client";
// Settings · Badges (client call 2026-11-26, 41:14: "you should be able to edit your badges"): every badge a company can wear beside its
// name, the ones it has earned bright with a switch, the rest quiet with how they are earned. Only the investor badge has a stored choice
// (premium.showInvestorBadge); the others are shown or hidden on the record and the Wire through premium.setBadgeShown (0111).
import { InstantForm } from "@/ui/InstantForm";
import { Switch } from "@/ui/Switch";
import { showInvestorBadgeAction, setBadgeShownAction } from "@/app/_actions/premium";
import { LIST } from "./SettingsRoom";

export type BadgeRow = {
  id: string; name: string; pill: React.ReactNode; earned: boolean;
  /** how it is earned, in a few words, while it is not */ how: string;
  /** the one with a stored choice (show_investor_badge) */ saves?: boolean; shown: boolean;
  /** said beside an earned badge instead of "Shown" (the investor badge waits on its checks) */ note?: string;
};

export function BadgeEditor({ rows, canEdit, why }: { rows: BadgeRow[]; canEdit: boolean; /** why this person cannot choose, when they cannot */ why?: string }) {
  return (
    <div className="grid gap-3">
      <ul className={LIST}>
        {rows.map((b) => (
          <li key={b.id} className="flex items-center gap-x-4 gap-y-2 flex-wrap bg-surface px-4 py-3.5 md:px-5 min-h-14">
            <span className={`shrink-0 ${b.earned ? "" : "opacity-50 grayscale"}`}>{b.pill}</span>
            <span className="flex-1 min-w-[150px] text-[13px] text-ink-2">
              {!b.earned ? b.how : b.note ?? (b.shown ? "Shown on your record" : "Hidden")}
            </span>
            {b.earned && canEdit && (b.saves ? (
              <InstantForm action={showInvestorBadgeAction} className="flex items-center gap-3 flex-row-reverse">
                <Switch name="show" label={`Show the ${b.name} badge on your record`} defaultChecked={b.shown} />
              </InstantForm>
            ) : (
              <InstantForm action={setBadgeShownAction} className="flex items-center gap-3 flex-row-reverse"><input type="hidden" name="badge" value={b.id} />
                <Switch name="show" label={`Show the ${b.name} badge on your record`} defaultChecked={b.shown} />
              </InstantForm>
            ))}
          </li>
        ))}
      </ul>
      {!canEdit && why && <p className="text-[13px] text-ink-2">{why}</p>}
    </div>
  );
}
