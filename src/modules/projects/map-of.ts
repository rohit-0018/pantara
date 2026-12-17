// The map's nodes for one page: the project's jobs and, for the owner, its plan's bricks, said in the viewer's money and dates.
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { stateHue } from "@/ui/proto";
import { mapNodes, withSamples, type MapNode } from "./map";
import type { ProjectView } from "./project-queries";
import type { Workspace } from "./workspace-queries";

const DONE = new Set(["confirmed", "paid"]);
const ENDED = new Set(["withdrawn", "expired", "handed_back"]);

export function mapOf(p: ProjectView, ws: Workspace[], tz: Fmt, opts: { samples: boolean }): MapNode[] {
  const jobs = p.jobs.map((j) => ({
    id: j.id, code: j.code, title: j.title, state: j.state, label: stateHue(j.state).label, derived: j.derived, mine: j.mine,
    field_name: j.field_name, hue_solid: j.hue_solid, hue_deep: j.hue_deep, price: j.priceHidden ? "Price not shared" : fmt(j.price, j.currency), holder_name: j.holder_name,
    due: j.deadline && !DONE.has(j.state) && !ENDED.has(j.state) ? fmtDate(j.deadline, tz) : null, waitsOn: j.waitsOn, blockedBy: j.blockedBy, unseenBlockers: j.unseenBlockers, frees: j.frees,
  }));
  const bricks = ws.flatMap((w) => [...w.done, ...w.market]).map((b) => ({
    planId: b.planId, seq: b.seq, title: b.title, fieldName: b.fieldName, hue: { solid: b.hue.solid, deep: b.hue.deep }, after: b.after, postedJobId: b.postedJobId,
    // Pantara AI's piece is paid in credits, never in money (design/35 cycle 3: the map showed "£300 · Made by AI" for a 10-credit piece)
    price: b.ai?.by === "ai" && b.ai.mode !== "preview" ? (b.ai.credits ? `${b.ai.credits} credit${b.ai.credits === 1 ? "" : "s"}` : "Credits") : b.price === null ? null : fmt(BigInt(b.price), b.currency),
    ai: b.ai ? { by: b.ai.by, what: b.ai.what, work: b.ai.work } : null, ...(b.yours && { yours: { done: b.yours.done } }), ...(b.locked && { locked: true }),
  }));
  const nodes = mapNodes(jobs, p.deps, bricks);
  return opts.samples ? withSamples(nodes, `/studio?project=${p.id}`) : nodes;
}
