// agent.undoAiAction (Checklist Part 5 item 62): an owner or a manager takes back one of Pantara AI's actions from its log. The row names
// the act and input that undo it; that act runs as the person pressing, through its own gates (its may(), its state checks), so an undo can
// never do what the person could not. Done once: the row is held by its own lock and an `ai.undone` beside it marks it, in the same log.
import { z } from "zod";
import { sql } from "kysely";
import { defineAct, did, actNamed } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { AI_ACTED, AI_UNDONE, undoneAlready, type Undo } from "@/core/agent/ai-log";
// the acts an undo runs are defined in these modules; loading them registers them by name
import "@/modules/jobs/acts/post";
import "@/modules/jobs/acts/cancel";
import "@/modules/jobs/acts/saved";
import "@/modules/studio/acts/plan";
import "@/modules/studio/acts/share";
import "@/modules/directory/acts/shortlist";
import "@/modules/feed/acts/feed";
import "@/modules/records/acts/looks";
import "@/modules/seo/acts/ai";

export const UndoAiInput = z.object({ actionId: z.string().uuid() });

export const undoAiAction = defineAct({
  name: "agent.undoAiAction",
  input: UndoAiInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    await sql`select pg_advisory_xact_lock(hashtext(${`ai.undo:${input.actionId}`}))`.execute(tx);
    // the company's own action only: another company's is simply not there
    const ev = await tx.selectFrom("events").select(["id", "data", "subject_type", "subject_id"]).where("id", "=", input.actionId).where("name", "=", AI_ACTED).where("actor_company_id", "=", actor.companyId!).executeTakeFirst();
    if (!ev) throw new Refused("No such action of Pantara AI's.", "not-found");
    if (await undoneAlready(tx, ev.id)) throw new Refused("That is undone already.", "undone");
    const d = (ev.data ?? {}) as { act?: string; says?: string; undo?: Undo | null };
    const act = d.undo ? actNamed(d.undo.act) : null;
    if (!d.undo || !act || !d.undo.inputs.length) throw new Refused("This one cannot be undone from here. Change it where it lives.", "no-undo");
    const outs = [];
    for (const i of d.undo.inputs) outs.push(await act(i, { actor, opId: null }));
    const failed = outs.filter((o) => !o.ok);
    if (failed.length === outs.length) throw new Refused(`It could not be undone: ${failed[0]!.says}`, "undo-refused");
    await emit({ name: AI_UNDONE, subjectType: ev.subject_type, subjectId: ev.subject_id, data: { actionId: ev.id, act: d.act ?? null, says: d.says ?? null, ...(failed.length && { partly: failed.map((o) => o.says).slice(0, 3) }) } });
    return did(failed.length ? `Partly undone: ${failed.length} of ${outs.length} could not be (${failed[0]!.says})` : "Undone.", { shows: { actionId: ev.id } });
  },
});
