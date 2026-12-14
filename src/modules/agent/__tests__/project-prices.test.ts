// studio_project says prices as jobs_edit takes them, so a price read back and changed is never 100x out (QA 2026-12-14 #52 review).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { callTool } from "../catalogue";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

describe("a project's prices read by the Studio", () => {
  // @spec QA 2026-12-14 #52 · prices in pounds once, read and written alike
  it("are said as written, jobs and plan rows alike, and one fed back into jobs_edit keeps its size", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const projectId = uuidv7(), jobId = uuidv7(), threadId = uuidv7();
    await db().insertInto("projects").values({ id: projectId, code: `P-Q${projectId.slice(-5).toUpperCase()}`, company_id: co.id, title: "Books", objective: "Books" }).execute();
    await db().insertInto("jobs").values({ id: jobId, code: `J-PP${jobId.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: co.id, title: "Year-end accounts", field_id: "PR", price: 50000n, currency: "GBP", state: "open", criteria: JSON.stringify([{ text: "Done" }]), posted_at: new Date() } as never).execute();
    await db().insertInto("project_jobs").values({ project_id: projectId, job_id: jobId, position: 1 } as never).execute();
    await db().insertInto("studio_plans").values({ id: uuidv7(), company_id: co.id, person_id: p.id, project_id: projectId, objective: "Books", state: "draft", rows: JSON.stringify([{ seq: 1, title: "Payroll", fieldId: "GN", price: "120000", currency: "GBP", criteria: [], dependsOn: [] }]) } as never).execute();
    await db().insertInto("assistant_threads").values({ id: threadId, company_id: co.id, person_id: p.id, title: "t", screen: "/studio", surface: "studio", project_id: projectId } as never).execute();
    const ctx = { actor, threadId, projectId, memberSaid: ["raise year-end accounts to the price it says plus 100"] };
    const read = await callTool("studio_project", {}, ctx);
    if (read.kind !== "read") throw new Error(JSON.stringify(read));
    const got = JSON.parse(read.result.text) as { jobs: { price: string }[]; plans: { rows: { price: string | null }[] }[] };
    expect(got.jobs[0]!.price).toBe("500.00");
    expect(got.plans[0]!.rows[0]!.price).toBe("1200.00");
    const edit = await callTool("jobs_edit", { jobId, price: got.jobs[0]!.price, title: "Year-end accounts and tax", intent: ctx.memberSaid[0] }, ctx);
    if (edit.kind !== "proposed") throw new Error(JSON.stringify(edit));
    expect(edit.card.changes).toEqual(expect.arrayContaining([{ label: "Title", before: "Year-end accounts", after: "Year-end accounts and tax" }]));
    expect(edit.card.changes?.some((c) => c.label === "Price")).toBe(false);
    expect(edit.proposal.input).toMatchObject({ price: "50000" });
  });
});
