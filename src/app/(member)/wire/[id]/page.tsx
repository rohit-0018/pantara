import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { postWithReplies } from "@/modules/feed/queries";
import { PostCard } from "@/modules/feed/ui/PostCard";
import { Room, Meta, Field, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { replyAction } from "@/app/_actions/feed";

export default async function Post({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/wire/${id}`);
  const p = await postWithReplies(id, actor);
  if (!p) notFound();
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-4 pt-2 max-w-[860px]">
      <PostCard p={p} actor={actor} full />
      <Room>
        <Meta>Replies · {p.replies.length}</Meta>
        <div className="grid gap-2 mt-2">{p.replies.map((r) => <PostCard key={r.id} p={r} actor={actor} full />)}</div>
        {actor.companyId && <ActForm gate={canAct} action={replyAction} submit="Reply" tone="dark" className="mt-3 grid gap-2"><input type="hidden" name="parentId" value={p.id} /><Field label="Your reply"><Textarea name="body" aria-label="Body" rows={2} required maxLength={2000} /></Field></ActForm>}
      </Room>
    </div>
  );
}
