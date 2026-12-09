// Contacts, the umbrella CRM (design/42; the client's chat 2026-12-03). Acts, refusals, visibility, the import, the inbox listener and the watch.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";
import { open as openConversation } from "@/modules/messages/acts/conversations";
import { post } from "@/modules/jobs/acts/post";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { addContact, editContact, removeContact, addHandle, markContact, setPrivacy, mergeContacts, linkContact } from "../acts/contacts";
import { logEvent, logReply } from "../acts/timeline";
import { importContacts } from "../acts/import";
import { startWatch, stopWatch, addTopic, askChannel } from "../acts/watch";
import { contactsPage, contactOf, watchesOf, channelsOf, companiesNamed } from "../queries";
import { release } from "@/modules/messages/acts/held";
import { today, engageNext, fitsWith } from "../today";
import { runWatch } from "../jobs";
import "@/registry/jobs";

async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function teammate(companyId: string, role: "owner" | "manager" | "viewer" = "viewer") {
  const p = await makePerson();
  await db().insertInto("memberships").values({ id: uuidv7(), company_id: companyId, person_id: p.id, role }).execute();
  return { p, actor: await actorFor(p.id, companyId, role) };
}
const idOf = (href: string | undefined) => href!.split("/").pop()!;
const added = async (p: Promise<{ ok: boolean; href?: string }>) => { const r = await p; expect(r.ok).toBe(true); return idOf(r.href); };

describe("contacts: add, reconcile, mark, keep private", () => {
  it("adds a contact with handles in one shape, and a second add by the same email joins the first instead of duplicating", async () => {
    // @spec design/42 C1, C2
    const a = await company("Acme Ltd");
    const r = await addContact({ name: "Ada Lovelace", handles: [{ channel: "email", value: "Ada@Example.com " }, { channel: "x", value: "https://x.com/AdaL" }] }, { actor: a.actor });
    expect(r.ok).toBe(true);
    const id = idOf(r.ok ? r.href : undefined);
    const hs = await db().selectFrom("crm_handles").select(["channel", "value"]).where("contact_id", "=", id).orderBy("channel").execute();
    expect(hs).toEqual([{ channel: "email", value: "ada@example.com" }, { channel: "x", value: "adal" }]);
    const again = await addContact({ name: "A. Lovelace", handles: [{ channel: "email", value: "ada@example.com" }] }, { actor: a.actor });
    expect(again.ok && again.href).toBe(`/contacts/${id}`);
    expect((await contactsPage(a.actor)).total).toBe(1);
  });

  it("refuses a handle that cannot be one, and an actor with no company", async () => {
    // @spec design/42 C1
    const a = await company("Refuse Co");
    const bad = await addContact({ name: "X", handles: [{ channel: "email", value: "not-an-email" }] }, { actor: a.actor });
    expect(bad.ok).toBe(false);
    const lone = await makePerson();
    const none = await addContact({ name: "Y" }, { actor: await actorFor(lone.id) });
    expect(none.ok).toBe(false);
  });

  it("a teammate sees team contacts but never a private one, and marks are each person's own", async () => {
    // @spec design/42 C8, C3b
    const a = await company("Team Co"); const mate = await teammate(a.co.id);
    const t = await addContact({ name: "Grace Hopper", marks: ["priority"] }, { actor: a.actor });
    const mine = await addContact({ name: "Best Friend", private: true, marks: ["close"] }, { actor: a.actor });
    const teamId = idOf(t.ok ? t.href : undefined); const privId = idOf(mine.ok ? mine.href : undefined);
    const seenByMate = await contactsPage(mate.actor);
    expect(seenByMate.rows.map((r) => r.id)).toContain(teamId);
    expect(seenByMate.rows.map((r) => r.id)).not.toContain(privId);
    expect(seenByMate.rows.find((r) => r.id === teamId)!.marks).toEqual([]);
    expect(await contactOf(mate.actor, privId)).toBeNull();
    const refused = await logEvent({ contactId: privId, kind: "note", body: "peek" }, { actor: mate.actor });
    expect(refused.ok).toBe(false);
    // an outsider reads none of it
    const b = await company("Outsider");
    expect((await contactsPage(b.actor)).total).toBe(0);
    expect(await contactOf(b.actor, teamId)).toBeNull();
    // a viewer keeps contacts too: they are people, not company money
    expect((await markContact({ contactId: teamId, mark: "favourite", on: true }, { actor: mate.actor })).ok).toBe(true);
  });

  it("only the one who added a contact makes it private, and a clash with a team handle is refused", async () => {
    // @spec design/42 C8
    const a = await company("Priv Co"); const mate = await teammate(a.co.id);
    const c = await addContact({ name: "Linus", handles: [{ channel: "telegram", value: "@linus" }] }, { actor: a.actor });
    const id = idOf(c.ok ? c.href : undefined);
    expect((await setPrivacy({ contactId: id, private: true }, { actor: mate.actor })).ok).toBe(false);
    expect((await setPrivacy({ contactId: id, private: true }, { actor: a.actor })).ok).toBe(true);
    expect((await db().selectFrom("crm_handles").select("scope").where("contact_id", "=", id).executeTakeFirstOrThrow()).scope).toBe(a.p.id);
    await addContact({ name: "Linus T", handles: [{ channel: "telegram", value: "linus" }] }, { actor: a.actor });
    expect((await setPrivacy({ contactId: id, private: false }, { actor: a.actor })).ok).toBe(false);
  });

  it("edits, merges two into one with every handle and note, and removes", async () => {
    // @spec design/42 C2
    const a = await company("Merge Co");
    const k = await added(addContact({ name: "Joan", handles: [{ channel: "email", value: "joan@a.io" }] }, { actor: a.actor }));
    const d2 = await addContact({ name: "Joan C", org: "Clarke Labs", handles: [{ channel: "linkedin", value: "https://www.linkedin.com/in/joanc/" }] }, { actor: a.actor });
    const d = idOf(d2.ok ? d2.href : undefined);
    await logEvent({ contactId: d, kind: "note", body: "Met at the fair" }, { actor: a.actor });
    expect((await editContact({ contactId: k, name: "Joan Clarke", topics: ["Crypto", "crypto", "AI"] }, { actor: a.actor })).ok).toBe(true);
    expect((await mergeContacts({ keepId: k, dropId: d }, { actor: a.actor })).ok).toBe(true);
    const kept = await contactOf(a.actor, k);
    expect(kept!.handles.map((h) => h.channel).sort()).toEqual(["email", "linkedin"]);
    expect(kept!.timeline.map((e) => e.body)).toContain("Met at the fair");
    expect(kept!.org).toBe("Clarke Labs");
    expect(kept!.topics.sort()).toEqual(["ai", "crypto"]);
    expect(await contactOf(a.actor, d)).toBeNull();
    expect((await mergeContacts({ keepId: k, dropId: k }, { actor: a.actor })).ok).toBe(false);
    expect((await removeContact({ contactId: k }, { actor: a.actor })).ok).toBe(true);
    expect((await contactsPage(a.actor)).total).toBe(0);
  });

  it("a handle already on another contact is refused with a way to merge", async () => {
    // @spec design/42 C2
    const a = await company("Dup Co");
    await addContact({ name: "One", handles: [{ channel: "phone", value: "+44 7700 900123" }] }, { actor: a.actor });
    const two = await addContact({ name: "Two" }, { actor: a.actor });
    const r = await addHandle({ contactId: idOf(two.ok ? two.href : undefined), channel: "whatsapp", value: "447700900123" }, { actor: a.actor });
    expect(r.ok).toBe(true); // a WhatsApp number is its own channel
    const r2 = await addHandle({ contactId: idOf(two.ok ? two.href : undefined), channel: "phone", value: "(44) 7700-900123" }, { actor: a.actor });
    expect(r2.ok).toBe(false);
  });
});

describe("self-enriching (C5) and replies (C6)", () => {
  it("a note's emails, phones and profile links join the contact, said as found in a note", async () => {
    // @spec design/42 C5
    const a = await company("Notes Co");
    const c = await addContact({ name: "Tim" }, { actor: a.actor });
    const id = idOf(c.ok ? c.href : undefined);
    const r = await logEvent({ contactId: id, kind: "note", channel: "granola", body: "Call with Tim. Email tim@bl.org, mobile +44 20 7946 0958.\nhttps://www.linkedin.com/in/timbl and telegram @timtg" }, { actor: a.actor });
    expect(r.ok && r.says).toContain("4 new handles");
    const hs = await db().selectFrom("crm_handles").select(["channel", "value", "source"]).where("contact_id", "=", id).orderBy("channel").execute();
    expect(hs.map((h) => `${h.channel}:${h.value}:${h.source}`)).toEqual(["email:tim@bl.org:note", "linkedin:timbl:note", "phone:442079460958:note", "telegram:timtg:note"]);
  });

  it("a reply on another channel is kept as sent, and the contact stops waiting", async () => {
    // @spec design/42 C6
    const a = await company("Reply Co");
    const id = await added(addContact({ name: "Rhea", handles: [{ channel: "whatsapp", value: "+15551234567" }] }, { actor: a.actor }));
    await logEvent({ contactId: id, kind: "message", channel: "whatsapp", direction: "in", body: "Are you free Thursday?" }, { actor: a.actor });
    expect((await contactsPage(a.actor, { awaiting: true })).total).toBe(1);
    expect((await logReply({ contactId: id, channel: "whatsapp", body: "Yes, 3pm works" }, { actor: a.actor })).ok).toBe(true);
    expect((await contactsPage(a.actor, { awaiting: true })).total).toBe(0);
  });

  it("a Pantara message from a linked company joins the contact's timeline by itself, in and out, once", async () => {
    // @spec design/42 C5
    const a = await company("Inbox A"); const b = await company("Inbox B");
    const c = await addContact({ name: "Bea at B", linkedCompanyId: b.co.id }, { actor: a.actor });
    const id = idOf(c.ok ? c.href : undefined);
    const back = await addContact({ name: "Someone at A", linkedCompanyId: a.co.id }, { actor: b.actor });
    shows(await openConversation({ toCompanyId: a.co.id, body: "Hello from B" }, { actor: b.actor }));
    const tl = (await contactOf(a.actor, id))!.timeline;
    expect(tl.map((e) => [e.kind, e.channel, e.direction, e.body])).toEqual([["message", "pantara", "in", "Hello from B"]]);
    const theirs = (await contactOf(b.actor, idOf(back.ok ? back.href : undefined)))!.timeline;
    expect(theirs.map((e) => e.direction)).toEqual(["out"]);
    const t = await today(a.actor);
    expect(t!.awaiting.map((w) => w.id)).toContain(id);
  });
});

describe("import (C2)", () => {
  it("reads LinkedIn's Connections.csv with its notes lines, links by website domain, and a second import joins instead of duplicating", async () => {
    // @spec design/42 C2
    const a = await company("Import Co");
    const target = await company("Widget Works");
    await db().updateTable("companies").set({ website: "https://www.widgetworks.io/" }).where("id", "=", target.co.id).execute();
    const csv = `Notes:\n"When exporting your connection data, you may notice that some of the email addresses are missing."\n\nFirst Name,Last Name,URL,Email Address,Company,Position,Connected On\nKaty,Bouman,https://www.linkedin.com/in/katybouman,katy@widgetworks.io,Widget Works,Founder,01 Dec 2026\nAlan,Kay,https://www.linkedin.com/in/alankay,,Viewpoints,Researcher,02 Dec 2026\n`;
    const r = await importContacts({ text: csv }, { actor: a.actor });
    expect(r.ok && r.says).toContain("2 added");
    const page = await contactsPage(a.actor);
    expect(page.rows.find((x) => x.name === "Katy Bouman")!.linked_name).toBe("Widget Works");
    const vcf = "BEGIN:VCARD\nVERSION:3.0\nFN:Alan Kay\nTEL;TYPE=CELL:+1 555 000 1111\nURL:https://www.linkedin.com/in/alankay\nEND:VCARD\nBEGIN:VCARD\nFN:New Person\nEMAIL:new@person.dev\nEND:VCARD";
    const r2 = await importContacts({ text: vcf }, { actor: a.actor });
    expect(r2.ok && r2.says).toContain("1 added, 1 joined");
    expect((await contactsPage(a.actor)).total).toBe(3);
    const alan = (await contactsPage(a.actor, { q: "alan" })).rows[0]!;
    expect(alan.channels.sort()).toEqual(["linkedin", "phone"]);
    expect((await importContacts({ text: "   \n" }, { actor: a.actor })).ok).toBe(false);
  });
});

describe("watching for mutuals (C4)", () => {
  async function settle(poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>) {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    for (const c of [poster, holder]) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: c.p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    await acceptNow({ jobId: j.jobId }, { actor: holder.actor }); await deliver({ jobId: j.jobId }, { actor: holder.actor });
    await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
  }

  it("finds a company that worked with both sides and a contact at theirs; a second run finds nothing new; stop ends it", async () => {
    // @spec design/42 C4
    const me = await company("Watcher"); const via = await company("Bridge Co"); const lead = await company("Lead Co");
    await settle(me, via); await settle(lead, via);
    const known = await addContact({ name: "Inside Person", linkedCompanyId: lead.co.id }, { actor: me.actor });
    expect(known.ok).toBe(true);
    const w = await startWatch({ companyId: lead.co.id }, { actor: me.actor });
    expect(w.ok).toBe(true);
    const watch = (await watchesOf(me.actor))[0]!;
    expect(+new Date(watch.ends_at) - +new Date(watch.started_at)).toBeGreaterThan(13.9 * 86_400_000);
    expect(await runWatch(watch.id)).toBe(2);
    expect(await runWatch(watch.id)).toBe(0);
    const lines = (await watchesOf(me.actor))[0]!.finds.map((f) => f.line);
    expect(lines.some((l) => l.includes("Bridge Co has worked with you and with Lead Co"))).toBe(true);
    expect(lines.some((l) => l.includes("Inside Person"))).toBe(true);
    const n = await db().selectFrom("notifications").select("title").where("person_id", "=", me.p.id).where("kind", "=", "watch.found").execute();
    expect(n.map((x) => x.title)).toEqual(["2 new ways to Lead Co"]);
    expect((await startWatch({ companyId: lead.co.id }, { actor: me.actor })).ok && (await watchesOf(me.actor)).length).toBe(1); // the same watch twice is one
    expect((await stopWatch({ watchId: watch.id }, { actor: me.actor })).ok).toBe(true);
    expect(await runWatch(watch.id)).toBe(0);
    expect((await startWatch({ companyId: me.co.id }, { actor: me.actor })).ok).toBe(false);
    const other = await company("Not mine");
    expect((await stopWatch({ watchId: watch.id }, { actor: other.actor })).ok).toBe(false);
  });
});

describe("Today, Engage next, Where you fit (C3, C7, C9)", () => {
  it("priority contacts' company posts reach Today; close friends' life updates have their own band; reading follows topics", async () => {
    // @spec design/42 C3a, C3b, C3c
    const a = await company("Daily Co"); const b = await company("Founder Co");
    const p = await addContact({ name: "Fiona Founder", linkedCompanyId: b.co.id, marks: ["priority", "favourite"] }, { actor: a.actor });
    const fid = idOf(p.ok ? p.href : undefined);
    await db().insertInto("posts").values({ id: uuidv7(), company_id: b.co.id, person_id: b.p.id, body: "We just raised a seed round for our robotics line" }).execute();
    const friend = await addContact({ name: "Old Friend", private: true, marks: ["close"] }, { actor: a.actor });
    await logEvent({ contactId: idOf(friend.ok ? friend.href : undefined), kind: "life", body: "Got married in Lisbon" }, { actor: a.actor });
    await logEvent({ contactId: fid, kind: "article", channel: "x", title: "Why humanoids now", body: "A thread on robotics supply chains", url: "https://x.com/fiona/status/1" }, { actor: a.actor });
    await logEvent({ contactId: fid, kind: "article", channel: "substack", title: "Gardening", body: "Tomatoes", url: "https://fiona.substack.com/p/g" }, { actor: a.actor });
    expect((await addTopic({ topic: "Robotics" }, { actor: a.actor })).ok).toBe(true);
    const t = (await today(a.actor))!;
    expect(t.updates.some((u) => u.text.includes("seed round"))).toBe(true);
    expect(t.life.map((l) => l.body)).toEqual(["Got married in Lisbon"]);
    expect(t.reading.map((r) => r.title ?? r.text)).toEqual(expect.arrayContaining(["Why humanoids now"]));
    expect(t.reading.some((r) => r.title === "Gardening")).toBe(false);
    // a teammate's Today has none of it: the marks and the private friend are not theirs
    const mate = await teammate(a.co.id);
    const tm = (await today(mate.actor))!;
    expect(tm.life).toEqual([]); expect(tm.updates).toEqual([]);
  });

  it("Engage next puts the one waiting on you first, with the reason in words", async () => {
    // @spec design/42 C7
    const a = await company("Engage Co");
    const quiet = await addContact({ name: "Quiet One" }, { actor: a.actor });
    const waiting = await addContact({ name: "Waiting One", marks: ["priority"] }, { actor: a.actor });
    await logEvent({ contactId: idOf(waiting.ok ? waiting.href : undefined), kind: "message", channel: "email", direction: "in", body: "Any news?" }, { actor: a.actor });
    void quiet;
    const list = await engageNext(a.actor);
    expect(list[0]!.name).toBe("Waiting One");
    expect(list[0]!.engage.reasons[0]).toBe("They wrote last and are waiting on you.");
    expect(list[0]!.channel).toBe("email");
  });

  it("Where you fit: supply both ways, and an introduction through a company they worked with", async () => {
    // @spec design/42 C9
    await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }, { id: "FE", name: "Front End", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 3 }]).onConflict((oc) => oc.doNothing()).execute();
    const me = await company("Fit Me"); const them = await company("Fit Them");
    await db().insertInto("company_fields").values([{ company_id: me.co.id, field_id: "PR", kind: "worked" }, { company_id: me.co.id, field_id: "FE", kind: "wanted" }, { company_id: them.co.id, field_id: "PR", kind: "wanted" }, { company_id: them.co.id, field_id: "FE", kind: "worked" }]).execute();
    const f = await fitsWith(me.co.id, them.co.id, "Fit Them");
    expect(f.fits.map((x) => x.kind).sort()).toEqual(["they-supply", "you-supply"]);
    expect(f.fits.find((x) => x.kind === "you-supply")!.line).toContain("supply chain");
    expect((await fitsWith(me.co.id, me.co.id, "self")).fits).toEqual([]);
  });

  it("channels count contacts per channel and keep who asked for a connection", async () => {
    // @spec design/42 C1
    const a = await company("Channel Co");
    await addContact({ name: "On X", handles: [{ channel: "x", value: "@onx" }] }, { actor: a.actor });
    expect((await askChannel({ channel: "whatsapp" }, { actor: a.actor })).ok).toBe(true);
    expect((await askChannel({ channel: "whatsapp" }, { actor: a.actor })).ok).toBe(true); // asking twice is one ask
    const ch = await channelsOf(a.actor);
    expect(ch.counts.x).toBe(1); expect(ch.asked.has("whatsapp")).toBe(true); expect(ch.team.whatsapp).toBe(1);
  });

  it("linking to a company that does not exist is refused", async () => {
    // @spec design/42 C1
    const a = await company("Link Co");
    const c = await addContact({ name: "L" }, { actor: a.actor });
    expect((await linkContact({ contactId: idOf(c.ok ? c.href : undefined), companyId: uuidv7() }, { actor: a.actor })).ok).toBe(false);
  });
});

// review of PR #57
describe("review fixes (PR #57)", () => {
  it("a held message reaches the timeline when it is released, once", async () => {
    // @spec design/42 C5
    const a = await company("Held A"); const b = await company("Held B");
    const id = await added(addContact({ name: "Bo at B", linkedCompanyId: b.co.id }, { actor: a.actor }));
    shows(await openConversation({ toCompanyId: a.co.id, body: "First" }, { actor: b.actor }));
    const conv = await db().selectFrom("conversation_members").select("conversation_id").where("company_id", "=", a.co.id).executeTakeFirstOrThrow();
    const mid = uuidv7();
    await db().insertInto("messages").values({ id: mid, conversation_id: conv.conversation_id, company_id: b.co.id, person_id: b.p.id, body: "Held then let in", state: "held", created_at: new Date(Date.now() + 1000) }).execute();
    shows(await release({ messageId: mid }, { actor: a.actor }));
    const tl = (await contactOf(a.actor, id))!.timeline.map((e) => e.body);
    expect(tl).toEqual(expect.arrayContaining(["First", "Held then let in"])); expect(tl).toHaveLength(2);
  });

  it("Today's waiting list is the most recent first and the figure counts all of them, past the eight shown", async () => {
    // @spec design/42 C3
    const a = await company("Busy Co");
    const ids: string[] = [];
    for (let i = 0; i < 10; i++) {
      const id = await added(addContact({ name: `Lead ${i}` }, { actor: a.actor })); ids.push(id);
      await logEvent({ contactId: id, kind: "message", channel: "whatsapp", direction: "in", body: i === 9 ? "A newest" : `Z old ${i}` }, { actor: a.actor });
      await db().updateTable("crm_events").set({ at: new Date(Date.now() - (10 - i) * 3600_000) }).where("contact_id", "=", id).execute();
    }
    const t = (await today(a.actor))!;
    expect(t.awaiting[0]!.id).toBe(ids[9]); expect(t.awaiting).toHaveLength(8);
    expect(t.counts.waiting).toBe(10);
  });

  it("a company that keeps out of the directory is never offered, linked or linked by email", async () => {
    // @spec design/42 C1
    const a = await company("Seeker Co"); const h = await company("Hiddenhaus");
    await db().updateTable("companies").set({ in_directory: false, website: "https://hiddenhaus.example" }).where("id", "=", h.co.id).execute();
    expect(await companiesNamed("hiddenh", null)).toEqual([]);
    const id = await added(addContact({ name: "Hal", handles: [{ channel: "email", value: "hal@hiddenhaus.example" }] }, { actor: a.actor }));
    expect((await db().selectFrom("crm_contacts").select("linked_company_id").where("id", "=", id).executeTakeFirstOrThrow()).linked_company_id).toBeNull();
    expect((await linkContact({ contactId: id, companyId: h.co.id }, { actor: a.actor })).ok).toBe(false);
  });

  it("making a contact private stops a teammate's watch on them and takes it off their list", async () => {
    // @spec design/42 C4
    const a = await company("Private Co"); const mate = await teammate(a.co.id, "manager");
    const id = await added(addContact({ name: "Maya" }, { actor: a.actor }));
    expect((await startWatch({ contactId: id }, { actor: mate.actor })).ok).toBe(true);
    expect(await watchesOf(mate.actor)).toHaveLength(1);
    expect((await setPrivacy({ contactId: id, private: true }, { actor: a.actor })).ok).toBe(true);
    expect(await watchesOf(mate.actor)).toEqual([]);
    const w = await db().selectFrom("crm_watches").select("stopped_at").where("contact_id", "=", id).executeTakeFirstOrThrow();
    expect(w.stopped_at).not.toBeNull();
  });

  it("adding a member from their profile twice keeps one contact", async () => {
    // @spec design/42 C9
    const a = await company("Twice Co"); const m = await makePerson();
    const one = await addContact({ name: "Jane Doe", linkedPersonId: m.id }, { actor: a.actor });
    const two = await addContact({ name: "Jane Doe", linkedPersonId: m.id }, { actor: a.actor });
    expect(one.ok && two.ok && two.href).toBe(one.ok ? one.href : "x");
    expect((await contactsPage(a.actor, {})).total).toBe(1);
  });
});
