// The switches "Make it a project" suggests (Checklist 31), as the project reads them: each off until the owner switches it on where it
// lives (Monitoring, Rules, the AI answers), or puts it aside. The project's own company only, in the WHERE.
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";

export const IDEA_KINDS = ["site_watch", "ai_answers", "site_rule"] as const;
export type IdeaKind = (typeof IDEA_KINDS)[number];

/** What a switch idea is called, and where it is switched on. */
export const IDEA_SAYS: Record<IdeaKind, { title: string; where: string; place: string }> = {
  site_watch: { title: "Check the website every week", where: "#monitoring", place: "Monitoring" },
  ai_answers: { title: "Ask AI assistants every week whether they name the business", where: "#monitoring", place: "Monitoring" },
  site_rule: { title: "Tell me when the website check finds problems", where: "#rules", place: "Rules" },
};

export type SwitchIdeaView = { kind: IdeaKind; why: string };

/** The suggestions still standing on one project of the reader's company: not put aside. */
export async function switchIdeasOf(projectId: string, actor: Actor | null): Promise<SwitchIdeaView[]> {
  if (!actor?.companyId) return [];
  const rows = await db().selectFrom("project_switch_ideas").select(["kind", "why"]).where("project_id", "=", projectId).where("company_id", "=", actor.companyId)
    .where("dismissed_at", "is", null).orderBy("created_at").execute();
  return rows.filter((r) => (IDEA_KINDS as readonly string[]).includes(r.kind)).map((r) => ({ kind: r.kind as IdeaKind, why: r.why }));
}
