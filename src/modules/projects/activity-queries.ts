// The project's Activity: what members, other companies and Pantara AI did on the project, its plans and its jobs, newest first (client call
// 2026-12-07). Read from the event log and Pantara AI's pieces; the project's own company only, in the WHERE of every part.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { ACTIVITY_NAMES, activityWords, cursorText, type Cursor } from "./activity";
import { roleIn } from "./role-queries";

export type ActivityRow = { id: string; at: Date; says: string; /** the job, piece, document or company it was about */ about: string | null; href: string | null; who: string };
const PAGE = 20;

export async function projectActivityOf(projectId: string, actor: Actor | null, after: Cursor | null = null): Promise<{ rows: ActivityRow[]; older: string | null } | null> {
  if (!actor?.personId) return null;
  const own = await db().selectFrom("projects").select(["id", "code", "company_id"]).where("id", "=", projectId).executeTakeFirst();
  if (!own) return null;
  // the project's own company reads it, as does anyone the owner shared the Activity with (Checklist 96); a named member does not
  const seat = await roleIn(own.id, actor);
  const reads = seat?.role === "owner" || seat?.role === "manager" || (!!seat?.role && seat.sections.includes("activity"));
  if (!reads) return null;
  const co = own.company_id;
  const r = await sql<{ id: string; at: Date; at_text: string; name: string; data: unknown; about: string | null; job_code: string | null; work_id: string | null; by_company: string | null; company_name: string | null; person_name: string | null }>`
    with plans as (select id from studio_plans where project_id = ${projectId} and company_id = ${co}),
    work_jobs as (select j.id, j.code, j.title from project_jobs pj join jobs j on j.id = pj.job_id where pj.project_id = ${projectId} and j.company_id = ${co}),
    log as (
      select e.id, e.at, e.name, e.data, e.actor_company_id, e.actor_person_id, null::uuid as work_id, null::text as title, null::text as job_code
        from events e where e.subject_type = 'project' and e.subject_id = ${projectId} and e.name = any(${ACTIVITY_NAMES})
      union all
      select e.id, e.at, e.name, e.data, e.actor_company_id, e.actor_person_id, w.id, w.title, null
        from events e join plans p on p.id = e.subject_id left join studio_ai_works w on w.id::text = e.data->>'workId' and w.company_id = ${co}
        where e.subject_type = 'studio_plan' and e.name = any(${ACTIVITY_NAMES})
      union all
      select e.id, e.at, e.name, e.data, e.actor_company_id, e.actor_person_id, null, j.title, j.code
        from events e join work_jobs j on j.id = e.subject_id where e.subject_type = 'job' and e.name = any(${ACTIVITY_NAMES})
      union all
      select w.id, w.finished_at, 'work.' || w.state, '{}'::jsonb, null, null, w.id, w.title, null
        from studio_ai_works w join plans p on p.id = w.plan_id where w.company_id = ${co} and w.state in ('done', 'failed') and w.finished_at is not null
    )
    select l.id, l.at, to_char(l.at at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS.US') as at_text, l.name, l.data, l.job_code, l.work_id, l.actor_company_id as by_company, c.name as company_name, p.name as person_name,
      coalesce(l.title, d.name, j.title, i.name) as about
    from log l left join companies c on c.id = l.actor_company_id left join persons p on p.id = l.actor_person_id
      left join project_documents d on d.id::text = l.data->>'documentId' and d.project_id = ${projectId}
      left join jobs j on j.id::text = coalesce(l.data->>'added', l.data->>'removed', l.data->>'jobId') and j.company_id = ${co}
      left join companies i on l.name = 'project.invited' and i.id::text = l.data->>'companyId'
    ${after ? sql`where (l.at, l.id) < (${after.at}::timestamp at time zone 'UTC', ${after.id}::uuid)` : sql``}
    order by l.at desc, l.id desc limit ${PAGE + 1}`.execute(db());
  const page = r.rows.slice(0, PAGE), last = page.at(-1);
  return {
    rows: page.map((x) => ({
      id: x.id, at: x.at, says: activityWords(x.name, x.data), about: x.about,
      href: x.job_code ? `/jobs/${x.job_code}` : x.work_id ? `/projects/${own.code}?open=${x.work_id}` : x.name === "ai.acted" ? aiHref(x.data) : null,
      // your own people by name, another company as the company, everything else Pantara's
      // a person on the project (Checklist 97) is named for what they did on it, whichever company they came from
      who: x.name.startsWith("work.") || x.name === "ai.acted" ? "Pantara AI" : (x.by_company === co || (x.name.startsWith("project.") && x.person_name) ? x.person_name ?? x.company_name : x.company_name) ?? "Pantara",
    })),
    older: r.rows.length > PAGE && last ? cursorText({ at: last.at_text, id: last.id }) : null,
  };
}

/** Where Pantara AI's action landed, when it named a page of Pantara's own. */
const aiHref = (d: unknown): string | null => { const h = (d as { href?: unknown } | null)?.href; return typeof h === "string" && /^\/[a-z]/.test(h) ? h : null; };
