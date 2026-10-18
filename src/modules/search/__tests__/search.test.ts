import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { search } from "../queries";
import { market } from "@/modules/jobs/queries";
import { companies as directory } from "@/modules/directory/queries";
import { post } from "@/modules/jobs/acts/post";
import { create as createSociety, apply, post as roomPost } from "@/modules/societies/acts/society";
import { open as openConversation } from "@/modules/messages/acts/conversations";
import { post as wirePost } from "@/modules/feed/acts/feed";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("search", () => {
  it("one box, grouped and ranked; it never returns an id the owning module's query would not", async () => {
    // @spec §Search · 1–4, U1–U4
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const tag = `zebra${Date.now().toString(36)}`;
    const a = await company(`${tag} Alpha`); const b = await company(`${tag} Beta`); const outsider = await company("Outsider");
    const tomorrow = new Date(Date.now() + 86400_000);
    const body = (over: Record<string, unknown>) => ({ title: `${tag} job`, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: tomorrow, criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });
    const pub = shows(await post(body({}), { actor: a.actor }));
    const members = shows(await post(body({ visibility: "members" }), { actor: a.actor }));
    const room = shows(await createSociety({ slug: `${tag}-room`, name: `${tag} room`, purpose: "A room for zebra people and their work.", door: { kind: "open" } }, { actor: a.actor }));
    await apply({ societyId: room.societyId }, { actor: b.actor });
    const scoped = shows(await post(body({ visibility: "society", societyId: room.societyId }), { actor: a.actor }));
    const { conversationId } = shows(await openConversation({ toCompanyId: b.co.id, body: `${tag} private words` }, { actor: a.actor })) as { conversationId: string };
    for (const [who, v] of [["guest", null], ["outsider", outsider.actor], ["member b", b.actor], ["owner a", a.actor]] as const) {
      const r = await search(tag, v);
      // a room's job is off the open market and shows there only under the room filter (25 T-4); search answers both
      const allowedJobs = new Set([...(await market({ q: tag }, v)).rows, ...(await market({ q: tag, societyId: room.societyId }, v)).rows].map((j) => j.id));
      for (const h of r.jobs) expect(allowedJobs.has(h.id), `${who} saw job ${h.title}`).toBe(true);
      const allowedCos = new Set((await directory({ q: tag, demo: true }, v?.companyId ?? null)).map((c) => c.id)); // demo companies are listed, marked (25 T-20)
      for (const h of r.companies) expect(allowedCos.has(h.id), `${who} saw company ${h.title}`).toBe(true);
    }
    expect((await search(tag, null)).jobs.map((j) => j.id)).toEqual([pub.jobId]);
    expect((await search(tag, outsider.actor)).jobs.map((j) => j.id).sort()).toEqual([pub.jobId, members.jobId].sort());
    expect((await search(tag, b.actor)).jobs.map((j) => j.id).sort()).toEqual([pub.jobId, members.jobId, scoped.jobId].sort());
    expect((await search(tag, b.actor, { societyId: room.societyId })).jobs.map((j) => j.id)).toEqual([scoped.jobId]);
    expect((await search(tag, null)).societies.map((s) => s.id)).toEqual([room.societyId]);
    expect((await search(tag, null)).companies.length).toBe(2);
    expect((await search(tag, outsider.actor)).messages).toEqual([]);
    const wp = await wirePost({ body: `${tag} quoting the indexer story on the wire` }, { actor: b.actor }); // the Wire is searchable by members, not by a stranger
    if (wp.ok) { expect((await search(`${tag} quoting`, b.actor)).posts.map((p) => p.href)).toEqual([`/wire/${(wp.shows as { postId: string }).postId}`]); expect((await search(`${tag} quoting`, null)).posts).toEqual([]); }
    expect((await search(tag, b.actor)).messages.map((m) => m.href)).toEqual([`/inbox/${conversationId}`]);
    expect((await search("x", null)).total).toBe(0);
    expect((await search(tag, null, { kinds: ["jobs"] })).companies).toEqual([]);
    // a hit on a room's message opens that room, not the directory (walkthrough 22 F, S-8)
    await roomPost({ societyId: room.societyId, body: `${tag} anyone free next week` }, { actor: a.actor });
    expect((await search(`${tag} anyone free`, b.actor)).messages.map((m) => m.href)).toEqual([`/societies/${tag}-room#room`]);
    // an unreadable date narrows nothing rather than failing the page (fault PT-N6WWHA)
    expect((await search(tag, b.actor, { since: new Date("garbage") })).messages.length).toBeGreaterThan(0);
  });

  it("a word that appears only in a field the viewer may not see is no hit; a visible match still stems like Postgres does", async () => {
    // @spec §Search · U2; §How a record looks · 5
    const tag = `quokka${Date.now().toString(36)}`;
    const a = await company("Hidden Trade Co"); const stranger = await company("Stranger");
    await db().updateTable("companies").set({ trade: `${tag} auditing`, headline: null, description: null, in_directory: true }).where("id", "=", a.co.id).execute();
    await db().insertInto("record_visibility").values({ company_id: a.co.id, field: "trade", audience: "members" }).execute();
    expect((await search(tag, null)).companies.map((c) => c.id)).not.toContain(a.co.id); // signed out: the trade is hidden, so the word is not there
    expect((await search(tag, stranger.actor)).companies.map((c) => c.id)).toContain(a.co.id); // a member may see the trade
    expect((await search(`${tag} audit`, stranger.actor)).companies.map((c) => c.id)).toContain(a.co.id); // "audit" matches "auditing": the re-check stems like the first match
  });

  it("a job hit posted by a demo company, or itself a demonstration, carries the demo mark (24 E-16)", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const tag = `okapi${Date.now().toString(36)}`;
    const real = await company(`${tag} Real`); const fake = await company(`${tag} Fake`);
    const body = { title: `${tag} job`, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" };
    const r = shows(await post(body, { actor: real.actor }));
    const f = shows(await post(body, { actor: fake.actor }));
    await db().updateTable("companies").set({ demo: true }).where("id", "=", fake.co.id).execute();
    const hits = (await search(tag, null)).jobs;
    expect(hits.find((h) => h.id === r.jobId)!.demo).toBe(false);
    expect(hits.find((h) => h.id === f.jobId)!.demo).toBe(true);
  });

  it("a job is found by its code; the exact company comes first; a demo company is found, marked (25 T-20, T-21, T-23)", async () => {
    // @spec §Search L500–502
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const tag = `ibex${Date.now().toString(36)}`;
    const exact = await company(`${tag} Audits`); const fake = await company(`Demo ${tag} Labs`);
    await db().updateTable("companies").set({ demo: true }).where("id", "=", fake.co.id).execute();
    const j = shows(await post({ title: `${tag} audit of the vault`, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: exact.actor }));
    const { code } = await db().selectFrom("jobs").select("code").where("id", "=", j.jobId).executeTakeFirstOrThrow();
    for (const typed of [code, code.toLowerCase()]) {
      const r = await search(typed, exact.actor);
      expect(r.jobs.map((h) => h.id)).toContain(j.jobId);
      expect(r.jobs.find((h) => h.id === j.jobId)!.exact).toBe(true);
    }
    const r = await search(tag, exact.actor); // "Kestrel" finds Kestrel Audits first, above a job that mentions it
    expect(r.companies[0]).toMatchObject({ id: exact.co.id, exact: true, demo: false });
    expect(r.jobs.find((h) => h.id === j.jobId)!.exact).toBe(false);
    expect(r.companies.find((c) => c.id === fake.co.id)).toMatchObject({ demo: true, exact: false });
    const { handle } = await db().selectFrom("companies").select("handle").where("id", "=", exact.co.id).executeTakeFirstOrThrow();
    expect((await search(`@${handle}`, exact.actor)).companies[0]).toMatchObject({ id: exact.co.id, exact: true }); // the handle as it is copied
  });

  it("only inside a society narrows every kind, refuses a room the viewer is not in, and the date narrows societies too (25 T-22, T-23)", async () => {
    // @spec §Search L501, L503
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const tag = `tapir${Date.now().toString(36)}`;
    const inside = await company(`${tag} Inside`); const outside = await company(`${tag} Outside`); const other = await company(`${tag} Other`);
    const room = shows(await createSociety({ slug: `${tag}-in`, name: `${tag} inner room`, purpose: "A room to test the society scope of search.", door: { kind: "open" } }, { actor: inside.actor }));
    const elsewhere = shows(await createSociety({ slug: `${tag}-else`, name: `${tag} other room`, purpose: "Another room, which the searcher is not in.", door: { kind: "open" } }, { actor: other.actor }));
    shows(await wirePost({ body: `${tag} on the wire, outside every room` }, { actor: outside.actor }));
    const scoped = await search(tag, inside.actor, { societyId: room.societyId });
    expect(scoped.scope).toBeUndefined();
    expect(scoped.companies.map((c) => c.id)).toEqual([inside.co.id]); // its members only, not every company that matches
    expect(scoped.posts).toEqual([]); // the Wire is not inside a room
    expect(scoped.societies.map((s) => s.id)).toEqual([room.societyId]);
    expect((await search(tag, inside.actor)).posts.length).toBeGreaterThan(0);
    for (const id of [elsewhere.societyId, crypto.randomUUID()]) {
      const r = await search(tag, inside.actor, { societyId: id });
      expect(r).toMatchObject({ scope: "not-member", total: 0 });
    }
    expect((await search(tag, null, { societyId: room.societyId })).scope).toBe("not-member");
    // a date in the future narrows every kind, societies and companies included
    const later = await search(tag, inside.actor, { since: new Date(Date.now() + 86400_000) });
    expect(later.societies).toEqual([]);
    expect(later.companies).toEqual([]);
    expect(later.posts).toEqual([]);
    expect((await search(tag, inside.actor, { since: new Date(Date.now() - 86400_000) })).societies.length).toBe(2);
  });
});
