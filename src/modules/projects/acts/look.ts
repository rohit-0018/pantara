// projects.lookBrick — a brick opened on a project's map by a company other than its owner, counted once a day per company (client call
// 2026-11-07, 16:18; 0117). A posted brick counts as a look at its job (jobs.look keeps that count); a plan brick not posted yet is counted
// here by its map key. A company that cannot see the project counts nothing, and the owner's own opens are not interest.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { projectByCode } from "../queries";

export const lookBrick = defineAct({
  name: "projects.lookBrick",
  input: z.object({ code: z.string().trim().regex(/^P-[A-Z0-9]{3,16}$/i), brick: z.string().trim().min(1).max(120) }),
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const p = await projectByCode(input.code.toUpperCase(), actor);
    if (!p || p.company_id === actor.companyId) return did("Noted.");
    await tx.insertInto("project_brick_looks").values({ project_id: p.id, brick: input.brick, company_id: actor.companyId! }).onConflict((oc) => oc.doNothing()).execute();
    return did("Noted.");
  },
});
