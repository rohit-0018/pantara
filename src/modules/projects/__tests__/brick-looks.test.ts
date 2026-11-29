// A brick opened on a project's map is counted (client call 2026-11-07, 16:18; 0117): other companies once a day, never the owner.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { lookBrick } from "../acts/look";
import { projectInsightsOf } from "../workspace-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() { const p = await makePerson(); const co = await makeCompany(p.id); return { co, actor: await actorFor(p.id, co.id, "owner") }; }

describe("bricks opened on a project's map", () => {
  it("counts another company's open once a day; the owner's own opens count nothing", async () => {
    // @spec design/calls/2026-11-07 16:18 · clicks on a project's bricks
    const owner = await company(), reader = await company();
    const id = crypto.randomUUID(), code = `P-LK${Date.now().toString(36).slice(-5).toUpperCase()}`;
    await db().insertInto("projects").values({ id, company_id: owner.co.id, title: "Cafe", code } as never).execute();
    await db().insertInto("project_members").values({ project_id: id, company_id: reader.co.id, state: "joined", invited_by: owner.actor.personId } as never).execute();
    shows(await lookBrick({ code, brick: "plan:1:3" }, { actor: reader.actor }));
    shows(await lookBrick({ code, brick: "plan:1:3" }, { actor: reader.actor })); // the same day: once
    shows(await lookBrick({ code, brick: "plan:1:4" }, { actor: reader.actor }));
    shows(await lookBrick({ code, brick: "plan:1:3" }, { actor: owner.actor })); // the owner's own: nothing
    expect((await projectInsightsOf(id)).mapOpens).toBe(2);
  });
});
