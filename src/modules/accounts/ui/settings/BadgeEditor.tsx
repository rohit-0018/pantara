"use client";
// Settings · Badges (client call 2026-11-26, 41:14: "you should be able to edit your badges"): every badge a company can wear beside its
// name, the ones it has earned bright with a switch, the rest quiet with how they are earned. Only the investor badge has a stored choice
// (premium.showInvestorBadge); the others are shown or hidden on the record and the Wire through premium.setBadgeShown (0111).
import { InstantForm } from "@/ui/InstantForm";
import { Switch } from "@/ui/Switch";
import { showInvestorBadgeAction, setBadgeShownAction } from "@/app/_actions/premium";
import { LIST } from "./SettingsRoom";
import { RACE, RANK, RaceArt, type Face } from "./PicturePicker";

export type BadgeRow = {
  id: string; name: string; pill: React.ReactNode; earned: boolean;
  /** how it is earned, in a few words, while it is not */ how: string;
  /** the one with a stored choice (show_investor_badge) */ saves?: boolean; shown: boolean;
  /** said beside an earned badge instead of "Shown" (the investor badge waits on its checks) */ note?: string;
};

const LOCK = <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>;

/** The Race's three limited editions (the user, 2026-12-03: "limited edition badges need to be here as well", "should be animated"): each
 *  medal with the jobs it is earned at, bright and catching the light when earned, quiet with a lock until then. */
export function RaceMedals({ face }: { face: Face | null }) {
  return (
    <div className="grid gap-2.5">
      <div className="flex items-center gap-2 flex-wrap">
        <h3 className="text-[14px] font-[650]">Limited edition</h3>
        <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold bg-sunk text-ink-2">From the Race</span>
      </div>
      <ul className="flex flex-wrap gap-3">
        {RACE.map((r) => {
          const earned = !!face && RANK[face] >= RANK[r.face];
          return (
            <li key={r.face} className="race-hover grid gap-1.5 justify-items-center" aria-label={`${r.face}, ${earned ? "earned" : `earned at ${r.at} confirmed jobs`}`}>
              <span className={`relative block size-[72px] rounded-[18px] overflow-hidden ${earned ? "" : "opacity-60"}`}>
                <RaceArt face={r.face} initials={String(r.at)} earned={earned} />
                {!earned && <span aria-hidden className="absolute right-1.5 bottom-1.5 grid place-items-center size-6 rounded-[8px] bg-surface text-ink-2">{LOCK}</span>}
              </span>
              <span className="text-[12px] font-semibold text-ink">{r.face}</span>
              <span className="text-[11.5px] text-ink-3 -mt-1">{earned ? "Earned" : `${r.at} jobs`}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function BadgeEditor({ rows, canEdit, why, face }: { rows: BadgeRow[]; canEdit: boolean; /** why this person cannot choose, when they cannot */ why?: string; /** the Race face earned, for the limited editions under the list */ face?: Face | null }) {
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
      {face !== undefined && <RaceMedals face={face} />}
    </div>
  );
}
