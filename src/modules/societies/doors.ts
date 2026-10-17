// Door kinds are data; evaluators are code registered by name. The gauge and the door read the same number (SPEC §Societies · 4, U1, U2).
import type { Kysely } from "kysely";
import type { DB } from "@/core/db/types";

export type DoorVerdict = { clears: boolean; says: string; wouldPass: string; auto: boolean; gauge?: { value: number; needs: number } };
export type Params = Record<string, unknown>;
type Evaluator = (q: Kysely<DB>, companyId: string, societyId: string, params: Params) => Promise<DoorVerdict>;

const evaluators: Record<string, Evaluator> = {
  async open() { return { clears: true, auto: true, says: "The door is open.", wouldPass: "" }; },
  async score_min(q, companyId, _s, p) {
    const needs = Number(p.min ?? 0);
    const c = await q.selectFrom("companies").select("score").where("id", "=", companyId).executeTakeFirstOrThrow();
    const clears = c.score >= needs;
    return { clears, auto: true, gauge: { value: c.score, needs }, says: clears ? `Your score ${c.score} clears the bar of ${needs}.` : `Your score is ${c.score}; the door needs ${needs}.`, wouldPass: clears ? "" : `${needs - c.score} more points: confirmed deliveries and a fuller record move it.` };
  },
  async field(q, companyId, _s, p) {
    const fieldId = String(p.fieldId ?? "");
    const f = await q.selectFrom("fields").select("name").where("id", "=", fieldId).executeTakeFirst();
    // a door opens on counter-signed work, not on an operator-decided dispute (0024)
    const done = await q.selectFrom("jobs").select("id").where("holder_company_id", "=", companyId).where("field_id", "=", fieldId).where("state", "in", ["confirmed", "paid"]).where("decided_by_operator", "=", false).executeTakeFirst();
    return { clears: !!done, auto: true, says: done ? `You have delivered confirmed work in ${f?.name ?? fieldId}.` : `The door needs confirmed work in ${f?.name ?? fieldId}.`, wouldPass: done ? "" : `Deliver one job in ${f?.name ?? fieldId} and have it confirmed.` };
  },
  async invite(q, companyId, societyId) {
    const inv = await q.selectFrom("society_invites").select("id").where("society_id", "=", societyId).where("company_id", "=", companyId).where("state", "=", "sent").executeTakeFirst();
    return { clears: !!inv, auto: false, says: inv ? "You are invited; the runners decide." : "This room is by invitation.", wouldPass: inv ? "" : "Ask a runner of the room for an invitation." };
  },
  async vote(_q, _c, _s, p) {
    const needs = Number(p.threshold ?? 1);
    return { clears: true, auto: false, says: needs === 1 ? "Members vote; one vote in favour admits you." : `Members vote; ${needs} votes in favour admit you.`, wouldPass: "" };
  },
};

export function registerDoor(kind: string, e: Evaluator) { evaluators[kind] = e; }

export async function evaluateDoor(q: Kysely<DB>, kind: string, companyId: string, societyId: string, params: Params): Promise<DoorVerdict> {
  const e = evaluators[kind];
  if (!e) return { clears: false, auto: false, says: `Nobody has written an evaluator for a "${kind}" door.`, wouldPass: "An operator registers the evaluator; the door is saved." };
  return e(q, companyId, societyId, params);
}
