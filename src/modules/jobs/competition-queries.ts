// A competition's entries as each reader may see them (0081): the poster reads every entry, an entrant its own, anyone else the count only.
import { db } from "@/core/db/client";
import type { Viewer } from "./queries";

export async function entriesFor(job: { id: string; company_id: string; kind: string }, viewer: Viewer) {
  if (job.kind !== "competition") return null;
  const count = await db().selectFrom("competition_entries").select((eb) => eb.fn.countAll<number>().as("n")).where("job_id", "=", job.id).where("state", "in", ["in", "won"]).executeTakeFirstOrThrow();
  const poster = !!viewer?.companyId && viewer.companyId === job.company_id;
  const rows = viewer?.companyId ? await db().selectFrom("competition_entries as e").innerJoin("companies as c", "c.id", "e.company_id").leftJoin("persons as p", "p.id", "e.person_id")
    .select(["e.id", "e.body", "e.link", "e.state", "e.created_at", "e.updated_at", "e.company_id", "c.name", "c.handle", "p.name as person_name"])
    .where("e.job_id", "=", job.id).$if(!poster && !viewer.operator, (q) => q.where("e.company_id", "=", viewer.companyId!)).$if(poster, (q) => q.where("e.state", "in", ["in", "won"]))
    .orderBy("e.created_at").execute() : [];
  return { count: Number(count.n), poster, entries: poster || viewer?.operator ? rows : [], mine: rows.find((r) => r.company_id === viewer?.companyId) ?? null };
}
export type Entries = NonNullable<Awaited<ReturnType<typeof entriesFor>>>;
