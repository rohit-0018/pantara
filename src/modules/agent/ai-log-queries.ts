// Pantara AI's log and its daily watch, as a project page reads them (Checklist Part 5 items 54-56, 62): read from the one event log, the
// project's own company only, in the WHERE of every query.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { AI_ACTED, AI_UNDONE, AI_WATCHED, type Allowed, type Undo } from "@/core/agent/ai-log";
import type { Watched } from "./watch";

export type AiLogRow = { id: string; at: Date; says: string; allowed: string; href: string | null; canUndo: boolean; undone: { at: Date; by: string | null } | null };

/** Words for what allowed it. */
export function allowedSays(a: Allowed | null | undefined, yesBy: string | null): string {
  if (!a) return "";
  if (a.by === "rule") return `Allowed by your Rule: ${a.rule}`;
  if (a.by === "yes") return `With ${yesBy ? `${yesBy}'s` : "your"} yes`;
  return a.why ?? "Its own draft, seen only by your company";
}

/** The newest actions on one project, with what allowed each and whether it can still be undone. */
export async function aiLogOf(projectId: string, actor: Actor | null, limit = 30): Promise<AiLogRow[] | null> {
  const co = actor?.companyId;
  if (!co) return null;
  const own = await db().selectFrom("projects").select("id").where("id", "=", projectId).where("company_id", "=", co).executeTakeFirst();
  if (!own) return null;
  const rows = await db().selectFrom("events as e")
    .leftJoin("events as u", (j) => j.on("u.name", "=", AI_UNDONE).on(sql<string>`u.data->>'actionId'`, "=", sql<string>`e.id::text`).on("u.actor_company_id", "=", co))
    .leftJoin("persons as p", (j) => j.on(sql<string>`p.id::text`, "=", sql<string>`e.data->'allowed'->>'personId'`))
    .leftJoin("persons as up", "up.id", "u.actor_person_id")
    .select(["e.id", "e.at", "e.data", "u.at as undone_at", "up.name as undone_by", "p.name as yes_by"])
    .where("e.name", "=", AI_ACTED).where("e.subject_type", "=", "project").where("e.subject_id", "=", projectId).where("e.actor_company_id", "=", co)
    .orderBy("e.at", "desc").orderBy("e.id", "desc").limit(limit).execute();
  return rows.map((r) => {
    const d = (r.data ?? {}) as { says?: string; allowed?: Allowed; undo?: Undo | null; href?: string | null };
    return {
      id: r.id, at: new Date(r.at as unknown as string), says: d.says ?? "Pantara AI acted", allowed: allowedSays(d.allowed, r.yes_by), href: typeof d.href === "string" && d.href.startsWith("/") ? d.href : null,
      canUndo: !!d.undo && !r.undone_at, undone: r.undone_at ? { at: new Date(r.undone_at as unknown as string), by: r.undone_by } : null,
    };
  });
}

/** The newest day Pantara AI watched this project. */
export async function aiWatchOf(projectId: string, actor: Actor | null): Promise<(Watched & { at: Date }) | null> {
  const co = actor?.companyId;
  if (!co) return null;
  const r = await db().selectFrom("events as e").innerJoin("projects as p", (j) => j.onRef("p.id", "=", "e.subject_id").on("p.company_id", "=", co))
    .select(["e.at", "e.data"]).where("e.name", "=", AI_WATCHED).where("e.subject_type", "=", "project").where("e.subject_id", "=", projectId).where("e.actor_company_id", "=", co)
    .orderBy("e.at", "desc").limit(1).executeTakeFirst();
  return r ? { ...(r.data as Watched), at: new Date(r.at as unknown as string) } : null;
}

/** One line for each fold's head. */
export const aiLogLine = (rows: AiLogRow[]) => (rows.length ? `${rows[0]!.says}${rows.length > 1 ? ` · and ${rows.length - 1} more` : ""}` : "Nothing yet");
export const watchLine = (w: Watched | null) => {
  if (!w) return "Not watched yet: it looks once a day";
  const unsure = w.thoughts.filter((t) => t.sure !== "high").length;
  return `${w.readings.filter((r) => r.state === "read").length} of ${w.readings.length} read · ${w.thoughts.length} ${w.thoughts.length === 1 ? "note" : "notes"}${unsure ? `, ${unsure} not sure` : ""}`;
};
