import { OG_IMAGES } from "@/core/og";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { postWithReplies } from "@/modules/feed/queries";
import { wireExtras, servedAt } from "@/modules/feed/wire-queries";
import { WirePost, Replies, Monogram } from "@/modules/feed/ui/wire/WirePost";
import { Poster } from "@/modules/feed/ui/wire/Flank";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { replyAction } from "@/app/_actions/feed";

// the list's columns (wire/(list)/page), so the post sits where it sat in the feed: the post and its replies in the 600px column with a
// hairline down each side, who posted it in the side column beside it, as X's post page draws "Relevant people"
const COLUMNS = "mx-auto grid w-full max-w-[982px] grid-cols-[minmax(0,600px)] lg:grid-cols-[minmax(0,600px)_350px] justify-center gap-x-8 gap-y-6 items-start";
const STICK = { bar: "lg:sticky lg:top-[56px] lg:pt-3", none: "lg:sticky lg:top-0 lg:pt-3" } as const;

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
  const here = encodeURIComponent(`/wire/${p.id}`);
  return (
    <div className={COLUMNS}>
      <section aria-label="Post" className="min-w-0 max-sm:-mx-4 sm:border-x border-line lg:min-h-[calc(100dvh-56px)] pb-10">
        {/* X's post page: a bar that stays at the top with the way back and the word Post */}
        <header className={`sticky ${actor ? "top-[56px]" : "top-0"} z-20 flex items-center gap-6 h-[53px] px-4 border-b border-line bg-paper/85 backdrop-blur-md`}>
          <Link href="/wire" aria-label="Back to the Wire" title="Back to the Wire" className="-ml-2 grid place-items-center size-[34px] rounded-full text-ink transition-colors hover:bg-[color-mix(in_srgb,var(--color-ink)_8%,transparent)]">
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
          </Link>
          <span className="text-[20px] font-[800] tracking-[-0.01em]">Post</span>
        </header>
        {!actor ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-3 border-b border-line">
            <p className="flex-1 min-w-[220px] text-[15px] leading-5 text-ink-2">Sign in or join to reply, like, quote or offer to fill its job.</p>
            <span className="flex gap-2">
              <Link className="inline-flex items-center h-9 px-4 rounded-full border border-line text-[15px] font-bold text-ink transition-colors hover:bg-[color:var(--tint-brand)]" href={`/enter?to=${here}`}>Sign in</Link>
              <Link className="inline-flex items-center h-9 px-4 rounded-full bg-brand text-[15px] font-bold text-[#1b1420] transition-colors hover:bg-brand-lo" href={`/join?to=${here}`}>Join</Link>
            </span>
          </div>
        ) : !canAct.ok ? <div className="px-4 py-3 border-b border-line"><WhyNot why={canAct.why} /></div> : !canPost.ok && actor.companyId && <div className="px-4 py-3 border-b border-line"><WhyNot why={canPost.why} /></div>}
        <WirePost quiet p={p} actor={actor} job={p.job_id ? extras.jobs.get(p.job_id) : undefined} served={served} full headline />
        {/* X's reply box under the post: your mark, the words, and Reply greyed until there are some */}
        {actor?.companyId && canPost.ok && !p.tombstone && (
          <div id="reply" className="grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 px-4 py-3 border-b border-line scroll-mt-[120px]">
            <Monogram name={actor.companyName ?? "You"} size={40} hue={{ room: "var(--color-held-room)", deep: "var(--color-held-deep)" }} />
            <ActForm gate={canPost} action={replyAction} submit="Reply" tone="brand" className="wire-compose grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 items-center min-w-0 [&>div:last-child]:mt-0 [&>div:last-child]:max-w-[240px] [&>div:last-child]:justify-end">
              <input type="hidden" name="parentId" value={p.id} />
              <label className="min-w-0"><span className="sr-only">Your reply</span><textarea name="body" rows={1} required maxLength={2000} placeholder="Post your reply" className="block w-full min-h-10 max-h-48 bg-transparent py-2 text-[17px] leading-6 text-ink placeholder:text-ink-3 outline-none resize-none" /></label>
            </ActForm>
          </div>
        )}
        <Replies title="Replies" count={p.replies.filter((r) => !r.tombstone).length /* a removed reply stays as a note, not a reply (Q29) */}>
          {p.tombstone && <p className="px-4 py-3 border-b border-line text-[13px] text-ink-3">The post was removed, so it takes no new replies; the ones it had stay.</p>}
          {p.replies.map((r) => <WirePost quiet key={r.id} p={r} actor={actor} served={served} full reply />)}
        </Replies>
      </section>
      <div className={`grid gap-4 content-start min-w-0 ${actor ? STICK.bar : STICK.none}`}>
        <Poster a={{ name: p.company_name, handle: p.company_handle, face: p.company_face, badges: p.badges, score: p.company_score, delivered: p.delivered, demo: p.demo }} />
      </div>
    </div>
  );
}
