// "The order, first to last", in Edit details (Kirill, 2026-11-22): the jobs moved by drag or by their arrows, saved as they move. The
// drawing of the order that stood at the foot of the page is the map now.
import { InstantForm } from "@/ui/InstantForm";
import { reorderAction } from "@/app/_actions/projects";
import { ReorderList } from "./ReorderList";
import type { ProjectView } from "../project-queries";

export function Order({ p }: { p: ProjectView }) {
  if (p.jobs.length < 2) return null; // one job is not an order
  return (
    <section aria-labelledby="order-h" className="grid gap-2">
      <h3 id="order-h" className="text-[15px] font-semibold text-ink">The order, first to last</h3>
      <p className="text-[12.5px] text-ink-2">Drag a job or use its arrows. It saves as it moves.</p>
      <InstantForm action={reorderAction} className="grid gap-1.5 rounded-[16px] bg-sunk p-2">
        <input type="hidden" name="projectId" value={p.id} />
        <ReorderList key={p.jobs.map((j) => j.id).join(",")} name="order" items={p.jobs.map((j) => ({ id: j.id, code: j.code, title: j.title }))} />
      </InstantForm>
    </section>
  );
}
