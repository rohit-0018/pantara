// The Map tab: how the plan is cut, as one choice, above the same drag-and-drop map the project page draws (client call 2026-11-13); a move saves at once through the Studio's own act.
import { ProjectMap } from "@/modules/projects/ui/ProjectMap";
import type { Workspace } from "@/modules/projects/workspace-queries";
import { CutShapes } from "./CutShapes";

type Shapes = Parameters<typeof CutShapes>[0];

export function PlanMap({ shapes, total, field, editable, hue, w, canEdit }: Shapes & { w: Workspace; canEdit: boolean }) {
  return (
    <div className="grid gap-8 min-w-0">
      <CutShapes shapes={shapes} total={total} field={field} editable={editable} hue={hue} />
      <ProjectMap w={w} canEdit={canEdit} />
    </div>
  );
}
