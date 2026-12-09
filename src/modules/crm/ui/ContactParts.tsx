// The pieces of a contact's page (design/42): the viewer's marks, the handles with a way to add one, logging a note, who on the team knows
// them, the mutuals watch, duplicates to merge, and keeping them private or removing them.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { markAction, addHandleAction, removeHandleAction, logAction, watchAction, unwatchAction, mergeAction, privacyAction, removeContactAction, editContactAction } from "@/app/_actions/crm";
import { CHANNELS, CHANNEL_NAME, MARKS, MARK_NAME, EVENT_CHANNELS, type Mark } from "../schema";
import { handleHref, showHandle } from "../handles";
import type { Handle } from "../queries";
import { ChannelMark, Face, ago } from "./marks";

const Hidden = ({ id }: { id: string }) => <input type="hidden" name="contactId" value={id} />;

export function Marks({ id, marks }: { id: string; marks: Mark[] }) {
  return (
    <div className="flex gap-2 flex-wrap" aria-label="Your marks, for you alone">
      {MARKS.map((m) => {
        const on = marks.includes(m);
        return (
          <ActForm key={m} action={markAction} submit={on ? `Unmark ${MARK_NAME[m]}` : `Mark ${MARK_NAME[m]}`} silent className="[&>div]:mt-0 [&_button]:!h-auto [&_button]:!p-0 [&_button]:!bg-transparent [&_button]:!shadow-none"
            label={<span className="crm-mark" aria-pressed={on}>{on ? "✓ " : ""}{MARK_NAME[m]}</span>}>
            <Hidden id={id} /><input type="hidden" name="mark" value={m} /><input type="hidden" name="on" value={on ? "0" : "1"} />
          </ActForm>
        );
      })}
    </div>
  );
}

export function Handles({ id, handles }: { id: string; handles: Handle[] }) {
  return (
    <div className="grid gap-3">
      {handles.length > 0 && (
        <ul className="flex gap-2 flex-wrap" aria-label="Where you reach them">
          {handles.map((h) => {
            const href = handleHref(h.channel, h.value);
            return (
              <li key={`${h.channel}:${h.value}`} className="crm-chip">
                <ChannelMark channel={h.channel} size={22} />
                {href ? <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="truncate max-w-[220px] hover:underline">{showHandle(h.channel, h.value)}</a> : <span className="truncate max-w-[220px]">{showHandle(h.channel, h.value)}</span>}
                {h.source === "note" && <span className="text-[11px] text-ink-3" title="Found in a note you logged">found</span>}
                <ActForm action={removeHandleAction} submit={`Remove ${CHANNEL_NAME[h.channel]} ${h.value}`} silent className="[&>div]:mt-0 [&_button]:!h-6 [&_button]:!w-6 [&_button]:!p-0 [&_button]:!bg-transparent [&_button]:!shadow-none" label={<span aria-hidden className="text-ink-3 hover:text-ink">×</span>}>
                  <Hidden id={id} /><input type="hidden" name="channel" value={h.channel} /><input type="hidden" name="value" value={h.value} />
                </ActForm>
              </li>
            );
          })}
        </ul>
      )}
      <details className="group">
        <summary className="crm-btn crm-btn-line h-9 w-fit cursor-pointer list-none">Add a channel</summary>
        <ActForm action={addHandleAction} submit="Add" tone="line" className="mt-3 grid gap-2 sm:grid-cols-[160px_minmax(0,1fr)_auto] items-end [&>div]:mt-0">
          <Hidden id={id} />
          <label className="crm-field">Channel<select name="channel" className="crm-input">{CHANNELS.map((c) => <option key={c} value={c}>{CHANNEL_NAME[c]}</option>)}</select></label>
          <label className="crm-field">Handle, number or link<input name="value" className="crm-input" required maxLength={200} autoComplete="off" /></label>
        </ActForm>
      </details>
    </div>
  );
}

export function LogNote({ id }: { id: string }) {
  return (
    <details className="crm-block !pb-4">
      <summary className="cursor-pointer list-none flex items-center justify-between gap-3"><span className="font-display font-[800] text-[18px] tracking-[-0.03em]">Log something</span><span className="text-[13px] text-ink-3">a note, their news, an article</span></summary>
      <ActForm action={logAction} submit="Keep it" className="grid gap-3 pt-2">
        <Hidden id={id} />
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="crm-field">What it is<select name="kind" className="crm-input" defaultValue="note">
            <option value="note">A note (a call, a meeting)</option><option value="message">A message they sent</option><option value="update">Their work news</option><option value="life">Their life news</option><option value="article">Something they wrote</option>
          </select></label>
          <label className="crm-field">Where<select name="channel" className="crm-input" defaultValue="meeting">{EVENT_CHANNELS.filter((c) => c !== "pantara").map((c) => <option key={c} value={c}>{CHANNEL_NAME[c]}</option>)}</select></label>
          <label className="crm-field">Who it came from<select name="direction" className="crm-input" defaultValue="none"><option value="none">Nobody: a note</option><option value="in">From them</option><option value="out">From you</option></select></label>
        </div>
        <label className="crm-field">Title (optional)<input name="title" className="crm-input" maxLength={200} /></label>
        <label className="crm-field">What happened<textarea name="body" className="crm-input" rows={4} maxLength={8000} required placeholder="Paste a Granola note, an email or a message: any email, phone or profile link in it is added to them." /></label>
        <label className="crm-field">Link (optional)<input name="url" type="url" className="crm-input" maxLength={500} placeholder="https://" /></label>
      </ActForm>
    </details>
  );
}

export function Team({ rows, me }: { rows: { id: string; name: string | null; how: string }[]; me: string }) {
  return (
    <section className="crm-block" aria-labelledby="crm-team">
      <h2 id="crm-team">Who knows them<small>on your team</small></h2>
      <ul className="crm-list">
        {rows.map((r) => (
          <li key={r.id} className="crm-row items-center"><Face name={r.name ?? "Teammate"} size={32} /><span className="grid min-w-0"><b className="text-[14px]">{r.id === me ? "You" : r.name ?? "A teammate"}</b><span className="text-[12.5px] text-ink-3">{r.how}</span></span></li>
        ))}
      </ul>
    </section>
  );
}

export function Watch({ id, watch }: { id: string; watch: { id: string; ends_at: Date } | null }) {
  return (
    <section className="crm-block !pb-4" aria-labelledby="crm-watch">
      <h2 id="crm-watch">Mutuals</h2>
      {watch ? (
        <ActForm action={unwatchAction} submit="Stop watching" tone="line" className="grid gap-2 [&>div]:mt-0">
          <input type="hidden" name="watchId" value={watch.id} />
          <p className="text-[14px] text-ink-2">Watching every day until {new Date(watch.ends_at).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}. <Link href="/contacts/watches" className="font-semibold underline underline-offset-4">What it found</Link></p>
        </ActForm>
      ) : (
        <ActForm action={watchAction} submit="Watch for 14 days" className="grid gap-2 [&>div]:mt-0">
          <Hidden id={id} />
          <p className="text-[14px] text-ink-2 leading-[1.5]">Every day for two weeks, Pantara looks for companies you both worked with, teammates who know them, and your contacts at their company, and tells you each one once.</p>
        </ActForm>
      )}
    </section>
  );
}

export function Manage({ c, twins, mine }: { c: { id: string; name: string; headline: string | null; org: string | null; topics: string[]; private: boolean; created_at: Date; owner_name: string | null }; twins: { id: string; name: string; org: string | null }[]; mine: boolean }) {
  return (
    <section className="crm-block !pb-4" aria-labelledby="crm-manage">
      <h2 id="crm-manage">Details</h2>
      <p className="text-[13px] text-ink-3">Added by {mine ? "you" : c.owner_name ?? "a teammate"} {ago(c.created_at)}{c.private ? " · private, yours alone" : " · shared with your team"}</p>
      <details><summary className="cursor-pointer text-[14px] font-semibold underline underline-offset-4">Change their details</summary>
        <ActForm action={editContactAction} submit="Save" keep fleeting className="grid gap-2 pt-3">
          <Hidden id={c.id} />
          <label className="crm-field">Name<input name="name" defaultValue={c.name} className="crm-input" required maxLength={120} /></label>
          <label className="crm-field">Role or headline<input name="headline" defaultValue={c.headline ?? ""} className="crm-input" maxLength={200} /></label>
          <label className="crm-field">Company<input name="org" defaultValue={c.org ?? ""} className="crm-input" maxLength={120} /></label>
          <label className="crm-field">Topics they care about (commas)<input name="topics" defaultValue={c.topics.join(", ")} className="crm-input" maxLength={500} /></label>
        </ActForm>
      </details>
      {twins.length > 0 && (
        <div className="grid gap-2 pt-1">
          <p className="text-[14px] font-semibold">Could be the same person</p>
          {twins.map((t) => (
            <ActForm key={t.id} action={mergeAction} submit={`Merge ${t.name} into this one`} tone="line" confirm={`${t.name}'s channels, notes and marks move here and that contact goes.`} className="[&>div]:mt-0">
              <input type="hidden" name="keepId" value={c.id} /><input type="hidden" name="dropId" value={t.id} />
            </ActForm>
          ))}
        </div>
      )}
      <div className="flex gap-2 flex-wrap pt-1">
        {mine && <ActForm action={privacyAction} submit={c.private ? "Share with your team" : "Make private"} tone="line" className="[&>div]:mt-0"><Hidden id={c.id} /><input type="hidden" name="private" value={c.private ? "0" : "1"} /></ActForm>}
        <ActForm action={removeContactAction} submit="Remove" tone="danger" confirm={`${c.name} and everything logged on them goes, for your whole team${c.private ? "" : " too"}.`} className="[&>div]:mt-0"><Hidden id={c.id} /></ActForm>
      </div>
    </section>
  );
}
