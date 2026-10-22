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
import { WirePost, DayRule } from "@/modules/feed/ui/wire/WirePost";
import { Flank } from "@/modules/feed/ui/wire/Flank";
import { WhyNot } from "@/ui/WhyNot";
import { EmptyState } from "@/ui/EmptyState";
import { readParams, fieldCode } from "@/core/params";

export const metadata = { title: "Wire" };

export default async function Wire({ searchParams }: { searchParams: Promise<{ lens?: string; topic?: string; field?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/wire");
  const lens = sp.topic ? { kind: "topic" as const, topic: sp.topic.slice(0, 40) } : fieldCode(sp.field) ? { kind: "field" as const, fieldId: fieldCode(sp.field)! } : sp.lens === "following" ? { kind: "following" as const } : sp.lens === "trending" ? { kind: "trending" as const } : { kind: "all" as const };
  const [rows, fields, follows, jobs, counts, flank] = await Promise.all([feed(lens, actor), fieldCatalogue(), actor.companyId ? followsOf(actor.companyId) : [], actor.companyId ? postedBy(actor.companyId) : [], lensCounts(actor), wireFlank(actor)]);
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
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
        <section aria-label="Posts" className="rounded-[40px] bg-surface overflow-hidden min-w-0 pb-3">
          {actor.companyId && <Composer me={actor.companyName ?? "You"} fields={fields} jobs={jobs} gate={canAct.ok ? allowed(actor, "feed.post", null) /* restricted: the composer gives way to the reason (27 S-5) */ : gate()} />}
          {rows.length === 0 ? <div className="p-5"><EmptyState title={lens.kind === "following" ? "Follow a field or a topic" : lens.kind === "trending" ? "Nothing is drawing replies or likes this week" : "Nothing on the Wire yet"} what={lens.kind === "following" ? "Open a field or a topic and press Follow; this view narrows to it." : lens.kind === "trending" ? "Trending ranks posts by the likes and replies they drew in the last seven days." : "Be the first to post."} /></div> : rows.map((p, i) => {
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
        <Flank f={flank} actor={actor} gate={gate} fields={fields} />
      </div>
    </div>
  );
}
