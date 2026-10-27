// The plan caps hold when sent at once and through every door (review W3-close): each capped write locks the company before it counts,
// and an open job reaching a project counts the project wherever it arrives, not only when the project is made.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { post, saveTemplate } from "@/modules/jobs/acts/post";
import { saveSearch } from "@/modules/jobs/acts/saved";
import { create as createProject, addJob } from "@/modules/projects/acts/project";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const body = (title = "Cap race job") => ({ title, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" });
const openJobs = async (companyId: string) => Number((await db().selectFrom("jobs").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", companyId).where("state", "=", "open").executeTakeFirstOrThrow()).n);

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

describe("plan caps under load", () => {
  it("Free's 3 open jobs: eight posts at once leave exactly 3 open, the rest refused by the cap", async () => {
    const me = await company();
    const outs = await Promise.all(Array.from({ length: 8 }, (_, i) => post(body(`Cap race job ${i}`), { actor: me.actor })));
    expect(outs.filter((o) => o.ok)).toHaveLength(3);
    expect(outs.filter((o) => !o.ok).every((o) => !o.ok && o.code === "cap")).toBe(true);
    expect(await openJobs(me.co.id)).toBe(3);
  });

  it("Free's 3 templates and 3 saved searches hold when sent at once", async () => {
    const me = await company();
    const { jobId } = shows(await post(body(), { actor: me.actor })) as { jobId: string };
    const t = await Promise.all(Array.from({ length: 6 }, (_, i) => saveTemplate({ jobId, name: `T${i}` }, { actor: me.actor })));
    expect(t.filter((o) => o.ok)).toHaveLength(3);
    const s = await Promise.all(Array.from({ length: 6 }, (_, i) => saveSearch({ name: `S${i}`, params: { q: `term${i}` } }, { actor: me.actor })));
    expect(s.filter((o) => o.ok)).toHaveLength(3);
  });

  it("Free's 1 open project: empty projects filled after, a job posted into one, and adding an open job all count it", async () => {
    const me = await company();
    const a = shows(await createProject({ title: "First project" }, { actor: me.actor })) as { id: string };
    const b = shows(await createProject({ title: "Second project" }, { actor: me.actor })) as { id: string }; // empty: not open yet
    expect(shows(await post({ ...body("Into A"), projectId: a.id }, { actor: me.actor }))).toBeTruthy(); // A is now the one open project
    expect(await post({ ...body("Into B"), projectId: b.id }, { actor: me.actor })).toMatchObject({ ok: false, code: "cap" });
    const loose = shows(await post(body("On its own"), { actor: me.actor })) as { jobId: string };
    expect(await addJob({ projectId: b.id, jobId: loose.jobId }, { actor: me.actor })).toMatchObject({ ok: false, code: "cap" });
    expect((await addJob({ projectId: a.id, jobId: loose.jobId }, { actor: me.actor })).ok).toBe(true); // A is open already: no new place taken
  });
});
