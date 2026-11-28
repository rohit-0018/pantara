// The Studio's typeahead (design/29 §Typeahead, reworked 2026-11-28): it completes what the member is writing and never takes it over.
// Owner's screenshot: "create a plan for this" under an SEO answer offered "Draft a job" and "Post a job", and picking one would have put
// "Draft a job: " in place of the sentence.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { suggest, FROM_ANSWER, meaning } from "../suggest";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function member() { const p = await makePerson(); const co = await makeCompany(p.id); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }
const labels = (s: { label: string }[]) => s.map((x) => x.label);

describe("the typeahead", () => {
  it("a sentence under way is never offered the generic actions; under an answer, \"create a plan for this\" is offered the answer as jobs", async () => {
    const { actor } = await member();
    // @spec design/29 §Typeahead
    const after = await suggest("create a plan for this", actor, 8, { after: true });
    expect(after[0]).toEqual(FROM_ANSWER);
    expect(labels(after)).not.toContain("Draft a job");
    expect(labels(after)).not.toContain("Post a job");
    expect(labels(await suggest("create a plan for this", actor))).toEqual([]); // no answer above: nothing to point back at
    expect(labels(await suggest("I need someone to post a job about my bakery launch next week", actor))).not.toContain("Post a job");
  });

  it("a message just begun is offered the actions its words start; small words alone match nothing", async () => {
    const { actor } = await member();
    expect(labels(await suggest("post", actor))).toContain("Post a job");
    expect(labels(await suggest("owed", actor))).toEqual(["What am I owed?"]);
    expect(await suggest("a", actor)).toEqual([]);
    expect(await suggest("for this", actor)).toEqual([]);
    expect(meaning("create a plan for this")).toEqual(["create", "plan"]);
  });

  it("\"/\" lists everything the Studio can do, narrowed by the words after it", async () => {
    const { actor } = await member();
    const all = await suggest("", actor, 8, { slash: true });
    expect(all.length).toBeGreaterThanOrEqual(8);
    expect(all.every((s) => s.kind === "do")).toBe(true);
    expect(labels(await suggest("money", actor, 8, { slash: true }))).toEqual(["What am I owed?"]);
  });

  it("an earlier ask is offered when the words start it, not when they fall in its middle; another person's never", async () => {
    const { co, p, actor } = await member();
    const t = uuidv7();
    await db().insertInto("assistant_threads").values({ id: t, company_id: co.id, person_id: p.id, title: "x", screen: "/studio", surface: "studio" }).execute();
    await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: t, role: "member", body: "Plan a launch party for my bakery in Leeds" }).execute();
    expect(labels(await suggest("Plan a launch", actor))).toContain("Plan a launch party for my bakery in Leeds");
    expect(labels(await suggest("launch party", actor))).not.toContain("Plan a launch party for my bakery in Leeds");
    const other = await member();
    expect(labels(await suggest("Plan a launch", other.actor))).not.toContain("Plan a launch party for my bakery in Leeds");
  });
});
