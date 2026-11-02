import type { PlanCard } from "@/core/agent/turns";
import { BrickShell, BrickHead, BrickBody } from "../BrickParts";
import type { EditCtx } from "./InlineEdit";

/** The plan's jobs as bricks, each closed until opened; `extra` adds what only the canvas has (who does it, the price form). */
export function BoardBricks({ bricks, listId, label = "Jobs of the plan", anchored, extra, edit }: { bricks: PlanCard[]; listId?: string; label?: string; anchored?: boolean; edit?: EditCtx; extra?: (b: PlanCard) => { who?: React.ReactNode; children?: React.ReactNode } }) {
  return (
    <ol id={listId} className="grid gap-2.5" aria-label={label}>
      {bricks.map((b) => {
        const hue = { id: b.fieldId, name: b.fieldName, hue: b.hue };
        const r = { ...b, price: b.price === null ? null : BigInt(b.price) };
        const more = extra?.(b);
        return (
          <BrickShell key={`${b.planId}-${b.seq}`} id={anchored ? `job-${b.seq}` : undefined} hue={hue}>
            <BrickHead r={r} hue={hue} after={b.after} edit={edit} />
            <BrickBody r={r} hue={hue} type={b.typeName ?? undefined} after={b.after} unlocks={b.unlocks} who={more?.who} edit={edit}>{more?.children}</BrickBody>
          </BrickShell>
        );
      })}
    </ol>
  );
}
