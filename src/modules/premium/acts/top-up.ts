// premium.setAutoTopUp — what happens after 80% of the month's credits (Checklist 43.3, design/49): with it on, up to a monthly cap, the
// switches keep running and a top-up is asked for; off, background AI work pauses until the next month or a top-up. The owner's alone:
// it is about money. Credits cannot be bought in the app yet, so the top-up is recorded as requested on the owner's to-do list, never paid.
import { z } from "zod";
import { defineAct, did, Refused } from "@/core/act";
import { may } from "@/core/authz";

const On = z.preprocess((v) => v === true || v === "1" || v === "true" || v === "on", z.boolean());
export const SetAutoTopUpInput = z.object({ on: On, cap: z.coerce.number().int().min(0).max(100_000).default(0) });

export const setAutoTopUp = defineAct({
  name: "premium.setAutoTopUp",
  input: SetAutoTopUpInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.plan", null);
    const co = actor.companyId!;
    if (input.on && input.cap < 1) throw new Refused("Set the most credits a month a top-up may add.", "input", { field: "cap" });
    await tx.selectFrom("companies").select("id").where("id", "=", co).forUpdate().executeTakeFirstOrThrow();
    const values = { auto_top_up: input.on, top_up_cap: input.on ? input.cap : 0 };
    await tx.insertInto("company_credit_settings").values({ company_id: co, ...values }).onConflict((oc) => oc.column("company_id").doUpdateSet(values)).execute();
    await emit({ name: "credits.top_up_set", subjectType: "company", subjectId: co, data: values });
    return did(input.on
      ? `At 80% of this month's credits, a top-up of up to ${input.cap.toLocaleString("en-GB")} credits is asked for and your switches keep running.`
      : "At 80% of this month's credits, background AI work pauses until next month. Anything you ask for yourself still runs.", { href: "/premium#credits" });
  },
});
