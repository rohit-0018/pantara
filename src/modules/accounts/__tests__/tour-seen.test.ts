// The tour offers itself once per person (the user, 2026-12-15: "a tour only for first time users just after login; once it is over it
// shouldn't pop up for that user again"): kept as the person's event, so another device or a cleared browser does not bring it back.
import { describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { seeTour } from "../acts/tour";
import { tourSeen } from "../queries";
import { TOUR_SEEN } from "../tour-cookie";
import { actorFor, makePerson } from "../../../../tests/setup/helpers";

const count = async (personId: string) =>
  Number((await db().selectFrom("events").select((e) => e.fn.countAll().as("n")).where("subject_id", "=", personId).where("name", "=", TOUR_SEEN).executeTakeFirstOrThrow()).n);

describe("the tour, once per person", () => {
  it("is not seen by a new member, and is seen for good once it offered itself, by that member only", async () => {
    // @spec user 2026-12-15: the onboarding tour only for first time users
    const p = await makePerson(), other = await makePerson();
    expect(await tourSeen(p.id)).toBe(false);
    expect((await seeTour({}, { actor: await actorFor(p.id) })).ok).toBe(true);
    expect(await tourSeen(p.id)).toBe(true);
    expect(await tourSeen(other.id)).toBe(false); // someone else's tour is still theirs to see
  });

  it("is kept once however often it is said (a second tab, a reload while it opened)", async () => {
    const p = await makePerson();
    const actor = await actorFor(p.id);
    await seeTour({}, { actor });
    await seeTour({}, { actor });
    expect(await count(p.id)).toBe(1);
  });
});
