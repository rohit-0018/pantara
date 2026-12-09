// "The order, first to last", in Edit details (Kirill, 2026-11-22): the jobs moved by drag or by their arrows, saved as they move. The
// drawing of the order that stood at the foot of the page is the map now. No line under its heading (2026-12-08): the rows' grips and arrows say it.
import { InstantForm } from "@/ui/InstantForm";
import { reorderAction } from "@/app/_actions/projects";
import { ReorderList } from "./ReorderList";
import type { ProjectView } from "../project-queries";
import { COUNT, SIDE_H } from "./look";
import "./list.css";

export function Order({ p }: { p: ProjectView }) {
  if (p.jobs.length < 2) return null; // one job is not an order
  return (
    <section aria-labelledby="order-h" className="grid gap-4 min-w-0">
      <h3 id="order-h" className={SIDE_H}>The order, first to last <span className={COUNT}>{p.jobs.length}</span></h3>
      <InstantForm action={reorderAction} className="grid gap-1.5 rounded-[18px] bg-sunk p-2">
        <input type="hidden" name="projectId" value={p.id} />
        <ReorderList key={p.jobs.map((j) => j.id).join(",")} name="order" items={p.jobs.map((j) => ({ id: j.id, code: j.code, title: j.title }))} />
      </InstantForm>
    </section>
  );
}
