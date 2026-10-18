import { describe, it, expect } from "vitest";
import { db, tx } from "@/core/db/client";
import { notify } from "@/core/notify";
import { enqueue, runOnce } from "@/core/jobs";
import "../jobs";
import { read, readAll, setPref } from "../acts/read";
import { inbox, prefsOf, countsOf } from "../queries";
import { unreadCount } from "@/core/notify";
import { actorFor, makeCompany, makePerson, outbox } from "../../../../tests/setup/helpers";

describe("notifications", () => {
  it("a notice is a product row and a mail by default; reading opens its href; read-all clears the badge", async () => {
    // @spec §Notifications · 1, 2, U1, U2
    const me = await makePerson();
    const actor = await actorFor(me.id);
    const id = await tx((t) => notify(t, { personId: me.id, category: "jobs", kind: "job.accepted", title: "Kestrel accepted your job", href: "/jobs/J-1" }));
    expect((await inbox(me.id)).map((n) => n.id)).toEqual([id]);
    expect((await outbox(me.email)).map((m) => m.template)).toContain("notification");
    const other = await actorFor((await makePerson()).id);
    expect(await read({ id }, { actor: other })).toMatchObject({ ok: false, code: "not-found" });
    const r = await read({ id }, { actor });
    expect(r).toMatchObject({ ok: true, href: "/jobs/J-1" });
    await tx((t) => notify(t, { personId: me.id, category: "jobs", kind: "x", title: "Two", href: "/" }));
    expect((await readAll({}, { actor })).ok).toBe(true);
    expect((await inbox(me.id)).every((n) => n.read_at !== null)).toBe(true);
  });

  it("the page's chips: a category narrows the list, and each category counts its rows and its unread", async () => {
    // @spec §Notifications · 1, 2
    const me = await makePerson();
    const actor = await actorFor(me.id);
    const job = await tx((t) => notify(t, { personId: me.id, category: "jobs", kind: "job.accepted", title: "Accepted", href: "/jobs/J-1" }));
    await tx((t) => notify(t, { personId: me.id, category: "money", kind: "hold.funded", title: "Funded", href: "/money" }));
    expect((await inbox(me.id, { category: "money" })).map((n) => n.title)).toEqual(["Funded"]);
    await read({ id: job }, { actor });
    const counts = await countsOf(me.id);
    expect(counts.find((c) => c.category === "jobs")).toMatchObject({ n: 1, unread: 0 });
    expect(counts.find((c) => c.category === "money")).toMatchObject({ n: 1, unread: 1 });
  });

  it("preferences govern the list and the mailer: off/off drops the row, email off is never digested, product off is mail-only; digest batches; security cannot be turned off", async () => {
    // @spec §Notifications · 4, 5, U3, U4
    const me = await makePerson();
    const actor = await actorFor(me.id);
    expect(await setPref({ category: "security", product: true, email: "off" }, { actor })).toMatchObject({ ok: false, code: "security-always" });
    expect((await setPref({ category: "vouches", product: false, email: "off" }, { actor })).ok).toBe(true);
    expect((await setPref({ category: "jobs", product: true, email: "digest" }, { actor })).ok).toBe(true);
    expect((await prefsOf(me.id)).find((p) => p.category === "jobs")).toMatchObject({ email: "digest" });

    await tx((t) => notify(t, { personId: me.id, category: "vouches", kind: "v", title: "Dropped", href: "/" }));
    // email off, product on: in the list, never in a mail; product off, email each: mailed, never in the list
    expect((await setPref({ category: "messages", product: true, email: "off" }, { actor })).ok).toBe(true);
    expect((await setPref({ category: "societies", product: false, email: "each" }, { actor })).ok).toBe(true);
    await tx((t) => notify(t, { personId: me.id, category: "messages", kind: "m", title: "Quiet", href: "/q" }));
    await tx((t) => notify(t, { personId: me.id, category: "societies", kind: "s", title: "Mail only", href: "/m" }));
    expect((await inbox(me.id)).map((n) => n.title)).toEqual(["Quiet"]);
    expect((await outbox(me.email)).map((m) => (m.data as { title?: string }).title)).toEqual(["Mail only"]);
    await tx((t) => notify(t, { personId: me.id, category: "jobs", kind: "j", title: "One", href: "/a" }));
    await tx((t) => notify(t, { personId: me.id, category: "jobs", kind: "j", title: "Two", href: "/b" }));
    expect((await inbox(me.id)).map((n) => n.title).sort()).toEqual(["One", "Quiet", "Two"]);
    expect((await outbox(me.email)).length).toBe(1);

    await enqueue("notifications.digest");
    await runOnce(10_000, "test");
    const mails = await outbox(me.email);
    expect(mails.map((m) => m.template)).toEqual(["notification", "digest"]);
    expect((mails[1]!.data as { items: { title: string }[] }).items.map((i) => i.title)).toEqual(["One", "Two"]); // "Quiet" (email off) is never digested
    const rows = await db().selectFrom("notifications").select(["digested_at", "emailed_at"]).where("person_id", "=", me.id).execute();
    expect(rows.every((r) => r.digested_at !== null || r.emailed_at !== null)).toBe(true); // every row was mailed once, by itself or in the digest, or marked off
    await enqueue("notifications.digest");
    await runOnce(10_000, "test");
    expect((await outbox(me.email)).length).toBe(2);
  });

  it("two digest runs at once mail each notice once (24 L-8)", async () => {
    // @spec §Notifications · 5; design/24-gaps/reliability L-8
    const me = await makePerson();
    const actor = await actorFor(me.id);
    expect((await setPref({ category: "jobs", product: true, email: "digest" }, { actor })).ok).toBe(true);
    await tx((t) => notify(t, { personId: me.id, category: "jobs", kind: "j", title: "Alpha", href: "/a" }));
    await tx((t) => notify(t, { personId: me.id, category: "jobs", kind: "j", title: "Beta", href: "/b" }));
    expect((await outbox(me.email)).length).toBe(0);
    await enqueue("notifications.digest"); await enqueue("notifications.digest");
    await Promise.all([runOnce(10_000, "one"), runOnce(10_000, "two")]);
    const digests = (await outbox(me.email)).filter((m) => m.template === "digest");
    expect(digests).toHaveLength(1);
    expect((digests[0]!.data as { items: { title: string }[] }).items.map((i) => i.title)).toEqual(["Alpha", "Beta"]);
  });

  it("a removed member no longer lists, counts or is digested the company's notices; personal notices stay (24 E-2, E-3)", async () => {
    const me = await makePerson();
    const owner = await makePerson();
    const co = await makeCompany(owner.id);
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: me.id, company_id: co.id, role: "manager" }).execute();
    const actor = await actorFor(me.id);
    expect((await setPref({ category: "money", product: true, email: "digest" }, { actor })).ok).toBe(true);
    await tx((t) => notify(t, { personId: me.id, companyId: co.id, category: "money", kind: "hold.funded", title: "£4,000 held", href: "/money" }));
    await tx((t) => notify(t, { personId: me.id, category: "security", kind: "s", title: "Mine", href: "/settings" }));
    expect((await inbox(me.id)).map((n) => n.title).sort()).toEqual(["Mine", "£4,000 held"]);
    await db().updateTable("memberships").set({ removed_at: new Date() }).where("person_id", "=", me.id).where("company_id", "=", co.id).execute();
    expect((await inbox(me.id)).map((n) => n.title)).toEqual(["Mine"]);
    expect((await countsOf(me.id)).find((c) => c.category === "money")).toBeUndefined();
    expect(await unreadCount(me.id)).toBe(1);
    const before = (await outbox(me.email)).length;
    await enqueue("notifications.digest");
    await runOnce(10_000, "test");
    expect((await outbox(me.email)).filter((m) => m.template === "digest").length).toBe(0);
    expect((await outbox(me.email)).length).toBe(before);
  });
});
