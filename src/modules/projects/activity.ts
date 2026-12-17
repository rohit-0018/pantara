// What each thing that happened on a project reads as, on the project's Activity (client call 2026-12-07: action records, reviewed in the
// project). Pure. Only what is named here is shown: an event with no words is bookkeeping (activity.test.ts holds the job words to the list).
import { ALERTS, type AlertKind } from "./briefs";

type Data = Record<string, unknown>;
const ROUTE_LABEL: Record<string, string> = { team: "your team", known: "people you know", chosen: "your choice", market: "the Market", contest: "a contest", capital: "the Capital tab" };
type Words = string | ((d: Data) => string);

const CHANGED: [string, string][] = [["brief", "Brief edited"], ["added", "Job added"], ["removed", "Job taken out"], ["order", "Order changed"], ["dependency", "Order changed"], ["undepend", "Order changed"]];

export const ACTIVITY: Record<string, Words> = {
  "project.created": "Project started",
  "project.changed": (d) => CHANGED.find(([k]) => k in d)?.[1] ?? "Project edited",
  "project.invited": "Company invited to the project", "project.joined": "Joined the project", "project.declined": "Declined the project",
  "project.document_added": "Document added", "project.document_removed": "Document removed",
  "project.venture_brief_edited": "Venture brief edited", "project.instructions_set": "Instructions for Pantara AI changed", "project.venture_brief_filled": "Venture brief suggestions made from the project", "project.venture_brief_proposed": "Change to the venture brief proposed",
  "project.venture_brief_accepted": "Proposed brief change accepted", "project.venture_brief_dismissed": "Proposed brief change dismissed",
  "project.sold_added": "Sale added", "project.sold_removed": "Sale taken out",
  "pot.set": (d) => (d.before ? `Pot changed: ${String(d.name ?? "")}` : `Pot set up: ${String(d.name ?? "")}`), "pot.removed": (d) => `Pot removed: ${String(d.name ?? "")}`, "pot.undone": (d) => `Pot change undone: ${String(d.name ?? "")}`,
  "estimates.set": "Money estimates changed", "plan_result.set": (d) => `Result recorded: ${String(d.plan ?? "")}, ${String(d.count ?? "")} ${String(d.unit ?? "")}`,
  "rule.set": (d) => (d.switched ? `Rule switched ${d.switched === "on" ? "on" : "off"}: ${String(d.name ?? "")}` : d.before ? `Rule changed: ${String(d.name ?? "")}` : `Rule set: ${String(d.name ?? "")}`), "rule.removed": (d) => `Rule removed: ${String(d.name ?? "")}`, "rule.undone": (d) => `Rule change undone: ${String(d.name ?? "")}`,
  "rule.crossed": (d) => `Rule crossed: ${String(d.rule ?? "")} (${String(d.found ?? "")})`, "rule.worked": (d) => `${d.auto ? "By Rule" : "From a Rule"}: posted ${String(d.code ?? "")}`, "rule.put_off": (d) => `Rule work put off: ${String(d.work ?? d.name ?? "")}`,
  "project.briefs_set": (d) => `Briefs: weekly ${d.weekly ? "on" : "off"}, daily ${d.daily ? "on" : "off"}`, "project.alert_set": (d) => `Alert switched ${d.on ? "on" : "off"}: ${ALERTS[d.kind as AlertKind]?.label ?? String(d.kind ?? "")}`,
  "studio.decomposed": (d) => `Plan made${typeof d.rows === "number" ? `: ${d.rows} bricks` : ""}`, "studio.plan_tailored": "Plan fitted to the answers",
  "studio.plan_saved": "Plan edited", "studio.rows_edited": "Bricks edited", "studio.budget_fitted": "Prices fitted to the budget",
  "studio.row_by": (d) => (d.by === "ai" ? "Brick moved to Pantara AI" : "Brick moved to the Market"), "studio.row_routed": (d) => (d.pick ? `Brick to be offered to ${ROUTE_LABEL[String(d.pick)] ?? "your choice"} first` : "Brick route back to your switches"),
  "studio.ai_work_started": "Pantara AI started", "work.done": "Pantara AI finished", "work.failed": "Pantara AI could not finish",
  "job.posted": "Posted", "job.edited": "Job edited", "job.withdrawn": "Withdrawn", "job.taken_down": "Taken down by Pantara", "job.reposted": "Posted again",
  "job.invited": "Company invited to a job", "job.invitation_declined": "Job invitation declined", "job.entered": "Entry sent", "job.entry_withdrawn": "Entry withdrawn", "job.winner_picked": "Winner picked",
  "job.take_requested": "Asked to take it", "job.accepted": "Job taken", "job.counter_offered": "Counter-offer made", "job.counter_decided": "Counter-offer decided",
  "job.question": "Question asked", "job.answered": "Question answered", "job.delivered": "Delivered", "job.confirmed_by": "Confirmed by one side", "job.confirmed": "Confirmed by both sides",
  "job.handed_back": "Handed back", "job.handed_on": "Handed on", "job.cancel_asked": "Asked to cancel", "job.cancelled": "Cancelled", "job.overdue": "Past its deadline", "job.expired": "Expired",
  "job.change_asked": "Change to its terms asked", "job.change_decided": "Change to its terms decided", "job.change_withdrawn": "Change to its terms taken back",
  "extra.asked": "Payment on top asked for", "extra.held": "Payment on top paid in", "extra.dropped": "Bonus dropped", "price.cut": "Lower price given back",
  "job.disputed": "Disputed", "dispute.decided": "Dispute decided", "job.paid": "Settled",
  // routing (Checklist 49-51, 55): where the job was offered, its 48-hour waits and what came of them
  "job.routed": (d) => (d.held ? `Routed to ${ROUTE_LABEL[String(d.step)] ?? "its route"}: offered once the step before is done` : d.until ? `Offered to ${ROUTE_LABEL[String(d.step)] ?? "its route"} for 48 hours` : `Routed to ${ROUTE_LABEL[String(d.step)] ?? "the Market"}`),
  "job.route_moved": (d) => `${d.why === "time" ? "Nobody took it in 48 hours: moved on" : "Route changed"} to ${ROUTE_LABEL[String(d.to)] ?? "the next step"}`,
  "job.route_waiting": "Nobody took it in 48 hours: waiting on you", "job.team_taken": "Taken by your team", "job.team_done": "Done by your team (no fee)",
  "job.supplier_invited": "Supplier invited by email", "job.supplier_joined": "Invited supplier joined",
};
export const ACTIVITY_NAMES = Object.keys(ACTIVITY);

export function activityWords(name: string, data: unknown): string {
  const w = ACTIVITY[name];
  return typeof w === "function" ? w((data && typeof data === "object" ? data : {}) as Data) : w ?? "";
}

/** A page's place in the log: the time as Postgres wrote it (a Date would drop its microseconds and repeat or skip rows) and the row's id. */
export type Cursor = { at: string; id: string };
export const cursorText = (c: Cursor) => `${c.at}_${c.id}`;
export function cursorFrom(v: unknown): Cursor | null {
  const m = typeof v === "string" ? /^(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d(?:\.\d{1,6})?)_([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/.exec(v) : null;
  return m && !Number.isNaN(Date.parse(`${m[1]!.replace(" ", "T")}Z`)) ? { at: m[1]!, id: m[2]! } : null;
}
