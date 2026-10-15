import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { fileForViewer } from "@/core/files";
import "../events";
import { open, send, read, mute, archive, respondToRequest, toJob, report } from "../acts/conversations";
import { myCases } from "@/modules/moderation/queries";
import { conversationsFor, thread, searchMessages, unreadMessages, requestsFor } from "../queries";
import { updateSettings } from "@/modules/accounts/acts/settings";
import { post } from "@/modules/jobs/acts/post";
import { accept, respondToInvitation } from "@/modules/jobs/acts/accept";
import "@/modules/jobs/events";
import { post as wirePost, offer } from "@/modules/feed/acts/feed";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { jobByCode } from "@/modules/jobs/queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);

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
    await archive({ conversationId }, { actor: b.actor }); // archiving the thread does not open the door
    const no = await send({ conversationId, body: "Still there?" }, { actor: a.actor });
    expect(no.ok).toBe(true); if (no.ok) expect(no.says).toContain("Held");
    expect((await thread(conversationId, b.co.id))!.messages.length).toBe(1);
    // worked together → allowed even under worked_with
    await updateSettings({ contactRule: "worked_with" }, { actor: b.actor });
    const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: b.actor }));
    await accept({ jobId: j.jobId }, { actor: a.actor }); await deliver({ jobId: j.jobId }, { actor: a.actor }); await confirm({ jobId: j.jobId }, { actor: a.actor }); await confirm({ jobId: j.jobId }, { actor: b.actor });
    expect((await send({ conversationId, body: "Now we have worked together." }, { actor: a.actor })).says).toBe("Sent.");
  });

  it("the job room exists from acceptance with both parties; unread is accurate after the read act; mute silences; archive hides; attachments pass the file checks", async () => {
    // @spec §Messages · 2, 3, 9, 11, U3, U4, U6
    await fields();
    const poster = await company(); const holder = await company();
    const j = shows(await post({ title: "Index it", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    await accept({ jobId: j.jobId }, { actor: holder.actor });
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
    expect(await db().selectFrom("job_invitations").select("state").where("job_id", "=", job.id).where("company_id", "=", b.co.id).executeTakeFirst()).toEqual({ state: "sent" });
    expect((await thread(conversationId, b.co.id))!.messages.at(-1)!.body).toContain(job.code);
    await db().insertInto("requests").values({ id: crypto.randomUUID(), kind: "introduction", from_company_id: a.co.id, to_company_id: b.co.id, via_company_id: a.co.id, subject_type: "company", subject_id: a.co.id, body: "Please introduce us to Halide" }).execute();
    const r = (await requestsFor(b.co.id))[0]!;
    expect(await respondToRequest({ requestId: r.id, decision: "accept" }, { actor: a.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await respondToRequest({ requestId: r.id, decision: "accept" }, { actor: b.actor })).ok).toBe(true);
    expect((await requestsFor(b.co.id))[0]!.state).toBe("accepted");
    expect(await respondToRequest({ requestId: r.id, decision: "decline" }, { actor: b.actor })).toMatchObject({ ok: false, code: "already-decided" });
  });

  it("accepting a wire offer invites the offerer, who takes the job through the ordinary gate; a room with no message sorts by when it opened", async () => {
    // @spec §The feed · 4, U1; §A job · 4; §Messages · 2
    await fields();
    const poster = await company(); const offerer = await company();
    const j = shows(await post({ title: "Index the vault", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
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
    const j = shows(await post({ title: "Index it", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    expect((await accept({ jobId: j.jobId }, { actor: holder.actor })).ok).toBe(true);
    expect((await thread(c.conversationId, holder.co.id))!.messages.length).toBe(0); // "worked with" means confirmed, not accepted
    await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
    expect((await thread(c.conversationId, holder.co.id))!.messages.map((m) => m.state)).toEqual(["released"]);
    expect(await unreadMessages(holder.co.id)).toBe(1); // delivered on release, not when it was written (third audit, SHOULD 4)
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", holder.p.id).execute()).map((n) => n.kind)).toContain("message.released");
    let refused = null;
    for (let i = 0; i < 12; i++) { const r = await send({ conversationId: c.conversationId, body: `Message ${i}` }, { actor: poster.actor }); if (!r.ok) { refused = r; break; } }
    expect(refused).toMatchObject({ ok: false, code: "rate-limited" });
  });
});
