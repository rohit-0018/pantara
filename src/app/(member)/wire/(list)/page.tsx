import { OG_IMAGES } from "@/core/og";
import Link from "next/link";
import { Fragment } from "react";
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
import { WirePost, DayRule, WIRE_HUE } from "@/modules/feed/ui/wire/WirePost";
import { Arrive } from "@/ui/Fx";
import { Flank } from "@/modules/feed/ui/wire/Flank";
import { WhyNot } from "@/ui/WhyNot";
import { EmptyState } from "@/ui/EmptyState";
import { readParams, fieldCode } from "@/core/params";
import { settledTape } from "@/modules/jobs/market-queries";
import { typicalPrices } from "@/modules/prices/queries";
import { inbox } from "@/modules/notifications/queries";

// the notices the Wire itself causes: a reply to your post, an offer on the job a post carries (feed.reply, feed.offer)
const WIRE_NOTICES = ["post.replied", "request.offer"];
import { SettledTape } from "@/modules/jobs/ui/market/SettledTape";


const LENS_WORDS = ["following", "trending", "all", "everything"];

export const metadata = { title: "Wire", description: "The public feed on Pantara: companies post work, offers and news, each with its confirmed record beside its name.", openGraph: { images: OG_IMAGES, title: "Wire · Pantara", description: "The public feed on Pantara: companies post work, offers and news, each with its confirmed record beside its name." } };

export default async function Wire({ searchParams }: { searchParams: Promise<{ lens?: string; topic?: string; field?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer(); // signed out reads the Wire; every act asks to sign in (Scope p8 "a public feed"; Spec l.365)
  const lens = sp.topic ? { kind: "topic" as const, topic: sp.topic.slice(0, 40) } : fieldCode(sp.field) ? { kind: "field" as const, fieldId: fieldCode(sp.field)! } : sp.lens === "following" ? { kind: "following" as const } : sp.lens === "trending" ? { kind: "trending" as const } : { kind: "all" as const };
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
  const days = dayRules(rows, actor?.settings ?? DEFAULT_FMT, counts.served);
  const ruled = lens.kind !== "trending"; // a ranked lens is not in time order, so it carries no day rules
  const head = gate(); // said once, here; every form below gives way quietly
  const total = lens.kind === "all" ? counts.everything : lens.kind === "following" ? counts.following : lens.kind === "trending" ? counts.trending : null;
  return (
    // the page walks in (design/11 motion): the masthead, then the tape, then the posts and the flank; travel only
    <div className="grid gap-6 pt-2">
      <div className="arrive grid min-w-0"><Masthead lens={lens} counts={counts} fields={fields} follows={follows} canFollow={!!actor?.companyId} gate={gate}
        clock={{ newestAt: rows[0] ? new Date(rows[0].created_at).getTime() : null, served: counts.served, today: days.today, reach: days.reach }} /></div>
      {!actor ? <p className="rounded-[20px] bg-surface p-4 text-[13.5px] text-ink-2"><Link className="underline font-semibold text-ink" href="/enter?to=%2Fwire">Sign in</Link> or <Link className="underline font-semibold text-ink" href="/join?to=%2Fwire">join</Link> to post, reply, like, quote, offer to fill a job or follow a topic.</p>
        : !head.ok && <WhyNot why={head.why} />}
      {/* the tape, as the Market draws it: what settled most recently, each against its field's typical price where one exists */}
      <div className="arrive grid min-w-0" style={{ "--delay": "60ms" } as React.CSSProperties}><SettledTape rows={tape} typical={typical} /></div>
      {/* posts a day over the last 30 days (client call 2026-11-07); it draws nothing while the Wire has fewer than three posts */}
      <div className="arrive grid min-w-0 empty:hidden" style={{ "--delay": "75ms" } as React.CSSProperties}><WirePulse days={pulse} /></div>
      {unknownLens && <p role="status" className="rounded-[16px] bg-sunk px-4 py-3 text-[13.5px]">There is no lens called <b className="font-semibold">“{unknownLens}”</b>. The Wire has three: Following, Trending and Everything. You are reading Everything.</p>}
      <div className="arrive grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] items-start" style={{ "--delay": "90ms" } as React.CSSProperties}>
        <section aria-label="Posts" className="rounded-[40px] bg-surface overflow-hidden min-w-0 pb-3">
          {actor?.companyId && <Composer me={actor.companyName ?? "You"} fields={fields} jobs={jobs} gate={canAct.ok ? allowed(actor, "feed.post", null) /* restricted: the composer gives way to the reason (27 S-5) */ : gate()} />}
          {lens.kind === "trending" && rows.length > 0 && <p className="px-4 md:px-6 py-3 text-[13px] border-b border-line-2" style={{ background: WIRE_HUE.room, color: WIRE_HUE.deep }}>Ranked by the likes and replies each post drew in the last seven days, not by time.</p>}
          {rows.length === 0 ? <div className="p-5"><EmptyState title={empty.title} what={empty.what} /></div> : rows.map((p, i) => {
            const rule = ruled ? days.at.get(i) : undefined;
            return (
              <Fragment key={p.id}>
                {rule && <DayRule label={rule.label} n={rule.n} first={i === 0} />}
                <Arrive scope={`wire:${JSON.stringify(lens)}`} id={p.id} className={rule ? "" : "border-t border-line-2"}><WirePost quiet p={p} actor={actor} job={p.job_id ? extras.jobs.get(p.job_id) : undefined} replies={extras.replies.get(p.id)} served={counts.served} /></Arrive>
              </Fragment>
            );
          })}
          {rows.length > 0 && total !== null && <p className="px-4 md:px-6 pt-4 text-[12.5px] text-ink-3">{lens.kind === "trending" ? `The ${rows.length} posts with the most likes and replies in the last seven days.` : `Showing the newest ${rows.length} of ${total} in this lens.`}</p>}
        </section>
        <Flank f={flank} actor={actor} gate={gate} fields={fields} notices={notices} served={counts.served} />
      </div>
    </div>
  );
}
