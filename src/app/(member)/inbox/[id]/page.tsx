import { fmtDateTime } from "@/core/when";
import Link from "next/link";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { thread } from "@/modules/messages/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { read } from "@/modules/messages/acts/conversations";
import { Room, Display, Lead, Card, Meta, Pill, Mono, Field, Input, Textarea, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { sendAction, muteAction, archiveAction, toJobAction, reportConversationAction } from "@/app/_actions/messages";

export default async function Thread({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/inbox/${id}`);
  if (!actor.companyId) redirect("/settings");
  const t = await thread(id, actor.companyId);
  if (!t) notFound();
  // reading is an act, not a side effect of loading a list: this page is the room itself (SPEC §Messages · U3)
  await read({ conversationId: id }, { actor });
  const fields = await fieldCatalogue();
  const tz = actor.settings;
  const others = t.members.filter((m) => m.company_id !== actor.companyId);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // once on this page
  return (
    <div className="grid gap-5 pt-2 max-w-[860px]">
      <Room>
        <Meta><Link className="underline" href="/inbox">Inbox</Link> · {t.kind === "job" ? <>job room · <Link className="underline" href={`/jobs/${t.job?.code}`}><Mono>{t.job?.code}</Mono></Link> <Pill>{t.job?.state ? STATE_LABEL[t.job.state] ?? t.job.state : ""}</Pill></> : "conversation"}</Meta>
        <Display className="mt-1">{t.title ?? others.map((o) => o.name).join(", ")}</Display>
        <Lead className="mt-1">With {others.map((o) => <Link key={o.company_id} className="underline" href={`/record/${o.handle}`}>{o.name}</Link>).reduce<React.ReactNode[]>((acc, el, i) => i ? [...acc, ", ", el] : [el], [])}{others.length === 1 && <> · <Link className="underline" href={`/with/${others[0]!.handle}`}>your shared page</Link></>}</Lead>
        <div className="mt-3 flex gap-2 flex-wrap">
          <ActForm gate={gate()} action={muteAction} submit={t.me.muted ? "Unmute" : "Mute · no notifications from this room"} tone="line" follow={false}><input type="hidden" name="conversationId" value={t.id} /><input type="hidden" name="on" value={t.me.muted ? "0" : "1"} /></ActForm>
          <ActForm gate={gate()} action={archiveAction} submit={t.me.archived ? "Unarchive" : "Archive · hidden until somebody writes"} tone="line"><input type="hidden" name="conversationId" value={t.id} /><input type="hidden" name="on" value={t.me.archived ? "0" : "1"} /></ActForm>
          <ActForm gate={gate()} action={reportConversationAction} submit="Report" tone="line" follow={false} className="flex gap-1 items-end"><input type="hidden" name="conversationId" value={t.id} /><Input name="reason" placeholder="why" className="py-1" required aria-label="Reason for the report" /></ActForm>
        </div>
      </Room>
      <Room>
        {t.messages.length === 0 ? <p className="text-[13px] text-ink-3">Nothing said yet.</p> : (
          <div className="grid gap-3">{t.messages.map((m) => (
            <Card key={m.id} tone={m.company_id === actor.companyId ? "paper" : "sunk"} className="py-3 text-[13.5px]">
              <div className="text-[12px] text-ink-3">{m.company_name}{m.person_name && <> · {m.person_name}</>} · {fmtDateTime(m.created_at, tz)}{m.state === "held" && <Pill className="ml-2">held · {m.held_reason}</Pill>}{m.state === "released" && <Pill className="ml-2">released</Pill>}</div>
              {m.body && <p className="mt-1 whitespace-pre-wrap">{m.body}</p>}
              {m.file_id && <a className="underline text-[13px] block mt-1" href={`/f/${m.file_id}`}>Attachment · {m.mime} · {(Number(m.bytes ?? 0) / 1024).toFixed(0)} KB</a>}
            </Card>
          ))}</div>
        )}
        <ActForm gate={gate()} action={sendAction} submit="Send" tone="brand" className="mt-5 grid gap-2">
          <input type="hidden" name="conversationId" value={t.id} />
          <Field label="Message"><Textarea name="body" rows={3} maxLength={4000} /></Field>
          <Field label="Attach a file (PDF, PNG, JPEG, WebP; 10 MB)"><input type="file" name="file" accept="application/pdf,image/png,image/jpeg,image/webp" className="text-[13px]" /></Field>
        </ActForm>
      </Room>
      {t.kind === "direct" && others.length === 1 && (
        <Room tone="soft">
          <Meta>Turn this into a job</Meta>
          <p className="text-[13px] text-ink-2 mt-1">Posts like any other job and offers it to {others[0]!.name} directly, with the terms carried across.</p>
          <ActForm gate={gate()} action={toJobAction} submit="Post it" tone="dark" className="mt-3 grid md:grid-cols-2 gap-3">
            <input type="hidden" name="conversationId" value={t.id} />
            <Field label="Title"><Input name="title" required maxLength={160} /></Field>
            <Field label="Field"><Select name="fieldId">{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></Field>
            <Field label="Price"><Input name="price" inputMode="decimal" required /></Field>
            <Field label="Currency"><Select name="currency" defaultValue="GBP">{["GBP", "EUR", "USD", "USDC"].map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="Deadline (optional)"><Input name="deadline" type="datetime-local" /></Field>
            <Field label="What done means"><Input name="criteria" placeholder="One criterion" /></Field>
          </ActForm>
        </Room>
      )}
    </div>
  );
}
