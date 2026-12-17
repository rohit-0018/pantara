// Each brick's card as the Market draws it, still (client call 2026-11-26, 30:51), for the project page and each plan's page: a job's own
// picture through its page's read (its visibility applies), a brick not posted yet in its field's colours; and each job's checks, met once
// both sides ticked them.
import type { CSSProperties } from "react";
import type { viewer } from "@/core/session";
import { jobByCode, criterionTicksOf } from "@/modules/jobs/queries";
import { cardThumb } from "@/modules/jobs/ui/card-bg";
import { checksOf, type Check } from "@/modules/projects/ui/brick/extras";
import type { ProjectView } from "@/modules/projects/project-queries";
import type { Workspace } from "@/modules/projects/workspace-queries";

const LOOKED = 40; // the most jobs whose pictures and checks one page reads
const AT_ONCE = 6; // read a few at a time, so a long project never takes every connection
const TICKED = new Set(["accepted", "delivered", "disputed"]); // only work in hand has ticks to read: a closed job met every check

export async function jobCards(p: ProjectView, actor: NonNullable<Awaited<ReturnType<typeof viewer>>>) {
  const looks: Record<string, CSSProperties> = {}, checks: Record<string, Check[]> = {};
  const jobs = p.jobs.slice(0, LOOKED);
  for (let i = 0; i < jobs.length; i += AT_ONCE) {
    await Promise.all(jobs.slice(i, i + AT_ONCE).map(async (j) => {
      const job = await jobByCode(j.code, actor);
      looks[j.id] = cardThumb(job?.card_bg ?? null, { solid: j.hue_solid, deep: j.hue_deep }, j.code, { foot: false });
      if (job) checks[j.id] = checksOf(job.criteria, TICKED.has(job.state) ? await criterionTicksOf(job.id, actor) : [], job);
    }));
  }
  return { looks, checks };
}

export const brickLooks = (ws: Workspace[], looks: Record<string, CSSProperties>) => {
  for (const w of ws) for (const b of w.bricks ?? [...w.done, ...w.market]) if (!b.postedJobId) looks[`${b.planId}:${b.seq}`] = cardThumb(null, { solid: b.hue.solid, deep: b.hue.deep }, null, { foot: false });
  return looks;
};
