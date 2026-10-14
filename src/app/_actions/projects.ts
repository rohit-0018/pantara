"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { create, addJob, removeJob, reorder, setDependency, removeDependency, inviteCompany, respondToInvite } from "@/modules/projects/acts/project";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function createProjectAction(_: Outcome | null, d: FormData): Promise<Outcome> { return create({ title: str(d, "title"), objective: str(d, "objective"), jobIds: d.getAll("jobIds").map(String).filter(Boolean) }); }
export async function addJobAction(_: Outcome | null, d: FormData): Promise<Outcome> { return addJob({ projectId: str(d, "projectId"), jobId: str(d, "jobId") }); }
export async function removeJobAction(_: Outcome | null, d: FormData): Promise<Outcome> { return removeJob({ projectId: str(d, "projectId"), jobId: str(d, "jobId") }); }
export async function reorderAction(_: Outcome | null, d: FormData): Promise<Outcome> { return reorder({ projectId: str(d, "projectId"), jobIds: (str(d, "order") ?? "").split(",").map((s) => s.trim()).filter(Boolean) }); }
export async function setDependencyAction(_: Outcome | null, d: FormData): Promise<Outcome> { return setDependency({ projectId: str(d, "projectId"), jobId: str(d, "jobId"), dependsOnJobId: str(d, "dependsOnJobId") }); }
export async function removeDependencyAction(_: Outcome | null, d: FormData): Promise<Outcome> { return removeDependency({ projectId: str(d, "projectId"), jobId: str(d, "jobId"), dependsOnJobId: str(d, "dependsOnJobId") }); }
export async function inviteCompanyAction(_: Outcome | null, d: FormData): Promise<Outcome> { return inviteCompany({ projectId: str(d, "projectId"), companyId: await companyIdOf(str(d, "companyId")), part: str(d, "part") }); }
export async function respondProjectAction(_: Outcome | null, d: FormData): Promise<Outcome> { return respondToInvite({ projectId: str(d, "projectId"), decision: str(d, "decision") }); }

/** A company named by its handle (as on its record) or by id: forms ask for the handle, acts take the id. */
async function companyIdOf(v: string | undefined): Promise<string | undefined> {
  if (!v) return v;
  const t = v.trim().replace(/^@/, "").toLowerCase();
  if (/^[0-9a-f-]{36}$/.test(t)) return t;
  const { companyByHandle } = await import("@/modules/companies/queries");
  return (await companyByHandle(t))?.company.id ?? t;
}
