// The Outside tab's pane (Scope p8 figure 8, "People · Societies · Outside"): every message your contact rule held, read here in its held
// state, then released into the conversation or dismissed. The sender is told neither; their thread goes on saying it is held.
import Link from "next/link";
import { Empty } from "@/ui/proto";
import { fmtDateTime, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { releaseAction, dismissAction } from "@/app/_actions/messages";
import type { heldFor } from "../../queries";
import { Faced } from "@/ui/FaceName";

type Held = Awaited<ReturnType<typeof heldFor>>["rows"][number];

export function OutsidePane({ rows, older = null, paged = false, gate, tz }: { rows: Held[]; older?: string | null; paged?: boolean; gate: () => { ok: true } | { ok: false; why: string }; tz: Fmt }) {
  return (
    <section className="rounded-[40px] bg-surface px-5 py-6 md:px-7 grid gap-4 min-w-0" aria-label="Outside">
      <div className="grid gap-1">
        <h2 className="font-display font-[800] text-[22px] md:text-[24px] tracking-[-0.04em]">Outside</h2>
        <p className="text-[13px] text-ink-2 max-w-[60ch] leading-[1.5]">Messages your contact rule held. Release one and it is delivered into your conversation with them; dismiss it and it stays out, even if you open up later. Either way they are not told.</p>
      </div>
      {rows.length === 0 ? <Empty title="Nothing held">A message from a company outside <Link className="underline" href="/settings#privacy">who may reach you</Link> waits here, unread by anyone but you.</Empty> : (
        <ul className="grid gap-3" aria-label="Held messages">
          {rows.map((m) => (
            <li key={m.id} id={`held-${m.id}`} className="rounded-[20px] p-4 md:p-5 grid gap-2.5 min-w-0 scroll-mt-20 target:ring-2 target:ring-brand" style={{ background: "var(--color-delivered-room)", color: "var(--color-delivered-deep)" }}>
              <div className="flex items-baseline justify-between gap-3 flex-wrap text-[12px]">
                <span className="min-w-0"><Link className="font-semibold text-ink hover:underline" href={`/record/${m.company_handle}`}><Faced face={m.company_face}>{m.company_name}</Faced></Link>{m.person_name && <span className="text-ink-2"> · {m.person_name}</span>}</span>
                <span className="inline-flex items-center gap-2"><span className="rounded-full px-2 py-0.5 text-[11px] font-semibold bg-surface">held</span><time className="font-mono text-[11px]" dateTime={new Date(m.created_at).toISOString()}>{fmtDateTime(m.created_at, tz)}</time></span>
              </div>
              {m.body && <p className="rounded-[14px] bg-surface px-3.5 py-2.5 text-[14px] leading-[1.5] text-ink whitespace-pre-wrap [overflow-wrap:anywhere]">{m.body}</p>}
              {m.file_id && <p className="text-[12.5px]">It carries an attachment, opened once you release it.</p>}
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
    </section>
  );
}
