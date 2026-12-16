// What a brick wears beyond its map node (client call 2026-11-26, 12:53 and 30:51): its card look (the job's picture, or its field's
// colours for a brick not posted yet), its checks, the Pantara AI and Optional tags side by side, and the finished piece Pantara AI
// made for it. Pure: the page hands in the looks and the jobs' checks it read, the plan's bricks say the rest.
import type { CSSProperties } from "react";
import type { ProjectView } from "../../project-queries";
import type { Workspace } from "../../workspace-queries";
import { workIdOf } from "../map-model";

export type Check = { text: string; met: boolean };
/** Pantara AI's part in a brick: it can do it (the market does for now), it does it, or it makes a preview beside the market's build. */
export type AiTag = "can" | "does" | "preview";
export type BrickExtra = {
  /** the card's still: the job's picture, or its field's own colours */ look?: CSSProperties;
  /** null: nothing to read (a step this viewer cannot see in full) */ checks: Check[] | null;
  ai: AiTag | null; optional: boolean;
  /** the finished piece Pantara AI made for it, opened in place */ result: { workId: string } | null;
  /** who does it and why, as its plan says it (Checklist 29) */ doer?: { label: string; why: string } | null;
};

const aiTag = (ai: { can: boolean; mode?: string; by: string } | null | undefined): AiTag | null =>
  !ai?.can ? null : ai.mode === "preview" ? "preview" : ai.by === "ai" ? "does" : "can";

/** Every node's extras by its map id: a job by its id, a plan brick not posted by `planId:seq`. */
export function brickExtras(p: Pick<ProjectView, "jobs">, ws: Workspace[], looks: Record<string, CSSProperties>, jobChecks: Record<string, Check[]>): Record<string, BrickExtra> {
  const out: Record<string, BrickExtra> = {};
  const inProject = new Set(p.jobs.map((j) => j.id));
  for (const j of p.jobs) out[j.id] = { look: looks[j.id], checks: jobChecks[j.id] ?? null, ai: null, optional: false, result: null };
  for (const w of ws) for (const b of w.bricks ?? [...w.done, ...w.market]) {
    if (b.postedJobId && !inProject.has(b.postedJobId)) continue; // its job left the project: it is not drawn
    const id = b.postedJobId ?? `${b.planId}:${b.seq}`;
    const work = b.ai?.work?.state === "done" ? workIdOf(b.ai.work.href) : null;
    const was = out[id];
    out[id] = {
      look: was?.look ?? looks[id],
      // a posted brick's checks are its job's, ticked by the two sides; a brick not posted yet has its plan's, none met
      checks: was?.checks ?? (b.postedJobId ? null : b.criteria.map((text) => ({ text, met: false }))),
      ai: aiTag(b.ai), optional: !!b.optional, result: work ? { workId: work } : null,
      doer: b.doer ? { label: b.doer.label, why: b.doer.why } : null,
    };
  }
  return out;
}

/** A job's checks as its page reads them: met once both sides ticked it, or every one once the job closed. */
export function checksOf(criteria: unknown, ticks: { criterion: number; by_company_id: string }[], job: { state: string; company_id: string; holder_company_id: string | null }): Check[] {
  const closed = job.state === "confirmed" || job.state === "paid";
  const by = (i: number, co: string | null) => !!co && ticks.some((t) => t.criterion === i && t.by_company_id === co);
  // a tick names its criterion by its place in the job's list, so the place is read before any blank is left out
  return (Array.isArray(criteria) ? criteria : []).map((c, i) => ({ text: typeof c === "string" ? c : (c as { text?: unknown } | null)?.text, i }))
    .filter((c): c is { text: string; i: number } => typeof c.text === "string" && c.text.trim().length > 0)
    .map(({ text, i }) => ({ text, met: closed || (by(i, job.company_id) && by(i, job.holder_company_id)) }));
}
