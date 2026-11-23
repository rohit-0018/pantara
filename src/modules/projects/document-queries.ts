// A project's documents: the list its own company sees on the project page, and what the project's Studio conversation reads.
import { db } from "@/core/db/client";
import { priceFor } from "@/core/ports/engine";

/** What reading one PDF costs, said beside the upload (the same price as a file in a Studio message). */
export const documentReadPrice = (companyId: string) => priceFor(db(), companyId, "answer_doc");

/** The project page's list; only ever asked for by the project's own company (the page passes the owner's project id, else nothing). */
export async function projectDocuments(projectId: string | null) {
  if (!projectId) return [];
  return db().selectFrom("project_documents as d").innerJoin("files as f", "f.id", "d.file_id").leftJoin("persons as p", "p.id", "d.added_by_person_id")
    .select(["d.id", "d.name", "d.kind", "d.state", "d.says", "d.credits", "d.created_at", "f.id as file_id", "f.bytes", "p.name as added_by_name"])
    .where("d.project_id", "=", projectId).orderBy("d.created_at", "desc").execute();
}
export type ProjectDocument = Awaited<ReturnType<typeof projectDocuments>>[number];

/** What the model reads, newest first, within a budget so ten documents never crowd out the conversation. */
export const MODEL_DOC_CHARS = 16_000;
export async function documentsForModel(companyId: string, projectId: string) {
  const rows = await db().selectFrom("project_documents as d").innerJoin("projects as p", "p.id", "d.project_id").select(["d.name", "d.state", "d.digest"])
    .where("d.project_id", "=", projectId).where("p.company_id", "=", companyId).orderBy("d.created_at", "desc").execute();
  let left = MODEL_DOC_CHARS;
  return rows.map((r) => {
    if (r.state !== "read" || !r.digest) return { name: r.name, read: false as const };
    const facts = r.digest.slice(0, Math.max(0, left)); left -= facts.length;
    return facts ? { name: r.name, read: true as const, facts } : { name: r.name, read: false as const };
  });
}
