// The people the reader added, as a quiet side card: a press on one opens what the two could do together.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { ButtonLink } from "@/ui/prim";
import { Icon } from "@/ui/icons";
import { IdentitySquare } from "@/ui/IdentitySquare";
import { removeAddedAction } from "@/app/_actions/synergy";
import type { addedPeople } from "../queries";
import "./links.css";

type Gate = { ok: true } | { ok: false; why: string };
const PILL = "inline-flex items-center h-6 px-2 rounded-full bg-sunk text-[11.5px] font-semibold text-ink-2";

export function Added({ rows, gate, tz }: { rows: Awaited<ReturnType<typeof addedPeople>>; gate: Gate; tz: Fmt }) {
  return (
    <aside id="added" aria-labelledby="added-h" className="syn-side arrive scroll-mt-20" style={{ "--delay": "120ms" } as React.CSSProperties}>
      <h2 id="added-h" className="syn-side-h">People you added <span className="text-ink-3 tabular-nums">{rows.length}</span></h2>
      {rows.length === 0 ? <ButtonLink href="#add" plain tone="line" size="sm" className="justify-self-start"><Icon name="plus" size={13} />Add someone</ButtonLink> : (
        <ul className="grid gap-1 -mx-2">
          {rows.map((a) => {
            const who = a.person_name ?? a.company_name ?? a.name ?? a.email ?? a.link ?? "Someone";
            const body = (
              <>
                {a.handle ? <span aria-hidden className="block rounded-[10px] overflow-hidden"><IdentitySquare handle={a.handle} size={36} /></span> : <span aria-hidden className="grid place-items-center size-9 rounded-[10px] bg-brand-soft text-brand-ink font-display font-[800] text-[14px]">{who.slice(0, 1).toUpperCase()}</span>}
                <span className="grid gap-1 min-w-0">
                  <span className="text-[14px] font-semibold text-ink leading-tight [overflow-wrap:anywhere]">{who}</span>
                  <span className="flex gap-1 flex-wrap text-[12.5px] text-ink-2">
                    {a.handle && a.person_name && <span className={PILL}>{a.company_name}</span>}
                    {a.met_at && <span className={PILL}>Met at {a.met_at}</span>}
                    {!a.added_company_id && <span className={PILL}>{a.invited_at ? "Invited" : "Not on Pantara"}</span>}
                    <span className="self-center text-[12px] text-ink-3">{fmtDate(a.created_at, tz)}</span>
                  </span>
                </span>
              </>
            );
            const row = "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-[14px] px-2 py-2 min-w-0 flex-1 transition-colors";
            return (
              <li key={a.id} className="flex items-center gap-1 min-w-0">
                {a.handle ? <Link href={`/network/links?with=${a.handle}#together`} className={`${row} hover:bg-[color:var(--tint-brand)]`}>{body}</Link>
                  : a.link ? <a href={a.link} rel="noopener noreferrer" target="_blank" className={`${row} hover:bg-[color:var(--tint-brand)]`}>{body}</a> : <div className={row}>{body}</div>}
                {gate.ok && <ActForm gate={gate} action={removeAddedAction} submit={`Take ${who} off your list`} label={<Icon name="x" size={14} />} tone="quiet" confirm={`Take ${who} off?`} silent className="[&_button[aria-label]]:!size-9 [&_button[aria-label]]:!min-h-0 [&_button[aria-label]]:!p-0"><input type="hidden" name="id" value={a.id} /></ActForm>}
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
