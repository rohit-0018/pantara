import { redirect } from "next/navigation";
import { Fragment } from "react";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { feed, followsOf } from "@/modules/feed/queries";
import { wireExtras, lensCounts, dayRules, wireFlank } from "@/modules/feed/wire-queries";
import { postedBy } from "@/modules/jobs/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { Masthead } from "@/modules/feed/ui/wire/Masthead";
import { Composer } from "@/modules/feed/ui/wire/Composer";
import { WirePost, DayRule, WIRE_HUE } from "@/modules/feed/ui/wire/WirePost";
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

export const metadata = { title: "Wire" };

export default async function Wire({ searchParams }: { searchParams: Promise<{ lens?: string; topic?: string; field?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/wire");
  const lens = sp.topic ? { kind: "topic" as const, topic: sp.topic.slice(0, 40) } : fieldCode(sp.field) ? { kind: "field" as const, fieldId: fieldCode(sp.field)! } : sp.lens === "following" ? { kind: "following" as const } : sp.lens === "trending" ? { kind: "trending" as const } : { kind: "all" as const };
  const [rows, fields, follows, jobs, counts, flank, tape, typical, notices] = await Promise.all([feed(lens, actor), fieldCatalogue(), actor.companyId ? followsOf(actor.companyId) : [], actor.companyId ? postedBy(actor.companyId) : [], lensCounts(actor), wireFlank(actor), settledTape(actor), typicalPrices(), actor.companyId ? inbox(actor.personId, { kinds: WIRE_NOTICES, companyId: actor.companyId, limit: 5 }) : null]);
  // an address naming no lens says so, rather than quietly handing over Everything (pantara1 Wire)
  const unknownLens = sp.lens && !LENS_WORDS.includes(sp.lens) && lens.kind === "all" ? sp.lens.slice(0, 40) : null;
  const fieldName = lens.kind === "field" ? fields.find((f) => f.id === lens.fieldId)?.name ?? lens.fieldId : null;
  const empty = lens.kind === "following" ? (follows.length ? { title: "Nothing yet under what you follow", what: "No post carries a field or topic you follow. Everything shows every post." } : { title: "Follow a field or a topic", what: "Open a field or a topic and press Follow; this view narrows to it." })
    : lens.kind === "trending" ? { title: "Nothing is drawing replies or likes this week", what: "Trending ranks posts by the likes and replies they drew in the last seven days." }
    : lens.kind === "topic" ? { title: `Nothing under #${lens.topic} yet`, what: "A post that carries this topic shows here." }
    : lens.kind === "field" ? { title: `Nothing in ${fieldName} yet`, what: "A post that names this field shows here." }
    : { title: "Nothing on the Wire yet", what: "Be the first to post." };
  const extras = await wireExtras(rows, actor);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const days = dayRules(rows, actor.settings, counts.served);
  const ruled = lens.kind !== "trending"; // a ranked lens is not in time order, so it carries no day rules
  const head = gate(); // said once, here; every form below gives way quietly
  const total = lens.kind === "all" ? counts.everything : lens.kind === "following" ? counts.following : lens.kind === "trending" ? counts.trending : null;
  return (
    <div className="grid gap-6 pt-2">
      <Masthead lens={lens} counts={counts} fields={fields} follows={follows} canFollow={!!actor.companyId} gate={gate}
        clock={{ newestAt: rows[0] ? new Date(rows[0].created_at).getTime() : null, served: counts.served, today: days.today, reach: days.reach }} />
      {!head.ok && <WhyNot why={head.why} />}
      {/* the tape, as the Market draws it: what settled most recently, each against its field's typical price where one exists */}
      <SettledTape rows={tape.map((r) => { const t = typical.get(`${r.field_id}:${r.currency}`); return { ...r, delta: !r.demo && t && !t.thin && t.p50 ? Number(r.price - t.p50) / Number(t.p50) : null }; })} />
      {unknownLens && <p role="status" className="rounded-[16px] bg-sunk px-4 py-3 text-[13.5px]">There is no lens called <b className="font-semibold">“{unknownLens}”</b>. The Wire has three: Following, Trending and Everything. You are reading Everything.</p>}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
        <section aria-label="Posts" className="rounded-[40px] bg-surface overflow-hidden min-w-0 pb-3">
          {actor.companyId && <Composer me={actor.companyName ?? "You"} fields={fields} jobs={jobs} gate={canAct.ok ? allowed(actor, "feed.post", null) /* restricted: the composer gives way to the reason (27 S-5) */ : gate()} />}
          {lens.kind === "trending" && rows.length > 0 && <p className="px-4 md:px-6 py-3 text-[13px] border-b border-line-2" style={{ background: WIRE_HUE.room, color: WIRE_HUE.deep }}>Ranked by the likes and replies each post drew in the last seven days, not by time.</p>}
          {rows.length === 0 ? <div className="p-5"><EmptyState title={empty.title} what={empty.what} /></div> : rows.map((p, i) => {
            const rule = ruled ? days.at.get(i) : undefined;
            return (
              <Fragment key={p.id}>
                {rule && <DayRule label={rule.label} n={rule.n} first={i === 0} />}
                <div className={rule ? "" : "border-t border-line-2"}><WirePost quiet p={p} actor={actor} job={p.job_id ? extras.jobs.get(p.job_id) : undefined} replies={extras.replies.get(p.id)} served={counts.served} /></div>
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
