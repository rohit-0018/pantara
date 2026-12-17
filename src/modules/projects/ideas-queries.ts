// The project's open Ideas (Checklist 47): open and waiting, newest first, with the pot that would pay. The project's own company only.
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import type { IdeaView } from "./ui/Ideas";

export async function ideasOf(projectId: string, actor: Actor): Promise<IdeaView[]> {
  if (!actor.companyId) return [];
  const rows = await db().selectFrom("project_ideas as i").innerJoin("projects as p", "p.id", "i.project_id").leftJoin("project_pots as pot", "pot.id", "i.pot_id")
    .select(["i.id", "i.noticed", "i.evidence", "i.evidence_href", "i.sure", "i.move", "i.cost_minor", "i.cost_credits", "i.currency", "i.expected", "i.who", "i.who_why", "i.state", "pot.name as pot_name"])
    .where("i.project_id", "=", projectId).where("p.company_id", "=", actor.companyId).where("i.state", "in", ["open", "waiting"]).orderBy("i.created_at", "desc").limit(20).execute();
  // the pot that would pay: the idea's own, else the project's rest pot
  const rest = await db().selectFrom("project_pots").select("name").where("project_id", "=", projectId).where("plan_id", "is", null).where("suggested", "=", false).executeTakeFirst();
  return rows.map((r) => ({ id: r.id, noticed: r.noticed, evidence: r.evidence, evidenceHref: r.evidence_href, sure: r.sure as IdeaView["sure"], move: r.move, costMinor: r.cost_minor != null ? BigInt(r.cost_minor) : null, costCredits: r.cost_credits, currency: r.currency, expected: r.expected, potName: r.pot_name ?? rest?.name ?? null, who: r.who as IdeaView["who"], whoWhy: r.who_why, state: r.state }));
}
