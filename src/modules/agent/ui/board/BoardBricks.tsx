import type { PlanCard } from "@/core/agent/turns";
import { BrickShell, BrickHead, BrickBody } from "../BrickParts";
import type { EditCtx } from "./InlineEdit";
import { MoveBricks, MoveGrip } from "./MoveBricks";
import { PieceCard } from "../MadeHere";

/** The plan's jobs as bricks, each closed until opened; `extra` adds what only the canvas has (who does it, the price form).
 *  With `edit` and `all` (every seq in the plan's order) the member can put them in another order. */
export function BoardBricks({ bricks, listId, label = "Jobs of the plan", anchored, extra, edit, all }: { bricks: PlanCard[]; listId?: string; label?: string; anchored?: boolean; edit?: EditCtx; all?: number[]; extra?: (b: PlanCard) => { who?: React.ReactNode; children?: React.ReactNode } }) {
  const moving = !!edit && !!all && all.length > 1;
  const items = bricks.map((b) => {
    const hue = { id: b.fieldId, name: b.fieldName, hue: b.hue };
    const r = { ...b, price: b.price === null ? null : BigInt(b.price) };
    const more = extra?.(b);
    return {
      seq: b.seq,
      node: (
        <BrickShell key={`${b.planId}-${b.seq}`} id={anchored ? `job-${b.seq}` : undefined} hue={hue} seq={b.seq} capital={b.capital} grip={moving ? <MoveGrip seq={b.seq} /> : undefined} foot={b.ai?.work && <PieceCard work={b.ai.work} title={b.title} />}>
          <BrickHead r={r} hue={hue} after={b.after} edit={edit} />
          <BrickBody r={r} hue={hue} type={b.typeName ?? undefined} after={b.after} unlocks={b.unlocks} who={more?.who} edit={edit} beside={!!b.ai?.work}>{more?.children}</BrickBody>
        </BrickShell>
      ),
    };
  });
  if (moving) return <MoveBricks ctx={edit!} items={items} all={all!} listId={listId} label={label} />;
  return <ol id={listId} className="grid gap-2.5" aria-label={label}>{items.map((i) => i.node)}</ol>;
}
