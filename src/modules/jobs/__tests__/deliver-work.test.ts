// @spec §A job · 6, U2 · status report 2026-12-11, B16: a delivery carries the work itself, a file, a link, a note, read by the job's two sides only
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { fileForViewer } from "@/core/files";
import { post } from "../acts/post";
import { deliver } from "../acts/move";
import { deliveriesOf } from "../queries";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function taken() {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  const poster = await company(), holder = await company();
  const { jobId } = shows(await post({ title: "Write the launch copy", description: "Five pages.", fieldId: "PR", price: "80000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Five pages" }], paymentTerms: { hold: "none", kinds: ["fiat"] } }, { actor: poster.actor }));
  expect((await acceptNow({ jobId }, { actor: holder.actor })).ok).toBe(true);
  return { poster, holder, jobId };
}
const PDF = () => Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");

describe("what comes with a delivery", () => {
  it("keeps the file, the link and the note, and tells the poster", async () => {
    const { poster, holder, jobId } = await taken();
    const out = await deliver({ jobId, note: "All five, in one file.", link: "https://example.test/launch-copy", file: PDF() }, { actor: holder.actor });
    expect(out.ok, JSON.stringify(out)).toBe(true);
    for (const who of [poster, holder]) {
      const [d] = await deliveriesOf(jobId, who.actor);
      expect(d).toMatchObject({ note: "All five, in one file.", link: "https://example.test/launch-copy" });
      expect(await fileForViewer(d!.fileId!, who.actor)).toMatchObject({ kind: "job_delivery", mime: "application/pdf" });
    }
    const told = await db().selectFrom("notifications").select("body").where("person_id", "=", poster.p.id).where("kind", "=", "job.delivered").execute();
    expect(told.map((t) => t.body)).toEqual(["All five, in one file."]);
  });

  it("is read by nobody else: not another company, not a signed-out reader; an operator deciding a dispute reads it", async () => {
    const { holder, jobId } = await taken();
    expect((await deliver({ jobId, file: PDF() }, { actor: holder.actor })).ok).toBe(true);
    const fileId = (await deliveriesOf(jobId, holder.actor))[0]!.fileId!;
    const other = await company(); const op = await makePerson({ operator: true });
    expect(await deliveriesOf(jobId, other.actor)).toEqual([]);
    expect(await deliveriesOf(jobId, null)).toEqual([]);
    expect(await fileForViewer(fileId, other.actor)).toBeNull();
    expect(await fileForViewer(fileId, null)).toBeNull();
    expect(await deliveriesOf(jobId, await actorFor(op.id))).toHaveLength(1);
    expect(await fileForViewer(fileId, await actorFor(op.id))).not.toBeNull();
  });

  it("refuses a link that is not a web address and a file that is not what it says, and the job stays with its holder", async () => {
    const { holder, jobId } = await taken();
    for (const link of ["javascript:alert(1)", "example.test/copy", "ftp://example.test/x"]) expect((await deliver({ jobId, link }, { actor: holder.actor })).ok, link).toBe(false);
    expect((await deliver({ jobId, file: Buffer.from([0, 1, 2, 3, 0, 9]) }, { actor: holder.actor })).ok).toBe(false);
    expect((await db().selectFrom("jobs").select("state").where("id", "=", jobId).executeTakeFirstOrThrow()).state).not.toBe("delivered");
    expect((await deliver({ jobId }, { actor: holder.actor })).ok).toBe(true); // nothing has to come with it
    expect(await deliveriesOf(jobId, holder.actor)).toEqual([]);
  });
});
