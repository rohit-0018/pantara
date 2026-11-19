import { InstantForm } from "@/ui/InstantForm";
import { reorderAction } from "@/app/_actions/projects";
import type { ProjectView } from "../project-queries";
import { ReorderList } from "./ReorderList";

/** The project's order as a drag list that saves on every move. */
export function ReorderForm({ p }: { p: ProjectView }) {
  return (
    <InstantForm action={reorderAction} className="grid gap-1.5">
      <input type="hidden" name="projectId" value={p.id} />
      <ReorderList key={p.jobs.map((j) => j.id).join(",")} name="order" items={p.jobs.map((j) => ({ id: j.id, code: j.code, title: j.title }))} />
    </InstantForm>
  );
}
