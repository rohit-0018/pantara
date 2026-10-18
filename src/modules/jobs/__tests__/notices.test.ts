// A job that ends while open tells whoever waited on it (design/26-gaps/notices.md N-13); code-only subjects carry the title (N-26).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { enqueue, runOnce } from "@/core/jobs";
import "../jobs";
import "@/modules/money/events";
import { post, withdraw } from "../acts/post";
import { invite, counterOffer } from "../acts/accept";
import { ask } from "../acts/questions";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import type { Actor } from "@/core/session";

const tomorrow = () => new Date(Date.now() + 86400_000);
const body = (over: Record<string, unknown> = {}) => ({ title: "Index the bridge events", description: "Subgraph plus a dashboard.", fieldId: "PR", price: "80000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });
async function company() {
  const p = await makePerson();
  const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() {
  await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
}
const posted = async (a: Actor, over: Record<string, unknown> = {}) => shows(await post(body(over), { actor: a })) as { jobId: string; code: string };
const told = async (personId: string, kind: string) => db().selectFrom("notifications").select(["title", "body", "href"]).where("person_id", "=", personId).where("kind", "=", kind).execute();

describe("a job that ends while open (26 N-13)", () => {
  it("withdrawn: each invited company and each company waiting on a counter-offer is told, with the reason", async () => {
    await fields();
    const poster = await company(); const invitee = await company(); const bidder = await company();
    const job = await posted(poster.actor);
    expect((await invite({ jobId: job.jobId, companyId: invitee.co.id }, { actor: poster.actor })).ok).toBe(true);
    expect((await counterOffer({ jobId: job.jobId, price: "95000" }, { actor: bidder.actor })).ok).toBe(true);
    expect((await withdraw({ jobId: job.jobId, reason: "Budget moved to next quarter." }, { actor: poster.actor })).ok).toBe(true);
    for (const who of [invitee, bidder]) {
      expect(await told(who.p.id, "job.withdrawn")).toEqual([{ title: `${job.code} was withdrawn · Index the bridge events`, body: "The reason given: Budget moved to next quarter. Your invitation or offer on it is closed.", href: `/jobs/${job.code}` }]);
    }
    expect((await db().selectFrom("counter_offers").select("state").where("job_id", "=", job.jobId).execute()).map((r) => r.state)).toEqual(["superseded"]);
    expect(await told(poster.p.id, "job.withdrawn")).toEqual([]);
  });

  it("expired: the same companies hear it expired", async () => {
    await fields();
    const poster = await company(); const invitee = await company(); const bidder = await company();
    const job = await posted(poster.actor);
    await invite({ jobId: job.jobId, companyId: invitee.co.id }, { actor: poster.actor });
    await counterOffer({ jobId: job.jobId, price: "900" }, { actor: bidder.actor });
    await db().updateTable("jobs").set({ deadline: new Date(Date.now() - 1000) }).where("id", "=", job.jobId).execute();
    await enqueue("jobs.expire"); await runOnce(10_000, "test");
    for (const who of [invitee, bidder]) expect((await told(who.p.id, "job.expired")).map((n) => n.title)).toEqual([`${job.code} expired · Index the bridge events`]);
    expect((await told(poster.p.id, "job.expired")).map((n) => n.title)).toEqual([`${job.code} expired with nobody holding it`]);
  });

  it("a question's notice names the job, not only its code (26 N-26)", async () => {
    await fields();
    const poster = await company(); const asker = await company();
    const job = await posted(poster.actor);
    expect((await ask({ jobId: job.jobId, body: "Is the dashboard public?" }, { actor: asker.actor })).ok).toBe(true);
    expect((await told(poster.p.id, "job.question")).map((n) => n.title)).toEqual([`A question on ${job.code} · Index the bridge events`]);
  });
});
