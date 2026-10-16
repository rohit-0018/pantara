import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { postWithReplies } from "@/modules/feed/queries";
import { wireExtras, servedAt } from "@/modules/feed/wire-queries";
import { WirePost } from "@/modules/feed/ui/wire/WirePost";
import { Band } from "@/ui/proto";
import { Field, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { replyAction } from "@/app/_actions/feed";

export default async function Post({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/wire/${id}`);
  const p = await postWithReplies(id, actor);
  if (!p) notFound();
  const extras = await wireExtras([p]);
  const served = servedAt();
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-5 pt-2 max-w-[860px]">
      <Link href="/wire" className="text-[13px] font-semibold text-ink-2 hover:underline justify-self-start">← The Wire</Link>
      <section aria-label="Post" className="rounded-[40px] bg-surface overflow-hidden py-2">
        <WirePost p={p} actor={actor} job={p.job_id ? extras.jobs.get(p.job_id) : undefined} served={served} full />
      </section>
      <Band title="Replies" count={p.replies.length} hue="var(--color-d-sc)">
        {p.replies.length > 0 && <div className="rounded-[20px] bg-surface overflow-hidden divide-y divide-line-2">{p.replies.map((r) => <WirePost key={r.id} p={r} actor={actor} served={served} full reply />)}</div>}
        {actor.companyId && <div className="rounded-[20px] bg-surface p-5"><ActForm gate={canAct} action={replyAction} submit="Reply" tone="dark" className="grid gap-2"><input type="hidden" name="parentId" value={p.id} /><Field label="Your reply"><Textarea name="body" rows={2} required maxLength={2000} className="min-h-[80px]" /></Field></ActForm></div>}
      </Band>
    </div>
  );
}
