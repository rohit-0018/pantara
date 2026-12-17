// accounts.finishOnboarding — the questions after joining are done, or skipped (0049; client call 2026-10-19, items 16 and 24)
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { Refused } from "@/core/errors";

export const finishOnboarding = defineAct({
  name: "accounts.finishOnboarding",
  // `to`: owners go straight on to the free business check (client checklist, item 81); everyone else home
  input: z.object({ skipped: z.boolean().default(false), to: z.enum(["/", "/seo/check"]).default("/") }),
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    if (!actor.companyId && !(await tx.selectFrom("join_requests").select("id").where("person_id", "=", actor.personId).executeTakeFirst()))
      throw new Refused("Say first whether you are here as yourself or for a company.", "who-first"); // the one required question (Kirill 2026-10-21, stage 3)
    const r = await tx.updateTable("persons").set({ onboarded_at: new Date() }).where("id", "=", actor.personId).where("onboarded_at", "is", null).executeTakeFirst();
    if (Number(r.numUpdatedRows) > 0) await emit({ name: "person.onboarded", subjectType: "person", subjectId: actor.personId, data: { skipped: input.skipped } });
    return did(input.skipped ? "Skipped. Everything is in Settings when you want it." : input.to === "/seo/check" ? "All set. Your free business check is next." : "All set. Your answers are on your record and your social card.", { href: input.skipped ? "/" : input.to });
  },
});
