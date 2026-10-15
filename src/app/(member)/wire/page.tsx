import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { feed, followsOf } from "@/modules/feed/queries";
import { postedBy } from "@/modules/jobs/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { PostCard } from "@/modules/feed/ui/PostCard";
import { Room, Display, Lead, Field, Textarea, Select, Input, Pill } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { postAction, followAction, unfollowAction } from "@/app/_actions/feed";

export const metadata = { title: "Wire" };

export default async function Wire({ searchParams }: { searchParams: Promise<{ lens?: string; topic?: string; field?: string }> }) {
  const sp = await searchParams;
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/wire");
  const lens = sp.topic ? { kind: "topic" as const, topic: sp.topic.slice(0, 40) } : sp.field ? { kind: "field" as const, fieldId: sp.field.slice(0, 8) } : sp.lens === "following" ? { kind: "following" as const } : { kind: "all" as const };
  const [rows, fields, follows, jobs] = await Promise.all([feed(lens, actor), fieldCatalogue(), actor.companyId ? followsOf(actor.companyId) : [], actor.companyId ? postedBy(actor.companyId) : []]);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-5 pt-2 max-w-[860px]">
      <Room>
        <Display>Wire</Display>
        <Lead className="mt-2">The public feed. Every post carries its company&apos;s confirmed record next to its name.</Lead>
        <nav className="mt-3 flex gap-2 flex-wrap text-[12.5px]"><Link href="/wire" className={`rounded-full px-3 py-1 ${lens.kind === "all" ? "bg-line" : "bg-sunk"}`}>everything</Link><Link href="/wire?lens=following" className={`rounded-full px-3 py-1 ${lens.kind === "following" ? "bg-line" : "bg-sunk"}`}>following</Link>{fields.map((f) => <Link key={f.id} href={`/wire?field=${f.id}`}><Pill hue={{ room: f.hue_room, deep: f.hue_deep }} className={lens.kind === "field" && lens.fieldId === f.id ? "ring-2 ring-ink" : ""}>{f.name}</Pill></Link>)}</nav>
        {actor.companyId && (
          <>
            <ActForm gate={gate()} action={postAction} submit="Post" tone="brand" className="mt-4 grid gap-2">
              <Field label="Say something"><Textarea name="body" rows={3} required maxLength={2000} /></Field>
              <div className="grid md:grid-cols-3 gap-2">
                <Field label="Field (optional)"><Select name="fieldId" defaultValue=""><option value="">—</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></Field>
                <Field label="Topic (optional)"><Input name="topic" placeholder="e.g. indexers" pattern="[a-z0-9-]{2,40}" /></Field>
                <Field label="Attach one of your open jobs"><Select name="jobId" defaultValue=""><option value="">—</option>{jobs.filter((j) => j.state === "open").map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title}</option>)}</Select></Field>
              </div>
            </ActForm>
            <div className="mt-3 flex gap-2 flex-wrap items-center text-[12.5px]">
              <span className="text-ink-3">Following:</span>{follows.length === 0 && <span className="text-ink-3">nothing yet</span>}
              {follows.map((t) => <ActForm gate={gate()} key={t} action={unfollowAction} submit={`${t.startsWith("topic:") ? `#${t.slice(6)}` : `field ${t.slice(6)}`} ×`} tone="line" follow={false}><input type="hidden" name="topic" value={t} /></ActForm>)}
              {(lens.kind === "topic" || lens.kind === "field") && <ActForm gate={gate()} action={followAction} submit={`Follow ${lens.kind === "topic" ? `#${lens.topic}` : lens.fieldId}`} tone="dark" follow={false}><input type="hidden" name="topic" value={lens.kind === "topic" ? `tag:${lens.topic}` : `field:${lens.fieldId}`} /></ActForm>}
            </div>
          </>
        )}
      </Room>
      {rows.length === 0 ? <EmptyState title={lens.kind === "following" ? "Follow a field or a topic" : "Nothing on the Wire yet"} what={lens.kind === "following" ? "Open a field or a topic and press Follow; this view narrows to it." : "Be the first to post."} /> : <div className="grid gap-3">{rows.map((p) => <PostCard quiet key={p.id} p={p} actor={actor} />)}</div>}
    </div>
  );
}
