import { OG_IMAGES } from "@/core/og";
import Link from "next/link";
import { DEFAULT_FMT } from "@/core/when";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { feed, followsOf, wirePulse } from "@/modules/feed/queries";
import { WirePulse } from "@/modules/feed/ui/wire/WirePulse";
import { wireExtras, lensCounts, dayRules, wireFlank } from "@/modules/feed/wire-queries";
import { postedBy } from "@/modules/jobs/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { Masthead } from "@/modules/feed/ui/wire/Masthead";
import { Composer } from "@/modules/feed/ui/wire/Composer";
import { WirePost } from "@/modules/feed/ui/wire/WirePost";
import { Arrive } from "@/ui/Fx";
import { Flank } from "@/modules/feed/ui/wire/Flank";
import { WhyNot } from "@/ui/WhyNot";
import { EmptyState } from "@/ui/EmptyState";
import { readParams, fieldCode } from "@/core/params";
import { settledTape } from "@/modules/jobs/market-queries";
import { typicalPrices } from "@/modules/prices/queries";
import { inbox } from "@/modules/notifications/queries";
import { SettledTape } from "@/modules/jobs/ui/market/SettledTape";

// the notices the Wire itself causes: a reply to your post, an offer on the job a post carries (feed.reply, feed.offer)
const WIRE_NOTICES = ["post.replied", "request.offer"];
const LENS_WORDS = ["foryou", "following", "trending", "all", "everything"];
// X's home timeline beside Pantara's own rail (user 2026-11-27): the posts in one 600px column with a hairline down each side, the side
// column 350px wide and 24px from it (it was 32px: client call 2026-11-26, 34:30 "too much space between that"); under lg the side column
// follows the posts, and on a phone the posts run to the screen's edges
const COLUMNS = "mx-auto grid w-full max-w-[974px] grid-cols-[minmax(0,600px)] lg:grid-cols-[minmax(0,600px)_350px] justify-center gap-x-6 gap-y-5 items-start";
// the side column stays in view while the posts scroll, as the Market's does: taller than the screen it scrolls inside itself with no bar
// drawn; signed in it sticks just under the member's sticky top bar (56px), signed out that bar scrolls away
const STICK = { bar: "lg:sticky lg:top-[56px] lg:max-h-[calc(100dvh-56px)] lg:overflow-y-auto noscroll lg:-mx-1 lg:px-1 lg:pt-3 lg:pb-6", none: "lg:sticky lg:top-0 lg:max-h-dvh lg:overflow-y-auto noscroll lg:-mx-1 lg:px-1 lg:pt-3 lg:pb-6" } as const;

export const metadata = { title: "Wire", description: "The public feed on Pantara: companies post work, offers and news, each with its confirmed record beside its name.", openGraph: { images: OG_IMAGES, title: "Wire · Pantara", description: "The public feed on Pantara: companies post work, offers and news, each with its confirmed record beside its name." } };

export default async function Wire({ searchParams }: { searchParams: Promise<{ lens?: string; topic?: string; field?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer(); // signed out reads the Wire; every act asks to sign in (Scope p8 "a public feed"; Spec l.365)
  const lens = sp.topic ? { kind: "topic" as const, topic: sp.topic.slice(0, 40) } : fieldCode(sp.field) ? { kind: "field" as const, fieldId: fieldCode(sp.field)! } : sp.lens === "foryou" && actor?.companyId ? { kind: "foryou" as const } : sp.lens === "following" ? { kind: "following" as const } : sp.lens === "trending" ? { kind: "trending" as const } : { kind: "all" as const };
  const [rows, fields, follows, jobs, counts, flank, tape, typical, notices] = await Promise.all([feed(lens, actor), fieldCatalogue(), actor?.companyId ? followsOf(actor.companyId) : [], actor?.companyId ? postedBy(actor.companyId) : [], lensCounts(actor), wireFlank(actor), settledTape(actor), typicalPrices(), actor?.companyId ? inbox(actor.personId, { kinds: WIRE_NOTICES, companyId: actor.companyId, limit: 5 }) : null]);
  // an address naming no lens says so, rather than quietly handing over Everything (pantara1 Wire)
  const unknownLens = sp.lens && !LENS_WORDS.includes(sp.lens) && lens.kind === "all" ? sp.lens.slice(0, 40) : null;
  const fieldName = lens.kind === "field" ? fields.find((f) => f.id === lens.fieldId)?.name ?? lens.fieldId : null;
  const empty = lens.kind === "following" ? (follows.length ? { title: "Nothing yet under what you follow", what: "No post carries a field or topic you follow. Everything shows every post." } : { title: "Follow a field or a topic", what: "Open a field or a topic and press Follow; this view narrows to it." })
    : lens.kind === "trending" ? { title: "Nothing is drawing replies or likes this week", what: "Trending ranks posts by the likes and replies they drew in the last seven days." }
    : lens.kind === "topic" ? { title: `Nothing under #${lens.topic} yet`, what: "A post that carries this topic shows here." }
    : lens.kind === "field" ? { title: `Nothing in ${fieldName} yet`, what: "A post that names this field shows here." }
    : { title: "Nothing on the Wire yet", what: "Be the first to post." };
  const [extras, pulse] = await Promise.all([wireExtras(rows, actor), wirePulse()]);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const days = dayRules(rows, actor?.settings ?? DEFAULT_FMT, counts.served); // what the clock says: posts today, how far back the list reaches
  const head = gate(); // said once, here; every form below gives way quietly
  const total = lens.kind === "all" ? counts.everything : lens.kind === "following" ? counts.following : lens.kind === "trending" ? counts.trending : null;
  return (
    // the page walks in (design/11 motion): the posts, then the side column; travel only
    <div className={COLUMNS}>
      <section aria-label="Posts" className="arrive min-w-0 max-sm:-mx-4 sm:border-x border-line lg:min-h-[calc(100dvh-56px)] pb-10">
        <Masthead lens={lens} counts={counts} fields={fields} follows={follows} canFollow={!!actor?.companyId} gate={gate} stick={actor ? "top-[56px]" : "top-0"} />
        {!actor ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-3 border-b border-line">
            <p className="flex-1 min-w-[220px] text-[15px] leading-5 text-ink-2">Sign in or join to post, reply, like, quote, offer to fill a job or follow a topic.</p>
            <span className="flex gap-2">
              <Link className="inline-flex items-center h-9 px-4 rounded-full border border-line text-[15px] font-bold text-ink transition-colors hover:bg-[color:var(--tint-brand)]" href="/enter?to=%2Fwire">Sign in</Link>
              <Link className="inline-flex items-center h-9 px-4 rounded-full bg-brand text-[15px] font-bold text-[#1b1420] transition-colors hover:bg-brand-lo" href="/join?to=%2Fwire">Join</Link>
            </span>
          </div>
        ) : !head.ok && <div className="px-4 py-3 border-b border-line"><WhyNot why={head.why} /></div>}
        {unknownLens && <p role="status" className="px-4 py-3 border-b border-line text-[15px] leading-5 text-ink-2">There is no lens called <b className="font-semibold text-ink">“{unknownLens}”</b>. The Wire has three: Following, Trending and Everything. You are reading Everything.</p>}
        {actor?.companyId && <Composer me={actor.companyName ?? "You"} fields={fields} jobs={jobs} gate={canAct.ok ? allowed(actor, "feed.post", null) /* restricted: the composer gives way to the reason (27 S-5) */ : gate()} />}
        {lens.kind === "trending" && rows.length > 0 && <p className="px-4 py-2 border-b border-line text-[13px] text-ink-2">Most liked and replied to in the last seven days.</p>}
        {lens.kind === "foryou" && rows.length > 0 && <p className="px-4 py-2 border-b border-line text-[13px] text-ink-2">Picked for you from the last two weeks: replies count most, then who you follow, who you have worked with and trust. Newer first.</p>}
        {/* the first rows rise in one after another as the page opens (travel only: each is readable from its first frame); a post that
            arrives later drops in on its own (Arrive) */}
        {rows.length === 0 ? <div className="p-4"><EmptyState title={empty.title} what={empty.what} /></div> : rows.map((p, i) => (
          <div key={p.id} className="arrive" style={{ "--delay": `${80 + Math.min(i, 10) * 45}ms` } as React.CSSProperties}>
            <Arrive scope={`wire:${JSON.stringify(lens)}`} id={p.id}><WirePost quiet p={p} actor={actor} job={p.job_id ? extras.jobs.get(p.job_id) : undefined} replies={extras.replies.get(p.id)} served={counts.served} follows={follows} /></Arrive>
          </div>
        ))}
        {rows.length > 0 && total !== null && <p className="px-4 pt-5 text-center text-[13px] text-ink-2">{lens.kind === "trending" ? `The ${rows.length} most liked and replied to this week.` : `The newest ${rows.length} of ${total}.`}</p>}
      </section>
      {/* what used to sit over the feed (the tape of what settled, the clock and the posts-a-day chart) heads the side column now */}
      <div className={`arrive grid gap-3 content-start min-w-0 ${actor ? STICK.bar : STICK.none}`} style={{ "--delay": "90ms" } as React.CSSProperties}>
        <SettledTape rows={tape} typical={typical} />
        <WirePulse days={pulse} clock={{ newestAt: rows[0] ? new Date(rows[0].created_at).getTime() : null, served: counts.served, today: days.today, reach: days.reach }} />
        <Flank f={flank} actor={actor} gate={gate} fields={fields} notices={notices} served={counts.served} />
      </div>
    </div>
  );
}
