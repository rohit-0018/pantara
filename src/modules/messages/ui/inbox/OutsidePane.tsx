// The Outside view's pane (Scope p8 figure 8, "People · Societies · Outside"): every message your contact rule held, read here in its held
// state, then released into the conversation or dismissed. The sender is told neither; their thread goes on saying it is held.
import Link from "next/link";
import { Empty } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { fmtDateTime, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { releaseAction, dismissAction } from "@/app/_actions/messages";
import type { heldFor } from "../../queries";
import { Faced } from "@/ui/FaceName";
import { Face } from "./Face";
import { PaneHead } from "./PaneHead";

type Held = Awaited<ReturnType<typeof heldFor>>["rows"][number];

export function OutsidePane({ rows, older = null, paged = false, gate, tz }: { rows: Held[]; older?: string | null; paged?: boolean; gate: () => { ok: true } | { ok: false; why: string }; tz: Fmt }) {
  return (
    <section className="ib-pane flex flex-col h-full min-h-0 min-w-0" aria-label="Outside">
      <PaneHead title="Outside" face={<span aria-hidden className="grid place-items-center size-10 shrink-0 rounded-full bg-brand-soft text-brand-ink"><Icon name="shield" size={19} /></span>}
        sub={<span className="truncate">Held by who may reach you, read by you alone</span>} />
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain grid content-start gap-4 px-4 md:px-5 py-4">
        <p className="text-[14px] text-ink-2 max-w-[62ch] leading-[1.5]">Messages your contact rule held. Release one and it is delivered into your conversation with them; dismiss it and it stays out, even if you open up later. Either way they are not told.</p>
        {rows.length === 0 ? <Empty title="Nothing held">A message from a company outside <Link className="underline" href="/settings#privacy">who may reach you</Link> waits here, unread by anyone but you.</Empty> : (
          <ul className="grid gap-3" aria-label="Held messages">
            {rows.map((m) => (
              <li key={m.id} id={`held-${m.id}`} className="rounded-[20px] border border-line bg-surface p-4 grid gap-3 min-w-0 scroll-mt-20 target:ring-2 target:ring-brand">
                <div className="flex items-center gap-3 min-w-0">
                  <Face kind="direct" name={m.company_name} other={{ handle: m.company_handle }} size={40} />
                  <div className="grid gap-0.5 min-w-0 flex-1">
                    <span className="flex items-center gap-2 min-w-0 text-[14.5px]"><Link className="font-[700] text-ink truncate hover:underline" href={`/record/${m.company_handle}`}><Faced face={m.company_face}>{m.company_name}</Faced></Link><span className="shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold" style={{ background: "var(--color-delivered-room)", color: "var(--color-delivered-deep)" }}>held</span></span>
                    <span className="text-[12.5px] text-ink-3 truncate">{m.person_name ? `${m.person_name} · ` : ""}<time dateTime={new Date(m.created_at).toISOString()}>{fmtDateTime(m.created_at, tz)}</time></span>
                  </div>
                </div>
                {m.body && <p className="ib-them justify-self-start max-w-full rounded-[24px] rounded-tl-[6px] px-4 py-2.5 text-[15px] leading-[1.45] text-ink whitespace-pre-wrap [overflow-wrap:anywhere]">{m.body}</p>}
                {m.file_id && <p className="text-[13px] text-ink-2">It carries an attachment, opened once you release it.</p>}
                <div className="flex gap-2 flex-wrap items-start [&_form>div]:mt-0">
                  <ActForm gate={gate()} action={releaseAction} submit="Release it" tone="dark"><input type="hidden" name="messageId" value={m.id} /></ActForm>
                  <ActForm gate={gate()} action={dismissAction} submit="Dismiss" tone="line" follow={false}><input type="hidden" name="messageId" value={m.id} /></ActForm>
                </div>
              </li>
            ))}
          </ul>
        )}
        {(older || paged) && (
          <nav className="flex gap-4 justify-center text-[13px] font-semibold" aria-label="Pages">
            {paged && <Link href="/inbox?view=outside" className="underline">← Latest</Link>}
            {older && <Link href={`/inbox?view=outside&held=${older}`} className="underline">Older held messages →</Link>}
          </nav>
        )}
      </div>
    </section>
  );
}
