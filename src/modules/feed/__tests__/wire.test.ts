import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { post, reply, follow } from "../acts/feed";
import { feed } from "../queries";
import { wireExtras, lensCounts, dayRules, wireFlank } from "../wire-queries";
import { post as postJob } from "@/modules/jobs/acts/post";
import { inbox } from "@/modules/notifications/queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("the Wire's extras", () => {
  it("draws the carried job, the first two replies, the lens counts, the day rules and the flank from the record", async () => {
    await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
    const a = await company("Wire A"); const b = await company("Wire B");
    const tag = `w${Date.now().toString(36)}`;
    const j = shows(await postJob({ title: "Index the wire", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: a.actor })) as { jobId: string };
    const root = shows(await post({ body: "Who can index this?", fieldId: "PR", topic: tag, jobId: j.jobId }, { actor: a.actor })) as { postId: string };
    for (const body of ["One", "Two", "Three"]) await reply({ parentId: root.postId, body }, { actor: b.actor });
    await follow({ topic: `tag:${tag}` }, { actor: b.actor });

    const rows = await feed({ kind: "topic", topic: tag }, b.actor);
    const x = await wireExtras(rows, b.actor);
    expect(x.jobs.get(j.jobId)).toMatchObject({ field_id: "PR", hue_solid: "#2f6fed", offers: 0 });
    expect(x.replies.get(root.postId)!.map((r) => r.body)).toEqual(["One", "Two"]);

    const c = await lensCounts(b.actor);
    expect(c.following).toBe(1);
    expect(c.everything).toBeGreaterThanOrEqual(1);
    const d = dayRules(rows, b.actor.settings, c.served);
    expect(d.at.get(0)).toEqual({ label: "Today", n: 1 });
    expect(d.today).toBe(1);

    const f = await wireFlank(b.actor);
    expect(f.topics.find((t) => t.topic === tag)).toMatchObject({ n: 1, followed: true });
    expect(f.windows.find((w) => w.id === "24h")!.rows.map((r) => r.title)).toContain("Index the wire");

    // the flank's notices: what happened to the poster's posts, for the company acting, and nothing else
    const WIRE_KINDS = ["post.replied", "request.offer"];
    const mine = await inbox(a.p.id, { kinds: WIRE_KINDS, companyId: a.co.id, limit: 5 });
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((n) => n.kind === "post.replied" && n.href === `/wire/${root.postId}`)).toBe(true);
    expect(await inbox(b.p.id, { kinds: WIRE_KINDS, companyId: b.co.id })).toEqual([]);
    expect(await inbox(a.p.id, { kinds: [] })).toEqual([]);
  });
});
