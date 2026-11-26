import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "../events";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { takenBy } from "../queries";
import { projectHomeOf, workIdOf } from "../ui/map-model";
import { shareOf } from "@/modules/agent/ui/useWorkLive";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const T0 = Date.parse("2026-11-26T10:00:00Z");

describe("a running brick's bar", () => {
  // @spec client call 2026-11-24 01:04:44 · the loading bar moves with the usual time of past runs
  it("moves with the time against the usual, and is held short of the end", () => {
    expect(shareOf("2026-11-26T10:00:00Z", 100, T0)).toBe(0);
    expect(shareOf("2026-11-26T10:00:00Z", 100, T0 + 50_000)).toBeCloseTo(0.5);
    expect(shareOf("2026-11-26T10:00:00Z", 100, T0 + 500_000)).toBe(0.95);
    expect(shareOf("2026-11-26T10:00:00Z", null, T0 + 30_000)).toBeCloseTo(0.5); // no past run: a minute
    expect(shareOf("2026-11-26T10:00:05Z", 100, T0)).toBe(0); // a clock a little behind never reads negative
  });
  it("finds the work id in a result's href", () => {
    expect(workIdOf("/studio/p1/ai/w9")).toBe("w9");
    expect(workIdOf(null)).toBeNull();
  });
});

describe("one page per project", () => {
  // @spec client call 2026-11-24 01:25:55 · a posted plan's board is the project's page
  it("sends a posted plan with a project to it, and leaves any other plan's board alone", () => {
    expect(projectHomeOf({ state: "posted", project: { code: "P-AAAAAAA" } })).toBe("/projects/P-AAAAAAA");
    expect(projectHomeOf({ state: "posted", project: null })).toBeNull();
    expect(projectHomeOf({ state: "draft", project: { code: "P-AAAAAAA" } })).toBeNull();
  });
});

async function company(score: number, audience: "public" | "members" | "counterparties") {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  await db().updateTable("companies").set({ score, score_audience: audience }).where("id", "=", co.id).execute();
  return { co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("who has taken a project's bricks", () => {
  // @spec client call 2026-11-24 01:04:44 · the people on the project with their average trust
  it("lists the holders of the bricks given with their score where they show it, never a holder of a job it was not asked about", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const owner = await company(80, "public"), open = await company(40, "public"), shy = await company(60, "counterparties"), elsewhere = await company(90, "public"), viewer = await company(10, "public");
    const mk = async (by: typeof open) => {
      const j = shows(await post({ title: "Audit", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_accept" }, visibility: "public" } as never, { actor: owner.actor })) as { jobId: string };
      await db().updateTable("jobs").set({ approval: false }).where("id", "=", j.jobId).execute();
      shows(await accept({ jobId: j.jobId }, { actor: by.actor }));
      return j.jobId;
    };
    const [a, b, c] = [await mk(open), await mk(shy), await mk(elsewhere)];
    const r = await takenBy([a, b], owner.co.id, viewer.actor);
    expect(r.people.map((x) => x.id).sort()).toEqual([open.co.id, shy.co.id].sort());
    expect(r.people.find((x) => x.id === open.co.id)?.score).toBe(40);
    expect(r.people.find((x) => x.id === shy.co.id)?.score).toBeNull(); // hides its score from this viewer
    expect(r.average).toEqual({ value: 40, n: 1 });
    expect(r.people.some((x) => x.id === elsewhere.co.id)).toBe(false); // its job is another project's
    expect((await takenBy([a, b, c], owner.co.id, viewer.actor)).average).toEqual({ value: 65, n: 2 });
    expect((await takenBy([a], owner.co.id, shy.actor)).people).toHaveLength(1);
    expect(await takenBy([], owner.co.id, viewer.actor)).toEqual({ people: [], average: null });
  });
});
