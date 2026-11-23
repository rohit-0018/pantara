import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { fileForViewer } from "@/core/files";
import "../events";
import { open, send, read, mute, archive, respondToRequest, toJob, report } from "../acts/conversations";
import { myCases } from "@/modules/moderation/queries";
import { THREAD_PAGE, INBOX_PAGE, conversationsFor, conversationsPage, thread, searchMessages, unreadMessages, requestsFor, jobInvitationsFor } from "../queries";
import { updateSettings } from "@/modules/accounts/acts/settings";
import { post, withdraw } from "@/modules/jobs/acts/post";
import { CANNOT_TAKE_WORK } from "@/modules/jobs/schema";
import { accept, respondToInvitation } from "@/modules/jobs/acts/accept";
import "@/modules/jobs/events";
import { post as wirePost, offer } from "@/modules/feed/acts/feed";
import { deliver, confirm, proposeHandOn, decideHandOn, respondToHandOn } from "@/modules/jobs/acts/move";
import { jobByCode } from "@/modules/jobs/queries";
import { counterOffer } from "@/modules/jobs/acts/accept";
import { apply as applyToRoom } from "@/modules/societies/acts/society";
import { sha256 } from "@/core/secret";
import { threadHref } from "../thread-href";
import { cutNotice, isSystemNote, cutCodeOf } from "../schema";
import { waitingOn, WAITING_CAP, standingsFor } from "../inbox-queries";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const made = await makeCompany(p.id); const co = { ...made, name: `Company ${made.handle}` }; // makeCompany's own naming
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"); // a real 1 × 1 PNG: images are re-encoded on the way in (25 I-5)

describe("messages", () => {
  it("the contact rule is enforced when a message is sent: anyone, worked_with, nobody; a held message is released when the recipient opens up", async () => {
    // @spec §Messages · 1, 6, 7, 8, U1, U2
    await fields();
    const a = await company(); const b = await company();
    await updateSettings({ contactRule: "worked_with" }, { actor: b.actor });
    const held = await open({ toCompanyId: b.co.id, body: "Hello, can we talk?" }, { actor: a.actor });
    expect(held.ok).toBe(true);
    const { conversationId } = shows(held) as { conversationId: string; held: boolean };
    expect((shows(held) as { held: boolean }).held).toBe(true);
    expect((await thread(conversationId, b.co.id))!.messages.length).toBe(0); // the recipient sees nothing
    expect((await thread(conversationId, a.co.id))!.messages[0]).toMatchObject({ state: "held" });
    expect(await unreadMessages(b.co.id)).toBe(0);
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", b.p.id).execute()).map((n) => n.kind)).not.toContain("message.received");
    await updateSettings({ contactRule: "anyone" }, { actor: b.actor });
    expect((await thread(conversationId, b.co.id))!.messages[0]).toMatchObject({ state: "released", body: "Hello, can we talk?" });
    expect(await unreadMessages(b.co.id)).toBe(1);
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", b.p.id).execute()).map((n) => n.kind)).toContain("message.released");
    await updateSettings({ contactRule: "nobody" }, { actor: b.actor });
    expect((await archive({ conversationId, on: true }, { actor: b.actor })).ok).toBe(true); // archiving the thread does not open the door
    expect((await conversationsFor(b.co.id)).map((c) => c.id)).not.toContain(conversationId);
    expect((await conversationsFor(b.co.id, { archived: true })).map((c) => c.id)).toContain(conversationId);
    const no = await send({ conversationId, body: "Still there?" }, { actor: a.actor });
    expect(no.ok).toBe(true); if (no.ok) expect(no.says).toContain("Held");
    expect((await thread(conversationId, b.co.id))!.messages.length).toBe(1);
    // worked together → allowed even under worked_with
    await updateSettings({ contactRule: "worked_with" }, { actor: b.actor });
    const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: b.actor }));
    await acceptNow({ jobId: j.jobId }, { actor: a.actor }); await deliver({ jobId: j.jobId }, { actor: a.actor }); await confirm({ jobId: j.jobId }, { actor: a.actor }); await confirm({ jobId: j.jobId }, { actor: b.actor });
    expect((await send({ conversationId, body: "Now we have worked together." }, { actor: a.actor })).says).toBe("Sent.");
  });

  it("the job room exists from acceptance with both parties; unread is accurate after the read act; mute silences; archive hides; attachments pass the file checks", async () => {
    // @spec §Messages · 2, 3, 9, 11, U3, U4, U6
    await fields();
    const poster = await company(); const holder = await company();
    const j = shows(await post({ title: "Index it", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    await acceptNow({ jobId: j.jobId }, { actor: holder.actor });
    const rooms = await conversationsFor(poster.co.id);
    expect(rooms.length).toBe(1);
    expect(rooms[0]).toMatchObject({ kind: "job", job_code: j.code, unread: 0 });
    expect(rooms[0]!.others.map((o) => o.handle)).toEqual([holder.co.handle]);
    const room = rooms[0]!.id;
    expect((await send({ conversationId: room, body: "Where do I find the ABI?" }, { actor: holder.actor })).ok).toBe(true);
    expect((await send({ conversationId: room, body: "", file: PNG }, { actor: holder.actor })).ok).toBe(true);
    expect(await send({ conversationId: room, body: "" }, { actor: holder.actor })).toMatchObject({ ok: false, code: "empty" });
    expect(await unreadMessages(poster.co.id)).toBe(2);
    expect((await conversationsFor(poster.co.id))[0]!.unread).toBe(2);
    const stranger = await company();
    expect(await send({ conversationId: room, body: "intruder" }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await thread(room, stranger.co.id)).toBeNull();
    expect((await read({ conversationId: room }, { actor: poster.actor })).ok).toBe(true);
    expect(await unreadMessages(poster.co.id)).toBe(0);
    const t = (await thread(room, poster.co.id))!;
    expect(t.messages.map((m) => m.state)).toEqual(["delivered", "delivered"]);
    expect(t.messages[1]!.mime).toBe("image/png");
    const fileId = t.messages[1]!.file_id!;
    expect((await fileForViewer(fileId, poster.actor))?.id).toBe(fileId); // the recipient reads what was sent to the room (security review L11)
    expect(await fileForViewer(fileId, stranger.actor)).toBeNull();
    expect((await mute({ conversationId: room, on: true }, { actor: poster.actor })).ok).toBe(true);
    const before = (await db().selectFrom("notifications").select("id").where("person_id", "=", poster.p.id).execute()).length;
    await send({ conversationId: room, body: "Ping" }, { actor: holder.actor });
    expect((await db().selectFrom("notifications").select("id").where("person_id", "=", poster.p.id).execute()).length).toBe(before);
    expect((await archive({ conversationId: room, on: true }, { actor: poster.actor })).ok).toBe(true);
    expect((await conversationsFor(poster.co.id)).length).toBe(0);
    expect((await conversationsFor(poster.co.id, { archived: true })).length).toBe(1);
    expect((await searchMessages("ABI", holder.co.id)).map((m) => m.conversation_id)).toEqual([room]);
    expect((await searchMessages("ABI", stranger.co.id)).length).toBe(0);
  });

  it("an agreed conversation becomes a priced job through the ordinary posting act, offered to the other side; requests are decided from the inbox", async () => {
    // @spec §Messages · 4, 5, U5
    await fields();
    const a = await company(); const b = await company();
    const { conversationId } = shows(await open({ toCompanyId: b.co.id, body: "Can you index our bridge for 900?" }, { actor: a.actor })) as { conversationId: string };
    const out = await toJob({ conversationId, title: "Index the bridge", fieldId: "PR", price: "90000", criteria: ["Subgraph deployed"] }, { actor: a.actor });
    expect(out.ok).toBe(true);
    const job = (await jobByCode(shows(out).code, b.actor))!;
    expect(job).toMatchObject({ state: "open", price: 90000n, visibility: "members" });
    expect(job.criteria).toEqual([{ text: "Subgraph deployed" }]);
    // the terms come across in words (the last thing said), the thread is named by its two companies, never by its id (walkthrough 22 F, S-4)
    expect(job.description).toContain("Can you index our bridge for 900?");
    expect(job.description).toContain(`between ${a.co.name} and ${b.co.name}`);
    expect(job.description).not.toContain(conversationId);
    const terms = shows(await toJob({ conversationId, title: "Index the bridge again", description: "900 for the bridge, two weeks.", fieldId: "PR", price: "90000", criteria: ["Bridge indexed"] }, { actor: a.actor }));
    expect((await jobByCode(terms.code, b.actor))!.description).toMatch(/^900 for the bridge, two weeks\./);
    expect(await db().selectFrom("job_invitations").select("state").where("job_id", "=", job.id).where("company_id", "=", b.co.id).executeTakeFirst()).toEqual({ state: "sent" });
    expect((await thread(conversationId, b.co.id))!.messages.at(-1)!.body).toContain(`/jobs/${terms.code}`); // the line the thread draws as a link
    expect(cutCodeOf((await thread(conversationId, b.co.id))!.messages.at(-1)!.body)).toBe(terms.code); // drawn as "Job cut from this conversation · <code>"
    expect(cutCodeOf("Can you index our bridge for 900?")).toBeNull();
    // a job invitation is a request on the requests page, and its answer records who and when (S-2, C-6)
    expect((await jobInvitationsFor(b.co.id)).map((i) => i.code).sort()).toEqual([job.code, terms.code].sort());
    const inv = await db().selectFrom("job_invitations").select("id").where("job_id", "=", terms.jobId).where("company_id", "=", b.co.id).executeTakeFirstOrThrow();
    expect((await respondToInvitation({ invitationId: inv.id, decision: "decline" }, { actor: b.actor })).ok).toBe(true);
    expect(await db().selectFrom("job_invitations").select(["state", "decided_by"]).where("id", "=", inv.id).executeTakeFirst()).toEqual({ state: "declined", decided_by: b.p.id });
    expect((await jobInvitationsFor(b.co.id)).map((i) => i.code)).toEqual([job.code]);
    // an offer names its job on the request (S-3)
    await db().insertInto("requests").values({ id: crypto.randomUUID(), kind: "offer", from_company_id: b.co.id, to_company_id: a.co.id, subject_type: "job", subject_id: job.id, body: "We can." }).execute();
    expect((await requestsFor(a.co.id)).find((x) => x.kind === "offer")).toMatchObject({ job_code: job.code, job_title: "Index the bridge" });
  });

  it("thread paging keeps the side list's archived and kind filters (review 23 R-9)", () => {
    expect(threadHref("c1", { archived: true, kind: "job" }, "m9")).toBe("/inbox/c1?archived=1&kind=job&before=m9");
    expect(threadHref("c1", { archived: true, kind: "job" })).toBe("/inbox/c1?archived=1&kind=job");
    expect(threadHref("c1", { archived: false, kind: "" }, "m9")).toBe("/inbox/c1?before=m9");
    expect(threadHref("c1")).toBe("/inbox/c1");
  });

  it("an accepted request's notice never links to /record/null: the handle comes from the company row (review 23 R-6)", async () => {
    const from = await company(); const to = await company();
    const id = crypto.randomUUID();
    await db().insertInto("requests").values({ id, kind: "invitation", from_company_id: from.co.id, to_company_id: to.co.id, subject_type: "company", subject_id: to.co.id, body: "Join us." }).execute();
    expect((await respondToRequest({ requestId: id, decision: "accept" }, { actor: { ...to.actor, companyHandle: null } })).ok).toBe(true);
    const hrefs = (await db().selectFrom("notifications").select("href").where("person_id", "=", from.p.id).where("kind", "=", "request.accepted").execute()).map((n) => n.href);
    expect(hrefs).toEqual([`/record/${to.co.handle}`]);
  });

  it("an introduction is agreed by the middle party, then accepted by the company introduced, before the three share a room; nobody's contact rule holds a message there", async () => {
    // @spec §The network · 5, U4; §Messages · 4, 6, 7 (walkthrough 22 F, S-6)
    const asker = await company(); const middle = await company(); const target = await company();
    await updateSettings({ contactRule: "worked_with" }, { actor: target.actor });
    const r1 = crypto.randomUUID();
    await db().insertInto("requests").values({ id: r1, kind: "introduction", from_company_id: asker.co.id, to_company_id: middle.co.id, via_company_id: target.co.id, subject_type: "company", subject_id: target.co.id, body: "We would like to meet them." }).execute();
    expect((await requestsFor(middle.co.id))[0]).toMatchObject({ kind: "introduction", via_name: target.co.name }); // the card names who they are to be introduced to
    expect(await respondToRequest({ requestId: r1, decision: "accept" }, { actor: asker.actor })).toMatchObject({ ok: false, code: "not-found" });
    const agreed = await respondToRequest({ requestId: r1, decision: "accept" }, { actor: middle.actor });
    expect(agreed.ok).toBe(true); if (agreed.ok) expect(agreed.says).toContain(`${target.co.name} is asked now`);
    expect(await respondToRequest({ requestId: r1, decision: "decline" }, { actor: middle.actor })).toMatchObject({ ok: false, code: "already-decided" });
    expect((await conversationsFor(target.co.id)).length).toBe(0); // not in a room yet: asked first
    const r2 = (await requestsFor(target.co.id))[0]!;
    expect(r2).toMatchObject({ kind: "introduction", subject_type: "request", state: "open", from_name: asker.co.name, via_name: middle.co.name });
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", target.p.id).execute()).map((n) => n.kind)).toContain("request.introduction");
    const opened = await respondToRequest({ requestId: r2.id, decision: "accept" }, { actor: target.actor });
    expect(opened.ok).toBe(true);
    const room = (await conversationsFor(target.co.id))[0]!;
    expect(room.others.map((o) => o.name).sort()).toEqual([asker.co.name, middle.co.name].sort());
    // the target's "worked with" rule does not hold the asker's message from the room they accepted, nor from the middle party
    expect((await send({ conversationId: room.id, body: "Thanks for having us." }, { actor: asker.actor })).says).toBe("Sent.");
    expect(await unreadMessages(middle.co.id)).toBeGreaterThan(0);
    expect((await thread(room.id, target.co.id))!.messages.at(-1)).toMatchObject({ state: "delivered", body: "Thanks for having us." });
    // a direct message between two of them is their own thread, not the introduction room
    const dm = shows(await open({ toCompanyId: middle.co.id, body: "Just us." }, { actor: asker.actor }));
    expect(dm.conversationId).not.toBe(room.id);
  });

  it("a new message brings an archived thread back, unread and notified; loading a thread does not read it, the read act does", async () => {
    // @spec §Messages · 2, 11, U3 (walkthrough 22 F, M-1, C-12)
    const a = await company(); const b = await company();
    const c = shows(await open({ toCompanyId: b.co.id, body: "Hello." }, { actor: a.actor }));
    expect((await read({ conversationId: c.conversationId }, { actor: b.actor })).ok).toBe(true);
    const archived = await archive({ conversationId: c.conversationId, on: true }, { actor: b.actor });
    expect(archived.ok).toBe(true); if (archived.ok) expect(archived.says).toContain("comes back to your inbox");
    expect((await conversationsFor(b.co.id)).length).toBe(0);
    const before = (await db().selectFrom("notifications").select("id").where("person_id", "=", b.p.id).where("kind", "=", "message.received").execute()).length;
    expect((await send({ conversationId: c.conversationId, body: "Are you still there?" }, { actor: a.actor })).ok).toBe(true);
    expect((await conversationsFor(b.co.id)).map((x) => [x.id, x.unread])).toEqual([[c.conversationId, 1]]);
    expect((await conversationsFor(b.co.id, { archived: true })).length).toBe(0);
    expect(await unreadMessages(b.co.id)).toBe(1);
    expect((await db().selectFrom("notifications").select("id").where("person_id", "=", b.p.id).where("kind", "=", "message.received").execute()).length).toBe(before + 1);
    await thread(c.conversationId, b.co.id); // the page loading the thread
    expect(await unreadMessages(b.co.id)).toBe(1);
    await read({ conversationId: c.conversationId }, { actor: b.actor }); // the act the shown thread fires
    expect(await unreadMessages(b.co.id)).toBe(0);
  });

  it("accepting a wire offer invites the offerer, who takes the job through the ordinary gate; a room with no message sorts by when it opened", async () => {
    // @spec §The feed · 4, U1; §A job · 4; §Messages · 2
    await fields();
    const poster = await company(); const offerer = await company();
    const j = shows(await post({ title: "Index the vault", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    const wp = shows(await wirePost({ body: "Who can index the vault?", jobId: j.jobId }, { actor: poster.actor }));
    shows(await offer({ postId: wp.postId, body: "We can, by Friday." }, { actor: offerer.actor }));
    const r = (await requestsFor(poster.co.id)).find((x) => x.kind === "offer")!;
    expect((await respondToRequest({ requestId: r.id, decision: "accept" }, { actor: poster.actor })).ok).toBe(true);
    const inv = await db().selectFrom("job_invitations").select(["id", "state"]).where("job_id", "=", j.jobId).where("company_id", "=", offerer.co.id).executeTakeFirstOrThrow();
    expect(inv.state).toBe("sent");
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", offerer.p.id).execute()).map((n) => n.kind)).toContain("job.invited");
    expect((await respondToInvitation({ invitationId: inv.id, decision: "accept" }, { actor: offerer.actor })).ok).toBe(true);
    expect((await jobByCode(j.code, poster.actor))!.holder_company_id).toBe(offerer.co.id);
    // the job room (no message yet) opened after nothing else; a direct conversation with a message sent later sorts above it
    const c = shows(await open({ toCompanyId: offerer.co.id, body: "Welcome aboard." }, { actor: poster.actor }));
    const list = await conversationsFor(poster.co.id);
    expect(list[0]!.id).toBe(c.conversationId);
    expect(list[1]!.kind).toBe("job");
  });

  it("an offer from the wire goes only on an open job, and the poster cannot accept one whose job moved on (gap P3-7)", async () => {
    // @spec §The feed · 4, U1
    await fields();
    const poster = await company(); const early = await company(); const late = await company(); const taker = await company();
    const mk = async (title: string) => { const j = shows(await post({ title, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor })); return { ...j, postId: shows(await wirePost({ body: `Who can do ${title}?`, jobId: j.jobId }, { actor: poster.actor })).postId as string }; };
    const j = await mk("Index the vault");
    expect((await offer({ postId: j.postId, body: "We can." }, { actor: early.actor })).ok).toBe(true);
    expect((await acceptNow({ jobId: j.jobId }, { actor: taker.actor })).ok).toBe(true);
    const refused = await offer({ postId: j.postId, body: "Us too." }, { actor: late.actor });
    expect(refused).toMatchObject({ ok: false, code: "not-open" });
    if (!refused.ok) expect(refused.says).toContain("somebody holds it");
    const r = (await requestsFor(poster.co.id)).find((x) => x.kind === "offer" && x.subject_id === j.jobId)!;
    const no = await respondToRequest({ requestId: r.id, decision: "accept" }, { actor: poster.actor });
    expect(no).toMatchObject({ ok: false, code: "not-open" });
    expect(await db().selectFrom("requests").select("state").where("id", "=", r.id).executeTakeFirst()).toEqual({ state: "open" }); // nothing says "accepted" over an invitation never written
    expect((await respondToRequest({ requestId: r.id, decision: "decline" }, { actor: poster.actor })).ok).toBe(true);
    const w = await mk("Withdrawn one");
    expect((await withdraw({ jobId: w.jobId, reason: "Not needed now" }, { actor: poster.actor })).ok).toBe(true);
    expect(await offer({ postId: w.postId, body: "We can." }, { actor: late.actor })).toMatchObject({ ok: false, code: "not-open" });
    const d = await mk("Deadline one");
    await db().updateTable("jobs").set({ deadline: new Date(Date.now() - 1000) }).where("id", "=", d.jobId).execute();
    expect(await offer({ postId: d.postId, body: "We can." }, { actor: late.actor })).toMatchObject({ ok: false, code: "past-deadline" });
  });

  it("cutting a job from a thread honours the other side's contact rule and works only between two companies (gap P3-1)", async () => {
    // @spec §Messages · 4, 6, 7, U1
    await fields();
    const a = await company(); const b = await company(); const c = await company();
    await updateSettings({ contactRule: "nobody" }, { actor: b.actor });
    const { conversationId } = shows(await open({ toCompanyId: b.co.id, body: "Can you index our bridge?" }, { actor: a.actor })) as { conversationId: string };
    const held = await toJob({ conversationId, title: "Index the bridge", fieldId: "PR", price: "90000", criteria: ["Subgraph deployed"] }, { actor: a.actor });
    expect(held).toMatchObject({ ok: false, code: "contact-rule" });
    expect(await db().selectFrom("job_invitations").select("id").where("company_id", "=", b.co.id).execute()).toEqual([]);
    await updateSettings({ contactRule: "anyone" }, { actor: b.actor });
    // a room of three is no pair: there is no one other side to offer the job to
    const room = crypto.randomUUID();
    await db().insertInto("conversations").values({ id: room, kind: "direct", title: "Introduction" }).execute();
    await db().insertInto("conversation_members").values([a.co.id, b.co.id, c.co.id].map((company_id) => ({ conversation_id: room, company_id }))).execute();
    expect(await toJob({ conversationId: room, title: "Index the bridge", fieldId: "PR", price: "90000", criteria: ["Subgraph deployed"] }, { actor: a.actor })).toMatchObject({ ok: false, code: "not-direct" });
    expect(await toJob({ conversationId, title: "Index the bridge", fieldId: "PR", price: "90000", criteria: [] }, { actor: a.actor })).toMatchObject({ ok: false, code: "input" }); // what done means is required (gap P1-12)
    // a suspended company cannot take work, so no job is cut and offered to it, in the words jobs.post uses (QA W3-12a)
    await db().updateTable("companies").set({ state: "suspended" }).where("id", "=", b.co.id).execute();
    expect(await toJob({ conversationId, title: "Index the bridge", fieldId: "PR", price: "90000", criteria: ["Subgraph deployed"] }, { actor: a.actor })).toMatchObject({ ok: false, code: "bad-company", says: CANNOT_TAKE_WORK });
    expect(await db().selectFrom("job_invitations").select("id").where("company_id", "=", b.co.id).execute()).toEqual([]);
    await db().updateTable("companies").set({ state: "active" }).where("id", "=", b.co.id).execute();
    expect((await toJob({ conversationId, title: "Index the bridge", fieldId: "PR", price: "90000", criteria: ["Subgraph deployed"] }, { actor: a.actor })).ok).toBe(true);
  });

  it("a conversation can be reported: the report names the other side, carries their last messages, and the reporter follows it from Help", async () => {
    // @spec §Messages · 11; §A company record · 10
    const a = await company(); const b = await company();
    const c = shows(await open({ toCompanyId: b.co.id, body: "Hello." }, { actor: a.actor }));
    await send({ conversationId: c.conversationId, body: "Buy my token, 100x guaranteed." }, { actor: b.actor });
    const r = shows(await report({ conversationId: c.conversationId, reason: "Unsolicited promotion." }, { actor: a.actor }));
    const row = await db().selectFrom("reports").selectAll().where("id", "=", r.reportId).executeTakeFirstOrThrow();
    expect(row).toMatchObject({ kind: "conversation", subject_company_id: b.co.id, by_company_id: a.co.id });
    expect((row.evidence as { recent: string[] }).recent).toEqual(["Buy my token, 100x guaranteed."]);
    expect((await myCases(a.co.id)).reports[0]).toMatchObject({ id: r.reportId, kind: "conversation", against: false });
    expect(await report({ conversationId: c.conversationId, reason: "Not mine." }, { actor: (await company()).actor })).toMatchObject({ ok: false, code: "not-found" });
  });

  it("a held message is released when the two companies start a job together; sending is rate-limited per minute", async () => {
    // @spec §Messages · 8; §Security · 5
    await fields();
    const poster = await company(); const holder = await company();
    await updateSettings({ contactRule: "worked_with" }, { actor: holder.actor });
    const c = shows(await open({ toCompanyId: holder.co.id, body: "We would like to work with you." }, { actor: poster.actor }));
    expect((await thread(c.conversationId, holder.co.id))!.messages.length).toBe(0); // held: the holder sees nothing yet
    await read({ conversationId: c.conversationId }, { actor: holder.actor }); // read while empty: a release later must still count as unread
    const j = shows(await post({ title: "Index it", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    expect((await acceptNow({ jobId: j.jobId }, { actor: holder.actor })).ok).toBe(true);
    expect((await thread(c.conversationId, holder.co.id))!.messages.length).toBe(0); // "worked with" means confirmed, not accepted
    await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
    expect((await thread(c.conversationId, holder.co.id))!.messages.map((m) => m.state)).toEqual(["released"]);
    expect(await unreadMessages(holder.co.id)).toBe(1); // delivered on release, not when it was written (third audit, SHOULD 4)
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", holder.p.id).execute()).map((n) => n.kind)).toContain("message.released");
    let refused = null;
    for (let i = 0; i < 12; i++) { const r = await send({ conversationId: c.conversationId, body: `Message ${i}` }, { actor: poster.actor }); if (!r.ok) { refused = r; break; } }
    expect(refused).toMatchObject({ ok: false, code: "rate-limited" });
  });

  it("sending checks the hourly cap as well as the minute one; counter-offers, room applications and request answers share it", async () => {
    // @spec §Security L544, L553 (gap P4-6)
    await fields();
    const a = await company(); const b = await company();
    const c = shows(await open({ toCompanyId: b.co.id, body: "Hello there." }, { actor: a.actor }));
    expect((await send({ conversationId: c.conversationId, body: "Under the cap." }, { actor: a.actor })).ok).toBe(true);
    // the hour is full (120 already this hour) while the minute is not
    await db().insertInto("rate_attempts").values(Array.from({ length: 120 }, () => ({ gate: "messages.send.hour", subject_hash: sha256(`messages.send.hour:${a.p.id}`) }))).execute();
    expect(await send({ conversationId: c.conversationId, body: "Over the hour." }, { actor: a.actor })).toMatchObject({ ok: false, code: "rate-limited" });
    expect((await thread(c.conversationId, a.co.id))!.messages.map((m) => m.body)).not.toContain("Over the hour.");
    const id = crypto.randomUUID();
    expect(await counterOffer({ jobId: id, price: "1000", note: "Lower?" }, { actor: a.actor })).toMatchObject({ ok: false, code: "rate-limited" });
    expect(await applyToRoom({ societyId: id }, { actor: a.actor })).toMatchObject({ ok: false, code: "rate-limited" });
    expect(await respondToRequest({ requestId: id, decision: "accept" }, { actor: a.actor })).toMatchObject({ ok: false, code: "rate-limited" });
    // another person is not held by a's cap
    expect((await send({ conversationId: c.conversationId, body: "From b." }, { actor: b.actor })).ok).toBe(true);
  });

  it("a thread past one page shows its newest messages, oldest first, with the older ones a page away", async () => {
    // @spec §Messages L344 (gap P3-5)
    const a = await company(); const b = await company();
    const c = shows(await open({ toCompanyId: b.co.id, body: "Message 0" }, { actor: a.actor }));
    const t0 = Date.now() - 86400_000;
    await db().insertInto("messages").values(Array.from({ length: THREAD_PAGE + 10 }, (_, i) => ({ id: crypto.randomUUID(), conversation_id: c.conversationId, company_id: a.co.id, person_id: a.p.id, body: `Message ${i + 1}`, created_at: new Date(t0 + (i + 1) * 1000) }))).execute();
    const newest = await db().selectFrom("messages").select("body").where("conversation_id", "=", c.conversationId).orderBy("created_at", "desc").executeTakeFirstOrThrow();
    const t = (await thread(c.conversationId, b.co.id))!;
    expect(t.messages.length).toBe(THREAD_PAGE);
    expect(t.messages.at(-1)!.body).toBe(newest.body); // the newest is shown, last
    expect(t.messages[0]!.created_at.getTime()).toBeLessThan(t.messages.at(-1)!.created_at.getTime());
    expect(t.older).toBe(t.messages[0]!.id);
    const before = (await thread(c.conversationId, b.co.id, { before: t.older }))!;
    expect(before.paged).toBe(true);
    expect(before.older).toBeNull();
    expect(before.messages.length).toBe(THREAD_PAGE + 11 - THREAD_PAGE); // the rest, with nothing shown twice
    expect(before.messages.map((m) => m.id)).not.toContain(t.messages[0]!.id);
    expect(before.messages.at(-1)!.created_at.getTime()).toBeLessThan(t.messages[0]!.created_at.getTime());
  });

  it("the inbox pages by keyset: every conversation is reached, latest first, none twice (P3-8)", async () => {
    // @spec §Messages · 345
    const me = await company();
    const others = [await company(), await company(), await company(), await company()];
    for (const o of others) shows(await open({ toCompanyId: o.co.id, body: "Hello" }, { actor: me.actor }));
    const all = (await conversationsFor(me.co.id)).map((c) => c.id);
    expect(all.length).toBe(4);
    const seen: string[] = []; let before: string | undefined;
    for (let i = 0; i < 4; i++) { const p = await conversationsPage(me.co.id, { limit: 3, before }); seen.push(...p.rows.map((r) => r.id)); if (!p.next) break; before = p.next; }
    expect(seen).toEqual(all);
  });

  it("after a hand-on the new holder reads the job room only from the hand-on: no earlier message, preview, unread, search hit or attachment; the previous holder is no longer named (24 E-4, E-15)", async () => {
    await fields();
    const poster = await company(); const holder = await company(); const third = await company();
    const j = shows(await post({ title: "Index it", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    await acceptNow({ jobId: j.jobId }, { actor: holder.actor });
    const room = (await conversationsFor(poster.co.id))[0]!.id;
    expect((await send({ conversationId: room, body: "We will settle at four thousand pounds privately" }, { actor: holder.actor })).ok).toBe(true);
    expect((await send({ conversationId: room, body: "", file: PNG }, { actor: holder.actor })).ok).toBe(true);
    const fileId = (await db().selectFrom("messages").select("file_id").where("conversation_id", "=", room).where("file_id", "is not", null).executeTakeFirstOrThrow()).file_id!;
    const ho = shows(await proposeHandOn({ jobId: j.jobId, toCompanyId: third.co.id, reason: "They have the indexer" }, { actor: holder.actor }));
    expect((await decideHandOn({ handOnId: ho.handOnId, decision: "agree" }, { actor: poster.actor })).ok).toBe(true);
    expect((await respondToHandOn({ handOnId: ho.handOnId, decision: "accept" }, { actor: third.actor })).ok).toBe(true);
    const t = await thread(room, third.co.id);
    expect(t!.messages).toEqual([]);
    expect((await conversationsFor(third.co.id))[0]).toMatchObject({ id: room, unread: 0, last: null });
    expect(await unreadMessages(third.co.id)).toBe(0);
    expect(await searchMessages("thousand", third.co.id)).toEqual([]);
    expect(await fileForViewer(fileId, third.actor)).toBeNull();
    expect((await thread(room, poster.co.id))!.messages.length).toBe(2); // the poster keeps the whole room
    expect((await thread(room, poster.co.id))!.messages.every((m) => m.company_name === "A company that left" && m.person_name === null)).toBe(true); // the previous holder left: not named
    expect((await conversationsFor(poster.co.id))[0]!.others.map((o) => o.handle)).toEqual([third.co.handle]); // the previous holder left: not named
    expect((await send({ conversationId: room, body: "Welcome aboard" }, { actor: poster.actor })).ok).toBe(true);
    expect((await thread(room, third.co.id))!.messages.map((m) => m.body)).toEqual(["Welcome aboard"]);
    expect(await unreadMessages(third.co.id)).toBe(1);
  });
});

describe("cutting a job from a thread", () => {
  it("the terms come from a person's last words, never the notice an earlier cut wrote into the thread (24 T-8)", async () => {
    await fields();
    const a = await company(); const b = await company();
    const { conversationId } = shows(await open({ toCompanyId: b.co.id, body: "Two weeks, 900 for the bridge." }, { actor: a.actor })) as { conversationId: string };
    const first = shows(await toJob({ conversationId, title: "Index the bridge", fieldId: "PR", price: "90000", criteria: ["Subgraph deployed"] }, { actor: a.actor }));
    expect((await thread(conversationId, a.co.id))!.messages.at(-1)!.body).toBe(cutNotice(first.code));
    expect(isSystemNote(cutNotice(first.code))).toBe(true);
    expect(isSystemNote("Posted as job J-PRAAACN, see you there")).toBe(false);
    const second = shows(await toJob({ conversationId, title: "Index the bridge again", fieldId: "PR", price: "90000", criteria: ["Bridge indexed"] }, { actor: a.actor }));
    const job = (await jobByCode(second.code, b.actor))!;
    expect(job.description).toContain("Two weeks, 900 for the bridge.");
    expect(job.description).not.toContain("Posted as job");
  });
});

describe("inbox at volume (25 F-1, F-9)", () => {
  it("each waiting kind shows at most WAITING_CAP cards, the longest waiting first, and counts the rest", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const t0 = Date.now() - 30 * 86400_000;
    const jobs = Array.from({ length: WAITING_CAP + 7 }, (_, i) => { const id = crypto.randomUUID(); return { id, code: `J-IV${id.slice(-6).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: poster.co.id, holder_company_id: holder.co.id, title: `Delivered ${i}`, field_id: "PR", price: 1000, currency: "GBP", state: "delivered", posted_at: new Date(t0), accepted_at: new Date(t0), delivered_at: new Date(t0 + i * 3600_000) }; });
    await db().insertInto("jobs").values(jobs).execute();
    for (const side of [poster, holder]) {
      const w = await waitingOn(side.co.id);
      const del = w.filter((x) => x.kind === "delivery");
      expect(del).toHaveLength(WAITING_CAP);
      expect(del[0]!.kind === "delivery" && del[0]!.job.title).toBe("Delivered 0"); // the longest waiting is shown
      expect(w.more).toEqual({ delivery: 7 });
      expect(w.total).toBe(WAITING_CAP + 7);
    }
    expect((await waitingOn(poster.co.id, 100)).filter((x) => x.kind === "delivery")).toHaveLength(WAITING_CAP + 7);
  });

  it("a room's preview is its newest delivered message, one per room, and the inbox pages 50 rooms at a time", async () => {
    const me = await company(); const other = await company();
    const c = shows(await open({ toCompanyId: other.co.id, body: "first" }, { actor: me.actor })) as { conversationId: string };
    shows(await send({ conversationId: c.conversationId, body: "second" }, { actor: other.actor }));
    shows(await send({ conversationId: c.conversationId, body: "third" }, { actor: me.actor }));
    const [room] = await conversationsFor(me.co.id);
    expect(room!.last).toMatchObject({ body: "third", company_id: me.co.id });
    expect(INBOX_PAGE).toBe(50);
  });
  it("the standing beside a name in a thread is the one the record shows this viewer: hidden from a stranger when kept for counterparties", async () => {
    // @spec §How a record looks · 5
    const a = await company(); const b = await company();
    await db().updateTable("companies").set({ score: 64, score_audience: "public" }).where("id", "=", b.co.id).execute();
    expect((await standingsFor(a.actor, [b.co.id, b.co.id])).get(b.co.id)).toBe(64);
    await db().updateTable("companies").set({ score_audience: "counterparties" }).where("id", "=", b.co.id).execute();
    expect((await standingsFor(a.actor, [b.co.id])).get(b.co.id)).toBeNull();
    expect((await standingsFor(b.actor, [b.co.id])).get(b.co.id)).toBe(64); // its own people see it
    expect((await standingsFor(a.actor, [])).size).toBe(0);
  });
});
