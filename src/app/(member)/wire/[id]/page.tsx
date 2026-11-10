import { OG_IMAGES } from "@/core/og";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { postWithReplies } from "@/modules/feed/queries";
import { wireExtras, servedAt } from "@/modules/feed/wire-queries";
import { WirePost } from "@/modules/feed/ui/wire/WirePost";
import { Band } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { replyAction } from "@/app/_actions/feed";
import "./wire-depth.css";

/** Named for who said it and how it starts (25 X-5); a shared link previews it as a stranger reads it. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = /^[0-9a-f-]{36}$/.test(id) ? await postWithReplies(id, null) : null;
  if (!p) return { title: "Wire" };
  const body = p.body?.trim().replace(/\s+/g, " ") ?? "";
  const title = body ? `${p.company_name}: ${body.length > 60 ? `${body.slice(0, 60)}…` : body} · Wire` : `A removed post · Wire`;
  const description = body ? (body.length > 200 ? `${body.slice(0, 200)}…` : body) : "A post on the Pantara Wire.";
  return { title, description, openGraph: { images: OG_IMAGES, title, description, type: "article" }, twitter: { card: "summary", title, description } };
}

export default async function Post({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const actor = await viewer(); // signed out reads the post and its replies; acting asks to sign in (Spec l.365)
  const p = await postWithReplies(id, actor);
  if (!p) notFound();
  const extras = await wireExtras([p], actor);
  const served = servedAt();
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const canPost = allowed(actor, "feed.post", null); // a restricted company reads and likes, but posts, replies, quotes and offers nothing (27 S-5)
  return (
    <div className="grid gap-5 pt-2 max-w-[860px]">
      <Link href="/wire" className="text-[13px] font-semibold text-ink-2 hover:underline justify-self-start">← The Wire</Link>
      {!actor ? <p className="rounded-[20px] bg-surface p-4 text-[13.5px] text-ink-2"><Link className="underline font-semibold text-ink" href={`/enter?to=${encodeURIComponent(`/wire/${p.id}`)}`}>Sign in</Link> or <Link className="underline font-semibold text-ink" href={`/join?to=${encodeURIComponent(`/wire/${p.id}`)}`}>join</Link> to reply, like, quote or offer to fill its job.</p>
        : !canAct.ok ? <WhyNot why={canAct.why} /> : !canPost.ok && actor.companyId && <WhyNot why={canPost.why} />}
      <section aria-label="Post" className="wire-post rounded-[40px] bg-surface overflow-hidden py-2">
        <WirePost quiet p={p} actor={actor} job={p.job_id ? extras.jobs.get(p.job_id) : undefined} served={served} full headline />
      </section>
      <Band title="Replies" count={p.replies.filter((r) => !r.tombstone).length /* a removed reply stays as a note, not a reply (Q29) */} hue="var(--color-d-sc)">
        {p.tombstone && <p className="text-[13px] text-ink-3">The post was removed, so it takes no new replies; the ones it had stay.</p>}
        {actor?.companyId && canPost.ok && !p.tombstone && <div className="wire-reply-box rounded-[20px] bg-surface p-4 md:p-5"><ActForm gate={canPost} action={replyAction} submit="Reply" tone="dark" className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-start [&>div]:mt-0 [&>div]:max-w-[240px]"><input type="hidden" name="parentId" value={p.id} /><label className="min-w-0"><span className="sr-only">Your reply</span><textarea name="body" rows={1} required maxLength={2000} placeholder="Write a reply" className="w-full min-h-11 h-11 max-h-48 rounded-[22px] bg-sunk px-4 py-2.5 text-[14.5px] text-ink placeholder:text-ink-3 outline-none focus:ring-2 focus:ring-brand resize-y" /></label></ActForm></div>}
        {p.replies.length > 0 ? <div className="wire-replies rounded-[20px] bg-surface overflow-hidden divide-y divide-line-2">{p.replies.map((r) => <WirePost quiet key={r.id} p={r} actor={actor} served={served} full reply />)}</div> : null}
      </Band>
    </div>
  );
}
