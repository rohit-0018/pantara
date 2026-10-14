import { describe, it, expect } from "vitest";
import { db, tx } from "@/core/db/client";
import { notify } from "@/core/notify";
import { enqueue, runOnce } from "@/core/jobs";
import "../jobs";
import { read, readAll, setPref } from "../acts/read";
import { inbox, prefsOf } from "../queries";
import { actorFor, makePerson, outbox } from "../../../../tests/setup/helpers";

describe("notifications", () => {
  it("a notice is a product row and a mail by default; reading opens its href; read-all clears the badge", async () => {
    // @spec §Notifications · 1, 2, U1, U2
    const me = await makePerson();
    const actor = await actorFor(me.id);
    const id = await tx((t) => notify(t, { personId: me.id, category: "jobs", kind: "job.accepted", title: "Acme accepted your job", href: "/jobs/J-1" }));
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

  it("preferences: product off + email off drops the row; digest batches into one mail; security cannot be turned off", async () => {
    // @spec §Notifications · 4, 5, U3, U4
    const me = await makePerson();
    const actor = await actorFor(me.id);
    expect(await setPref({ category: "security", product: true, email: "off" }, { actor })).toMatchObject({ ok: false, code: "security-always" });
    expect((await setPref({ category: "vouches", product: false, email: "off" }, { actor })).ok).toBe(true);
    expect((await setPref({ category: "jobs", product: true, email: "digest" }, { actor })).ok).toBe(true);
    expect((await prefsOf(me.id)).find((p) => p.category === "jobs")).toMatchObject({ email: "digest" });

    await tx((t) => notify(t, { personId: me.id, category: "vouches", kind: "v", title: "Dropped", href: "/" }));
    await tx((t) => notify(t, { personId: me.id, category: "jobs", kind: "j", title: "One", href: "/a" }));
    await tx((t) => notify(t, { personId: me.id, category: "jobs", kind: "j", title: "Two", href: "/b" }));
    expect((await inbox(me.id)).map((n) => n.title).sort()).toEqual(["One", "Two"]);
    expect((await outbox(me.email)).length).toBe(0);

    await enqueue("notifications.digest");
    await runOnce(10_000, "test");
    const mails = await outbox(me.email);
    expect(mails.map((m) => m.template)).toEqual(["digest"]);
    expect((mails[0]!.data as { items: unknown[] }).items.length).toBe(2);
    const rows = await db().selectFrom("notifications").select("digested_at").where("person_id", "=", me.id).execute();
    expect(rows.every((r) => r.digested_at !== null)).toBe(true);
    await enqueue("notifications.digest");
    await runOnce(10_000, "test");
    expect((await outbox(me.email)).length).toBe(1);
  });
});
