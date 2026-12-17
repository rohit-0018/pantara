// The questions after joining (0049; client call 2026-10-19, items 16 and 24): finished once, remembered, and offered only to who can answer.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { finishOnboarding } from "../acts/onboarding";
import { onboardedAt } from "../queries";
import { stepsFor, STEPS, answered } from "../onboarding";
import { actorFor, makePerson, makeCompany } from "../../../../tests/setup/helpers";

describe("onboarding", () => {
  it("is finished once: the moment is kept, a second finish changes nothing and is not told again", async () => {
    const p = await makePerson();
    expect(await finishOnboarding({ skipped: true }, { actor: await actorFor(p.id) })).toMatchObject({ ok: false, code: "who-first" }); // "who" is the one required question
    const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id);
    expect(await onboardedAt(p.id)).toBeNull();
    expect(await finishOnboarding({ skipped: true }, { actor })).toMatchObject({ ok: true, says: expect.stringMatching(/Skipped/), href: "/" });
    const first = await onboardedAt(p.id);
    expect(first).toBeInstanceOf(Date);
    expect((await finishOnboarding({}, { actor })).ok).toBe(true);
    expect((await onboardedAt(p.id))?.getTime()).toBe(first!.getTime());
    const told = await db().selectFrom("events").select("id").where("name", "=", "person.onboarded").where("subject_id", "=", p.id).execute();
    expect(told).toHaveLength(1);
  });
  it("asks about the company's work only of someone who may edit the company", () => {
    expect(stepsFor(true).map((s) => s.id)).toEqual(STEPS.filter((s) => !("branch" in s)).map((s) => s.id));
    expect(stepsFor(false).map((s) => s.id)).toEqual(["who", "intent", "sectors", "prefs", "links", "done"]); // links: client checklist, item 80.5
  });
  it("is refused to someone whose address is not confirmed yet", async () => {
    const p = await makePerson({ verified: false });
    expect((await finishOnboarding({}, { actor: await actorFor(p.id) })).ok).toBe(false);
  });
  // @spec client checklist · 80.4 "smallest job (workers), cheque size and stage (investors), monthly budget (owners)"
  it("counts question 4 answered for an owner by the monthly budget, \"not sure yet\" included, so Next does not send them back to it (QA 2026-12-11 #23)", () => {
    const w = { intents: ["need"], intent_note: null, sectors: [], subsectors: [], need_note: null, fund_stages: [], fund_industries: [], min_job_minor: null, min_job_currency: null, accept_kinds: [], cheque_band: null, monthly_budget_minor: null } as unknown as Parameters<typeof answered>[0];
    expect(answered(w, true).has("prefs")).toBe(false); // an owner has a question there now: the budget
    expect(answered({ ...(w as object), monthly_budget_minor: 0n } as typeof w, true).has("prefs")).toBe(true); // "not sure yet" is saved as nought
    expect(answered({ ...(w as object), monthly_budget_minor: 50000n } as typeof w, true).has("prefs")).toBe(true);
    expect(answered({ ...(w as object), intents: ["fund"], fund_stages: ["Seed"] } as typeof w, true).has("prefs")).toBe(true); // the stage is an investor's answer
    expect(answered({ ...(w as object), intents: ["do"] } as typeof w, true).has("prefs")).toBe(false); // someone who works still chooses
  });
  // @spec client checklist · 80.5 "links: website, X, GitHub, Instagram"
  it("counts the links step answered once a link is saved", () => {
    expect(answered(null, true).has("links")).toBe(false);
    expect(answered(null, true, true).has("links")).toBe(true);
  });
});
