import { describe, it, expect } from "vitest";
import { subscribe, activateSubscription } from "../acts/plans";
import { create } from "@/modules/societies/acts/society";
import { roomCap } from "@/modules/societies/queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

describe("plans and the room cap", () => {
  it("a confirmed move to Operator lifts the room cap on the next read (journey week-4 plans)", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const me = await actorFor(p.id, co.id, "owner");
    for (const n of [1]) expect((await create({ slug: `cap-${co.id.slice(-6)}-${n}`, name: `Cap room ${co.id.slice(-6)} ${n}`, purpose: "A room opened to test the cap.", door: { kind: "open" } }, { actor: me })).ok).toBe(true);
    expect(await roomCap(co.id)).toMatch(/^Free lets a company belong to 1 society/);
    const { subscriptionId } = shows(await subscribe({ plan: "operator" }, { actor: me })) as { subscriptionId: string };
    const op = await actorFor((await makePerson({ operator: true })).id);
    expect((await activateSubscription({ subscriptionId, reference: "BANK-REF-1" }, { actor: op })).ok).toBe(true);
    expect(await roomCap(co.id)).toBeNull();
  });
});
