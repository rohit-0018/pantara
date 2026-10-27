// race.optIn / optOut — SCOPE §08.1 (prototype behaviour): the boards are optional for users; nothing else is an act here.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";

export const optIn = defineAct({
  name: "race.optIn", input: z.object({}), requires: "company",
  async run({ actor, tx, emit }) {
    may(actor, "company.record", null); // going on the Race publishes payouts and the face: an owner's call, as the record is (review W3-close)
    await tx.updateTable("companies").set({ race_opt_in: true }).where("id", "=", actor.companyId!).execute();
    await emit({ name: "race.opted_in", subjectType: "company", subjectId: actor.companyId! });
    return did("You are on the boards. Only counterparty confirmations move you.", { href: "/race" });
  },
});
export const optOut = defineAct({
  name: "race.optOut", input: z.object({}), requires: "company",
  async run({ actor, tx, emit }) {
    may(actor, "company.record", null); // going on the Race publishes payouts and the face: an owner's call, as the record is (review W3-close)
    await tx.updateTable("companies").set({ race_opt_in: false }).where("id", "=", actor.companyId!).execute();
    await emit({ name: "race.opted_out", subjectType: "company", subjectId: actor.companyId! });
    return did("Off the boards.", { href: "/race" });
  },
});
