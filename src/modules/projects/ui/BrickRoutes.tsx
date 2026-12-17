// Where each brick of a plan is offered when it is posted (Checklist 49-51): steps 1-3 named for what they are (the Capital tab, your
// to-do list, Pantara AI), the rest following the company's switches unless the owner changed it here before posting. A posted brick's
// route is on its job.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { Select, Input } from "@/ui/prim";
import { setRouteAction } from "@/app/_actions/studio";
import { ROUTE_WORDS, brickRoute } from "@/modules/jobs/route";
import type { Brick } from "../workspace-queries";

const PICKS = [["", "Your switches"], ["team", "Your team first"], ["known", "People you know first"], ["chosen", "One company you name"], ["market", "Straight to the Market"]] as const;

/** Pure: what a brick's route says, in a few words. */
export function routeWords(b: Pick<Brick, "fieldId" | "yours" | "ai" | "route" | "postedJobId">): string {
  const fixed = brickRoute({ fieldId: b.fieldId, by: b.yours ? "you" : b.ai?.by === "ai" ? "ai" : "market", aiFull: b.ai?.by === "ai" });
  if (fixed) return ROUTE_WORDS[fixed].label;
  if (b.postedJobId) return "On its job";
  return b.route?.pick ? ROUTE_WORDS[b.route.pick].label : "Your team, people you know, then the Market";
}

export function BrickRoutes({ bricks, planId, canEdit }: { bricks: Brick[]; planId: string; canEdit: boolean }) {
  if (!bricks.length) return null;
  return (
    <section id="routes" aria-labelledby="routes-h" className="grid gap-3 min-w-0 scroll-mt-4">
      <div className="grid gap-0.5">
        <h2 id="routes-h" className="text-[17px] font-semibold tracking-[-0.015em] text-ink">Who is offered each job</h2>
        <p className="text-[12.5px] text-ink-3">Each job is offered on its own. A job that waits on another is offered when that one finishes, and waits 48 hours at each step. Change it before it is posted; <Link href="/settings#routing" className="underline underline-offset-2">your switches</Link> decide the rest.</p>
      </div>
      <ul className="grid gap-2">
        {bricks.map((b) => {
          const fixed = brickRoute({ fieldId: b.fieldId, by: b.yours ? "you" : b.ai?.by === "ai" ? "ai" : "market", aiFull: b.ai?.by === "ai" });
          const editable = canEdit && !fixed && !b.postedJobId;
          return (
            <li key={b.seq} data-route-seq={b.seq} className="grid gap-2 rounded-[14px] border border-line p-3 min-w-0">
              <p className="text-[13px] text-ink"><b className="font-semibold">{b.title}</b> · <span className="text-ink-2">{routeWords(b)}</span>{b.after.length > 0 && !b.postedJobId && !fixed && <span className="text-ink-3"> · offered once {b.after.map((a) => `job ${a.seq}`).join(" and ")} {b.after.length === 1 ? "is" : "are"} done</span>}</p>
              {editable && (
                <ActForm action={setRouteAction} submit="Save" tone="line" keep fleeting className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="planId" value={planId} /><input type="hidden" name="seq" value={b.seq} />
                  <label className="grid gap-1 text-[12px] text-ink-3">Offer it to<Select name="pick" defaultValue={b.route?.pick ?? ""}>{PICKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></label>
                  <label className="grid gap-1 text-[12px] text-ink-3">The company, if you name one<Input name="company" placeholder="@handle" maxLength={80} autoComplete="off" /></label>
                </ActForm>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
