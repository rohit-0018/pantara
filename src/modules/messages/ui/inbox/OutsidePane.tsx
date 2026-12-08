// The Outside view's pane (Scope p8 figure 8, "People · Societies · Outside"): every message your contact rule held, read here in its held
// state, then released into the conversation or dismissed. The sender is told neither; their thread goes on saying it is held. 2026-12-08:
// each held message is the house's request card (RequestCard): Held and any attachment as chips, the company in the title with the person
// and the time under it, the message itself, then Release it and Dismiss. Who may reach you is one press away in the head.
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { ButtonLink } from "@/ui/prim";
import { fmtDateTime, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { releaseAction, dismissAction } from "@/app/_actions/messages";
import type { heldFor } from "../../queries";
import { Faced } from "@/ui/FaceName";
import { IconFace } from "./Face";
import { PaneHead } from "./PaneHead";
import { RequestCard, Nothing, CHIP, CHIP_QUIET, COUNT } from "./RequestCard";

type Held = Awaited<ReturnType<typeof heldFor>>["rows"][number];

export function OutsidePane({ rows, older = null, paged = false, gate, tz }: { rows: Held[]; older?: string | null; paged?: boolean; gate: () => { ok: true } | { ok: false; why: string }; tz: Fmt }) {
  const whole = !older && !paged; // the count is every held message only when one page holds them all
  return (
    <section className="ib-pane flex flex-col h-full min-h-0 min-w-0" aria-label="Outside">
      <PaneHead title={<>Outside{whole && rows.length > 0 && <span className={COUNT}>{rows.length}</span>}</>} face={<IconFace size={40}><Icon name="shield" size={19} /></IconFace>}>
        <ButtonLink href="/settings#privacy" tone="line" size="sm" className="shrink-0">Who may reach you</ButtonLink>
      </PaneHead>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain grid content-start gap-4 px-4 md:px-5 py-4">
        {rows.length === 0 ? <Nothing title="Nothing held" /> : (
          <ul className="grid gap-3" aria-label="Held messages">
            {rows.map((m, i) => (
              <li key={m.id} className="grid min-w-0">
                <RequestCard id={`held-${m.id}`} i={i} name={m.company_name} handle={m.company_handle}
                  chips={<>
                    <span className={`${CHIP} bg-[color-mix(in_srgb,var(--color-gold)_18%,transparent)] text-gold-ink`}>Held</span>
                    {m.file_id && <span className={CHIP_QUIET}>Attachment</span>}
                  </>}
                  title={<Link className="hover:underline underline-offset-2" href={`/record/${m.company_handle}`}><Faced face={m.company_face}>{m.company_name}</Faced></Link>}
                  meta={<>{m.person_name ? `${m.person_name} · ` : null}<time className="tabular-nums" dateTime={new Date(m.created_at).toISOString()}>{fmtDateTime(m.created_at, tz)}</time></>}
                  quote={m.body}
                  acts={<>
                    <ActForm gate={gate()} action={releaseAction} submit="Release it" tone="brand"><input type="hidden" name="messageId" value={m.id} /></ActForm>
                    <ActForm gate={gate()} action={dismissAction} submit="Dismiss" tone="line" follow={false}><input type="hidden" name="messageId" value={m.id} /></ActForm>
                  </>} />
              </li>
            ))}
          </ul>
        )}
        {(older || paged) && (
          <nav className="flex gap-2 justify-center" aria-label="Pages">
            {paged && <ButtonLink href="/inbox?view=outside" tone="line" size="sm">Latest</ButtonLink>}
            {older && <ButtonLink href={`/inbox?view=outside&held=${older}`} tone="line" size="sm">Older</ButtonLink>}
          </nav>
        )}
      </div>
    </section>
  );
}
