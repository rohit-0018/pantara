import { describe, it, expect } from "vitest";
import { sql } from "kysely";
import { db, tx } from "@/core/db/client";
import { setPostRemoved } from "@/core/posts";
import { post, reply, like, unlike, quote, offer, edit, remove, follow, unfollow, report } from "../acts/feed";
import { feed, postWithReplies, followsOf } from "../queries";
import { post as postJob, edit as editJob } from "@/modules/jobs/acts/post";
import { wireExtras } from "../wire-queries";
import { followOf } from "@/modules/records/record-queries";
import { requestsFor } from "@/modules/messages/queries";
import { wireOffersOn } from "@/modules/jobs/queries";
import { sha256 } from "@/core/secret";
import { decideReport } from "@/modules/admin/acts/reports";
import { appeal, decideAppeal } from "@/modules/moderation/acts/appeals";
import { actorFor, makeCompany, makePerson, rerunMigration, shows } from "../../../../tests/setup/helpers";

async function company(name = "Co") {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }, { id: "FE", name: "Front End", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 3 }]).onConflict((oc) => oc.doNothing()).execute(); }

describe("the feed", () => {
  it("post, reply, like, quote; edits are recorded; a deleted post leaves its replies coherent under a tombstone; the record is attached", async () => {
    // @spec §The feed · 1, 2, 3, 5, U2
    await fields();
    const a = await company("A"); const b = await company("B");
    const root = shows(await post({ body: "Shipping the indexer this week." , fieldId: "PR" }, { actor: a.actor }));
    const r1 = shows(await reply({ parentId: root.postId, body: "Nice." }, { actor: b.actor }));
    const r2 = shows(await reply({ parentId: r1.postId, body: "Agreed, replying to the reply." }, { actor: a.actor })); // flattens under the root
    expect((await like({ postId: root.postId }, { actor: b.actor })).ok).toBe(true);
    await like({ postId: root.postId }, { actor: b.actor });
    let t = (await postWithReplies(root.postId, b.actor))!;
    expect(t).toMatchObject({ like_count: 1, reply_count: 2, liked: true, company_name: "A", delivered: 0, field_name: "Protocol Engineering" });
    expect(t.replies.map((x) => x.id)).toEqual([r1.postId, r2.postId]);
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", a.p.id).execute()).map((n) => n.kind)).toContain("post.replied");
    await unlike({ postId: root.postId }, { actor: b.actor });
    expect((await postWithReplies(root.postId, null))!.like_count).toBe(0);
    const q = shows(await quote({ quoteOfId: root.postId, body: "This is how it is done." }, { actor: b.actor }));
    expect((await feed({ kind: "all" }, null)).find((p) => p.id === q.postId)).toMatchObject({ quote_body: "Shipping the indexer this week.", quote_company: "A" });
    expect(await edit({ postId: root.postId, body: "Hijacked" }, { actor: b.actor })).toMatchObject({ ok: false, code: "not-yours" });
    expect((await edit({ postId: root.postId, body: "Shipping the indexer next week." }, { actor: a.actor })).ok).toBe(true);
    expect((await db().selectFrom("post_edits").select("body_before").where("post_id", "=", root.postId).execute())).toEqual([{ body_before: "Shipping the indexer this week." }]);
    expect((await remove({ postId: root.postId }, { actor: a.actor })).ok).toBe(true);
    t = (await postWithReplies(root.postId, null))!;
    expect(t).toMatchObject({ tombstone: true, body: "" });
    expect(t.replies.map((x) => x.body)).toEqual(["Nice.", "Agreed, replying to the reply."]);
    expect((await feed({ kind: "all" }, null)).map((p) => p.id)).not.toContain(root.postId); // ... but the top list hides it
    expect(await like({ postId: root.postId }, { actor: b.actor })).toMatchObject({ ok: false, code: "not-found" });
    // a removed post takes no new replies, neither on it nor under one of its replies (25 T-9)
    expect(await reply({ parentId: root.postId, body: "Late reply." }, { actor: b.actor })).toMatchObject({ ok: false, code: "removed" });
    expect(await reply({ parentId: r1.postId, body: "Under a reply." }, { actor: b.actor })).toMatchObject({ ok: false, code: "removed" });
    expect((await postWithReplies(root.postId, null))!.replies.length).toBe(2);
  });

  it("a root's reply count is its live replies: a deleted or upheld-removed reply lowers it once, a reversed removal raises it, a removed root keeps it", async () => {
    // @spec §The feed · 2, U2 (QA W3-9)
    const a = await company("A"); const b = await company("B");
    const op = await actorFor((await makePerson({ operator: true })).id);
    const root = shows(await post({ body: "Shipping the indexer." }, { actor: a.actor }));
    const r1 = shows(await reply({ parentId: root.postId, body: "One." }, { actor: b.actor }));
    const r2 = shows(await reply({ parentId: root.postId, body: "Two." }, { actor: b.actor }));
    const r3 = shows(await reply({ parentId: root.postId, body: "Three." }, { actor: b.actor }));
    const count = async () => (await postWithReplies(root.postId, null))!.reply_count;
    expect(await count()).toBe(3);
    expect((await remove({ postId: r1.postId }, { actor: b.actor })).ok).toBe(true);
    expect(await count()).toBe(2);
    expect(await remove({ postId: r1.postId }, { actor: b.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await count()).toBe(2);
    const rp = shows(await report({ postId: r2.postId, reason: "Spam" }, { actor: a.actor }));
    expect((await decideReport({ reportId: rp.reportId, decision: "upheld", reason: "Looked like spam." }, { actor: op })).ok).toBe(true);
    expect(await count()).toBe(1);
    const ap = shows(await appeal({ reportId: rp.reportId, about: "My removed reply", body: "It was a real reply about real work, not spam at all." }, { actor: b.actor }));
    expect((await decideAppeal({ appealId: ap.appealId, decision: "upheld", reason: "On review it is not spam." }, { actor: op })).ok).toBe(true);
    expect(await count()).toBe(2);
    let release = () => {};
    const first = tx(async (t) => { await setPostRemoved(t, r3.postId, true); await new Promise<void>((r) => (release = r)); });
    const second = remove({ postId: r3.postId }, { actor: b.actor }); // read it live, then waits on the first delete's lock
    for (let i = 0; !(await sql`select 1 from pg_locks l join pg_stat_activity a using (pid) where not l.granted and a.datname = current_database()`.execute(db())).rows.length; i++) {
      if (i >= 200) throw new Error("the second delete never waited on the first one's lock");
      await new Promise((r) => setTimeout(r, 10));
    }
    release(); await first;
    expect(await second).toMatchObject({ ok: false, code: "not-found" });
    expect(await db().selectFrom("events").select("id").where("name", "=", "post.deleted").where("subject_id", "=", r3.postId).execute()).toHaveLength(0);
    expect(await count()).toBe(1);
    expect((await remove({ postId: root.postId }, { actor: a.actor })).ok).toBe(true);
    expect(await count()).toBe(1);
    expect((await db().selectFrom("posts").select("reply_count").where("id", "in", [r1.postId, r2.postId, r3.postId]).execute()).map((x) => x.reply_count)).toEqual([0, 0, 0]);
  });

  it("0058 recounts a root whose replies were deleted before the fix (QA W3-9)", async () => {
    // @spec §The feed · U2
    const a = await company("A");
    const root = shows(await post({ body: "Stale count." }, { actor: a.actor }));
    const r = shows(await reply({ parentId: root.postId, body: "Gone." }, { actor: a.actor }));
    shows(await reply({ parentId: root.postId, body: "Stays." }, { actor: a.actor }));
    await db().updateTable("posts").set({ deleted_at: new Date() }).where("id", "=", r.postId).execute(); // the old delete left the count alone
    const zero = shows(await post({ body: "All gone." }, { actor: a.actor }));
    const z = shows(await reply({ parentId: zero.postId, body: "Gone too." }, { actor: a.actor }));
    await db().updateTable("posts").set({ deleted_at: new Date() }).where("id", "=", z.postId).execute();
    const right = shows(await post({ body: "Counted right." }, { actor: a.actor }));
    const xmin = async () => (await db().selectFrom("posts").select(sql<string>`xmin::text`.as("x")).where("id", "=", right.postId).executeTakeFirstOrThrow()).x;
    const x0 = await xmin();
    await rerunMigration("0058_week3_recounts");
    expect((await postWithReplies(root.postId, null))!.reply_count).toBe(1);
    expect((await postWithReplies(zero.postId, null))!.reply_count).toBe(0);
    expect(await xmin()).toBe(x0); // a root already right is not rewritten
  });

  it("an offer on a job post reaches the poster as a request; topics narrow the feed; a report enters the queue; posting is rate-limited", async () => {
    // @spec §The feed · 4, 6, 7, 8, U1, U3, U4, U5
    await fields();
    const a = await company("A"); const b = await company("B");
    const j = shows(await postJob({ title: "Index the bridge", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: a.actor }));
    expect(await post({ body: "Not mine", jobId: j.jobId }, { actor: b.actor })).toMatchObject({ ok: false, code: "bad-job" });
    // an open job past its deadline cannot be taken, so it cannot be offered on the Wire either (verify-CD COULD-4)
    const late = shows(await postJob({ title: "Late one", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: a.actor }));
    await db().updateTable("jobs").set({ deadline: new Date(Date.now() - 1000) }).where("id", "=", late.jobId).execute();
    expect(await post({ body: "Anyone?", jobId: late.jobId }, { actor: a.actor })).toMatchObject({ ok: false, code: "past-deadline" });
    await db().updateTable("companies").set({ score_audience: "counterparties" }).where("id", "=", a.co.id).execute(); // A shows its score to counterparties only: the Wire respects it (§How a record looks · 5)
    const ap = shows(await post({ body: "Our score is our business." }, { actor: a.actor }));
    expect((await feed({ kind: "all" }, b.actor)).find((p) => p.id === ap.postId)!.company_score).toBeNull();
    expect((await feed({ kind: "all" }, a.actor)).find((p) => p.id === ap.postId)!.company_score).not.toBeNull();
    await db().updateTable("companies").set({ score_audience: "public" }).where("id", "=", a.co.id).execute();
    const jp = shows(await post({ body: "Who can index this?", jobId: j.jobId, topic: "indexers" }, { actor: a.actor }));
    expect(await offer({ postId: jp.postId, body: "We can." }, { actor: a.actor })).toMatchObject({ ok: false, code: "self" });
    expect((await offer({ postId: jp.postId, body: "We can, by Friday." }, { actor: b.actor })).ok).toBe(true);
    expect(await offer({ postId: jp.postId, body: "Again" }, { actor: b.actor })).toMatchObject({ ok: false, code: "already" });
    expect((await requestsFor(a.co.id))[0]).toMatchObject({ kind: "offer", subject_id: j.jobId, body: "We can, by Friday.", from_name: "B" });
    expect((await wireOffersOn(j.jobId, a.co.id)).map((o) => o.name)).toEqual(["B"]); // the job page names the offer waiting (25 T-10)
    expect(await wireOffersOn(j.jobId, b.co.id)).toEqual([]);
    const fe = shows(await post({ body: "Front-end only.", fieldId: "FE" }, { actor: b.actor }));
    expect((await feed({ kind: "topic", topic: "indexers" }, null)).map((p) => p.id)).toEqual([jp.postId]);
    expect((await feed({ kind: "field", fieldId: "FE" }, null)).map((p) => p.id)).toEqual([fe.postId]);
    expect(await feed({ kind: "following" }, a.actor)).toEqual([]);
    expect((await follow({ topic: "field:fe" }, { actor: a.actor })).ok).toBe(true);
    expect(await followsOf(a.co.id)).toEqual(["field:FE"]);
    expect((await feed({ kind: "following" }, a.actor)).map((p) => p.id)).toEqual([fe.postId]);
    await unfollow({ topic: "field:FE" }, { actor: a.actor });
    expect(await feed({ kind: "following" }, a.actor)).toEqual([]);
    const rep = shows(await report({ postId: fe.postId, reason: "Spam" }, { actor: a.actor }));
    expect(await db().selectFrom("reports").select(["kind", "subject_id", "state"]).where("id", "=", rep.reportId).executeTakeFirst()).toEqual({ kind: "post", subject_id: fe.postId, state: "open" });
    let limited = false;
    for (let i = 0; i < 25 && !limited; i++) { const r = await post({ body: `flood ${i}` }, { actor: b.actor }); if (!r.ok && r.code === "rate-limited") limited = true; }
    expect(limited).toBe(true);
  });

  it("a job edited into a room after it was posted leaves the card for everyone outside the room, and takes no offer from them", async () => {
    // P3-2 (SPEC §Societies · U5, §The feed); P3-7
    await fields();
    const a = await company("A"); const out = await company("Out"); const ins = await company("In");
    const societyId = crypto.randomUUID();
    await db().insertInto("door_kinds").values({ kind: "open", evaluator: "open", description: "Anyone may join." }).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("societies").values({ id: societyId, slug: `room-${societyId.slice(-6)}`, name: "Room", purpose: "A room for the test.", owner_company_id: a.co.id, door_kind: "open" }).execute();
    await db().insertInto("society_members").values([{ society_id: societyId, company_id: a.co.id, role: "owner" }, { society_id: societyId, company_id: ins.co.id, role: "member" }]).execute();
    const j = shows(await postJob({ title: "Room secret", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: a.actor }));
    const jp = shows(await post({ body: "Anyone?", jobId: j.jobId }, { actor: a.actor }));
    expect((await feed({ kind: "all" }, out.actor)).find((p) => p.id === jp.postId)).toMatchObject({ job_id: j.jobId, job_title: "Room secret" });
    expect((await editJob({ jobId: j.jobId, visibility: "society", societyId }, { actor: a.actor })).ok).toBe(true);
    for (const v of [out.actor, null]) {
      const row = (await feed({ kind: "all" }, v)).find((p) => p.id === jp.postId)!;
      expect(row).toMatchObject({ job_id: null, job_code: null, job_title: null, job_price: null });
      expect((await postWithReplies(jp.postId, v))!.job_title).toBeNull();
    }
    expect((await wireExtras([{ id: jp.postId, job_id: j.jobId }], out.actor)).jobs.size).toBe(0); // even handed the id, no card
    expect((await feed({ kind: "all" }, ins.actor)).find((p) => p.id === jp.postId)).toMatchObject({ job_id: j.jobId, job_title: "Room secret" });
    expect(await offer({ postId: jp.postId, body: "We can." }, { actor: out.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await offer({ postId: jp.postId, body: "We can." }, { actor: ins.actor })).ok).toBe(true); // a room member sees the card, so may offer
    expect((await editJob({ jobId: j.jobId, visibility: "public" }, { actor: a.actor })).ok).toBe(true);
    await db().updateTable("jobs").set({ state: "withdrawn" }).where("id", "=", j.jobId).execute();
    expect(await offer({ postId: jp.postId, body: "We can." }, { actor: out.actor })).toMatchObject({ ok: false, code: "not-open" });
  });

  it("the posting limit is per member company, so a second colleague does not get a fresh allowance", async () => {
    // @spec §The feed L382, L391 (gap P3-9)
    const a = await company("A");
    const colleague = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: colleague.id, company_id: a.co.id, role: "manager" }).execute();
    const asColleague = await actorFor(colleague.id, a.co.id, "manager");
    let n = 0;
    for (let i = 0; i < 25; i++) { const r = await post({ body: `from the owner ${i}` }, { actor: a.actor }); if (!r.ok) break; n++; }
    expect(n).toBe(20);
    expect(await post({ body: "a colleague tries" }, { actor: asColleague })).toMatchObject({ ok: false, code: "rate-limited" });
    expect(await reply({ parentId: crypto.randomUUID(), body: "a reply too" }, { actor: asColleague })).toMatchObject({ ok: false, code: "rate-limited" });
    expect((await post({ body: "another company is free" }, { actor: (await company("B")).actor })).ok).toBe(true);
  });

  it("a post by a demo company carries the demonstration mark on the Wire and on its page, as the record does (25 T-20)", async () => {
    // @spec §Platform L577
    const real = await company("Real"); const fake = await company("Fake");
    await db().updateTable("companies").set({ demo: true }).where("id", "=", fake.co.id).execute();
    const rp = shows(await post({ body: "A real post." }, { actor: real.actor })); const fp = shows(await post({ body: "A demo post." }, { actor: fake.actor }));
    const list = await feed({ kind: "all" }, real.actor);
    expect(list.find((p) => p.id === rp.postId)!.demo).toBe(false);
    expect(list.find((p) => p.id === fp.postId)!.demo).toBe(true);
    expect((await postWithReplies(fp.postId, real.actor))!.demo).toBe(true);
  });

  it("a restricted company reads and likes the Wire but posts, replies, quotes and offers nothing, and is told why (27 S-5)", async () => {
    // @spec §Administration L519 (the restriction's stated effect)
    await fields();
    const a = await company("A"); const r = await company("R");
    const j = shows(await postJob({ title: "Index it", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: a.actor }));
    const root = shows(await post({ body: "Who can index this?", jobId: j.jobId }, { actor: a.actor }));
    await db().updateTable("companies").set({ state: "restricted", state_reason: "Spam on the Wire." }).where("id", "=", r.co.id).execute();
    const ra = await actorFor(r.p.id, r.co.id, "owner");
    for (const out of [await post({ body: "Still here." }, { actor: ra }), await reply({ parentId: root.postId, body: "Me!" }, { actor: ra }), await quote({ quoteOfId: root.postId, body: "Look." }, { actor: ra }), await offer({ postId: root.postId, body: "We can." }, { actor: ra })]) {
      expect(out).toMatchObject({ ok: false });
      if (!out.ok) expect(out.says).toContain("Spam on the Wire");
    }
    expect((await like({ postId: root.postId }, { actor: ra })).ok).toBe(true); // reading and liking stay
    expect(await db().selectFrom("posts").select("id").where("company_id", "=", r.co.id).execute()).toEqual([]);
    expect(await requestsFor(a.co.id)).toEqual([]);
  });

  it("a Wire offer obeys the poster's contact rule (the offer arrives without the note) and counts against the hourly message budget (27 S-9)", async () => {
    // @spec §Messages L345-347, L353 · U1; §Security L544
    await fields();
    const a = await company("A"); const b = await company("B"); const c = await company("C");
    const j = shows(await postJob({ title: "Index it", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: a.actor }));
    const jp = shows(await post({ body: "Who can index this?", jobId: j.jobId }, { actor: a.actor }));
    await db().updateTable("persons").set({ contact_rule: "worked_with" }).where("id", "=", a.p.id).execute();
    const o = await offer({ postId: jp.postId, body: "Visit our site for cheap tokens." }, { actor: b.actor });
    expect(o.ok && o.says).toContain("without your note");
    expect((await requestsFor(a.co.id))[0]).toMatchObject({ kind: "offer", from_name: "B", body: null });
    const n = await db().selectFrom("notifications").select("body").where("person_id", "=", a.p.id).where("kind", "=", "request.offer").executeTakeFirstOrThrow();
    expect(n.body).not.toContain("cheap tokens");
    await db().insertInto("rate_attempts").values(Array.from({ length: 120 }, () => ({ gate: "messages.send.hour", subject_hash: sha256(`messages.send.hour:${c.p.id}`) }))).execute();
    expect(await offer({ postId: jp.postId, body: "We can." }, { actor: c.actor })).toMatchObject({ ok: false, code: "rate-limited" });
  });
});

describe("following a company from its record (client call 2026-11-26, 36:45)", () => {
  it("follows a listed company: its posts are in Following, it is counted and told once; never your own company or an unlisted one", async () => {
    // @spec design/calls/2026-11-26-call-transcript 36:45 · follow
    await fields();
    const a = await company("Follower Co"); const b = await company("Followed Co");
    await db().updateTable("companies").set({ in_directory: true, state: "active" }).where("id", "in", [a.co.id, b.co.id]).execute();
    const bp = shows(await post({ body: "A post from the followed company." }, { actor: b.actor }));
    expect(await feed({ kind: "following" }, a.actor)).toEqual([]);
    expect(await follow({ topic: `company:${b.co.id}` }, { actor: a.actor })).toMatchObject({ ok: true, says: "Following Followed Co." });
    expect(await follow({ topic: `company:${b.co.id}` }, { actor: a.actor })).toMatchObject({ ok: true }); // twice is once
    expect((await feed({ kind: "following" }, a.actor)).map((p) => p.id)).toEqual([bp.postId]);
    expect(await followOf(b.co.id, a.co.id)).toMatchObject({ on: true, followers: 1 }); // with its posts and following counts (2026-12-04)
    const told = await db().selectFrom("notifications").select("kind").where("company_id", "=", b.co.id).where("kind", "=", "company.followed").execute();
    expect(told).toHaveLength(1);
    expect(await follow({ topic: `company:${a.co.id}` }, { actor: a.actor })).toMatchObject({ ok: false, code: "own" });
    await db().updateTable("companies").set({ in_directory: false }).where("id", "=", b.co.id).execute();
    const c = await company("Hidden Co");
    expect(await follow({ topic: `company:${b.co.id}` }, { actor: c.actor })).toMatchObject({ ok: false, code: "not-found" });
    await unfollow({ topic: `company:${b.co.id}` }, { actor: a.actor });
    expect(await followOf(b.co.id, a.co.id)).toMatchObject({ on: false, followers: 0 });
    expect(await feed({ kind: "following" }, a.actor)).toEqual([]);
  });
});

describe("For you on the Wire (client call 2026-11-26, 34:39)", () => {
  it("ranks the last two weeks for the reader: a reply-drawing post first, a followed company above a stranger; signed out reads Everything", async () => {
    // @spec design/calls/2026-11-26-call-transcript 34:39 · X's algorithm
    await fields();
    const me = await company("Reader Co"); const fol = await company("Followed Co"); const str = await company("Stranger Co"); const talk = await company("Talked Co");
    await db().updateTable("companies").set({ in_directory: true, state: "active" }).where("id", "in", [me.co.id, fol.co.id, str.co.id, talk.co.id]).execute();
    const plain = shows(await post({ body: "A plain post from a stranger." }, { actor: str.actor }));
    const followed = shows(await post({ body: "A post from a company I follow." }, { actor: fol.actor }));
    const talked = shows(await post({ body: "A post that drew replies." }, { actor: talk.actor }));
    await reply({ parentId: talked.postId, body: "Interesting, tell me more." }, { actor: str.actor });
    await reply({ parentId: talked.postId, body: "Happy to: we ship weekly." }, { actor: talk.actor }); // the author answers in its own thread
    await follow({ topic: `company:${fol.co.id}` }, { actor: me.actor });
    const mine = new Set([plain.postId, followed.postId, talked.postId]); // other tests in this file posted too
    const ranked = (await feed({ kind: "foryou" }, me.actor)).map((p) => p.id).filter((id) => mine.has(id));
    expect(ranked.indexOf(talked.postId)).toBe(0);
    expect(ranked.indexOf(followed.postId)).toBeLessThan(ranked.indexOf(plain.postId));
    expect((await feed({ kind: "foryou" }, null)).map((p) => p.id)).toEqual((await feed({ kind: "all" }, null)).map((p) => p.id)); // signed out: Everything, newest first
  });
});

