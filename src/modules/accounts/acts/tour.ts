// accounts.seeTour — the tour has been offered to this person, so it never offers itself to them again (the user, 2026-12-15: "a tour
// only for first time users just after login; once it is over it shouldn't pop up for that user again"). Kept as the person's event,
// not a browser cookie, so a second device or a cleared browser does not bring it back. Once per person: a second call says nothing new.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { TOUR_SEEN } from "../tour-cookie";

export const seeTour = defineAct({
  name: "accounts.seeTour",
  input: z.object({}),
  requires: "session",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const seen = await tx.selectFrom("events").select("id").where("subject_type", "=", "person").where("subject_id", "=", actor.personId).where("name", "=", TOUR_SEEN).executeTakeFirst();
    if (!seen) await emit({ name: TOUR_SEEN, subjectType: "person", subjectId: actor.personId, data: {} });
    return did("");
  },
});
