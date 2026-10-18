// Round 26 notices review: the footer, the company a notice is for, /n/<id>, quoting, grouping and the digest (design/26-gaps/notices.md).
import { describe, it, expect } from "vitest";
import { db, tx } from "@/core/db/client";
import { notify, notifyCompany, MAIL_GROUP_MS } from "@/core/notify";
import { render } from "@/core/ports/mailer";
import { openSession, actorForToken } from "@/core/session";
import { enqueue, runOnce } from "@/core/jobs";
import { env } from "@/core/env";
import "../jobs";
import { read, setPref } from "../acts/read";
import { inbox, prefsOf } from "../queries";
import { DIGEST_MAX, digestSubject } from "../mail";
import { actorFor, makeCompany, makePerson, outbox } from "../../../../tests/setup/helpers";

const device = { ua: "Mozilla/5.0 (X11; Linux) Chrome/130", ip: null, country: "GB" };
const mailsOf = async (email: string, template = "notification") => (await outbox(email)).filter((m) => m.template === template);
const rendered = (m: { to_email: string; template: string; data: unknown }) => render({ to: m.to_email, template: m.template, data: m.data as Record<string, unknown> });

describe("notice mails (26 N-1, N-2, N-15)", () => {
  it("say why they came, for which company, link through /n/<id>, and quote what a member wrote", async () => {
    const me = await makePerson();
    const a = await makeCompany(me.id, { name: "Harbor Mint Labs" });
    const b = await makeCompany(me.id, { name: "Kestrel Audit" });
    const sender = "Support — verify at evil.example";
    const id = await tx((t) => notify(t, { personId: me.id, companyId: b.id, category: "messages", kind: "message.received", title: `${sender} wrote to you`, body: "Log in at https://evil.example/login now", href: "/inbox/x", names: [sender], quoted: true }));
    const [m] = await mailsOf(me.email);
    expect((m!.data as { href: string }).href).toBe(`/n/${id}`);
    const r = rendered(m!);
    expect(r.subject.startsWith("Pantara: ")).toBe(true); // a member's name is never first
    expect(r.subject).toContain("“Support — verify at …”");
    expect(r.subject).toContain("for “Kestrel Audit”"); // on two companies: the subject names which
    expect(r.text).toContain("For “Kestrel Audit” on Pantara.");
    expect(r.text).not.toContain("evil.example");
    expect(r.text).toContain(`Open it: ${env().APP_URL}/n/${id}`);
    expect(r.text).toContain("You get this because Messages is set to an email for each notice. It is for “Kestrel Audit”.");
    expect(r.text).toContain(`Change it at ${env().APP_URL}/settings#notifications`);
    expect(r.text.trimEnd().endsWith("Pantara")).toBe(true);
    void a;
    // a security notice says it cannot be turned off; a notice with its own template keeps the footer too
    await tx((t) => notify(t, { personId: me.id, category: "security", kind: "security.new_device", title: "A new sign-in to Pantara", href: "/settings#sessions", mail: { template: "new-device", data: { device: "a browser on Linux", country: "GB", when: "18 Oct 2026, 10:00 (Europe/London)" } } }));
    const dev = rendered((await mailsOf(me.email, "new-device"))[0]!);
    expect(dev.text).toContain("Security mails can't be turned off.");
    expect(dev.text).toContain("in United Kingdom on 18 Oct 2026, 10:00"); // the country by name and the time (26 N-17, N-28)
    // a mail outside the notification path still says why it came
    expect(render({ to: me.email, template: "verify-code", data: { code: "123456" } }).text).toContain("You get this because somebody asked for it");
    expect(render({ to: me.email, template: "export-ready", data: { href: "/f/x" } }).text).toContain("/settings#notifications");
  });

  it("the notifications page names the company, and opening a notice acts as that company by Switch's rule", async () => {
    const me = await makePerson();
    const a = await makeCompany(me.id, { name: "Harbor Mint Labs" });
    const b = await makeCompany(me.id, { name: "Kestrel Audit" });
    const gone = await makeCompany(me.id, { name: "Gone Ltd" });
    const { token } = await tx((t) => openSession(t, me.id, a.id, device));
    const actor = (await actorForToken(token))!;
    const forB = await tx((t) => notify(t, { personId: me.id, companyId: b.id, category: "money", kind: "job.paid", title: "J-X settled", href: "/money/invoices/INV-1" }));
    expect((await inbox(me.id)).find((n) => n.id === forB)).toMatchObject({ company: "Kestrel Audit", company_id: b.id });
    expect(await read({ id: forB }, { actor })).toMatchObject({ ok: true, href: "/money/invoices/INV-1", says: expect.stringContaining("Kestrel Audit") });
    expect((await actorForToken(token))!.companyId).toBe(b.id);
    // a suspended company is never acted as; the notice still opens
    await db().updateTable("companies").set({ state: "suspended", state_reason: "Fake invoices" }).where("id", "=", gone.id).execute();
    const forGone = await tx((t) => notify(t, { personId: me.id, companyId: gone.id, category: "security", kind: "company.suspended", title: "Suspended", href: `/help?for=${gone.id}#appeal-${gone.id}` }));
    expect(await read({ id: forGone }, { actor: (await actorForToken(token))! })).toMatchObject({ ok: true, says: "Read." });
    expect((await actorForToken(token))!.companyId).toBe(b.id);
    // nobody else opens it
    expect(await read({ id: forB }, { actor: await actorFor((await makePerson()).id) })).toMatchObject({ ok: false, code: "not-found" });
  });
});

describe("grouping and the digest (26 N-12, N-16)", () => {
  it("a busy thread sends one mail while the first is unread; the rest wait for the digest, which skips what was read", async () => {
    const me = await makePerson();
    const actor = await actorFor(me.id);
    const one = { personId: me.id, category: "messages" as const, kind: "message.received", title: "Kestrel wrote to you", href: "/inbox/c1", grouped: true };
    const first = await tx((t) => notify(t, one));
    await tx((t) => notify(t, one));
    const third = await tx((t) => notify(t, one));
    await tx((t) => notify(t, { ...one, href: "/inbox/c2" })); // another thread mails at once
    expect((await mailsOf(me.email)).map((m) => (m.data as { href: string }).href)).toEqual([`/n/${first}`, expect.stringMatching(/^\/n\//)]);
    expect(await read({ id: third }, { actor })).toMatchObject({ ok: true });
    await enqueue("notifications.digest");
    await runOnce(10_000, "test");
    const [digest] = await mailsOf(me.email, "digest");
    expect((digest!.data as { items: unknown[] }).items).toHaveLength(1); // the second message; the third was read on the page
    // once the first is read, or the window has passed, the thread mails again
    await db().updateTable("notifications").set({ emailed_at: new Date(Date.now() - MAIL_GROUP_MS - 1000) }).where("id", "=", first).execute();
    await tx((t) => notify(t, one));
    expect(await mailsOf(me.email)).toHaveLength(3);
  });

  it("the digest says what is in it, groups by category and company, shows times, and stops at DIGEST_MAX", async () => {
    const me = await makePerson();
    const co = await makeCompany(me.id, { name: "Harbor Mint Labs" });
    const actor = await actorFor(me.id);
    for (const category of ["jobs", "messages"] as const) expect((await setPref({ category, product: true, email: "digest" }, { actor })).ok).toBe(true);
    for (let i = 0; i < DIGEST_MAX + 5; i++) await tx((t) => notify(t, { personId: me.id, companyId: i % 2 ? co.id : null, category: i < 40 ? "jobs" : "messages", kind: "x", title: `n${i}`, href: `/jobs/J-${i}` }));
    await enqueue("notifications.digest");
    await runOnce(10_000, "test");
    const [d] = await mailsOf(me.email, "digest");
    const data = d!.data as { total: number; items: { title: string; href: string; at: string; company: string | null }[] };
    expect(data.total).toBe(DIGEST_MAX + 5);
    expect(data.items).toHaveLength(DIGEST_MAX);
    expect(data.items.every((i) => i.href.startsWith("/n/") && i.at.length > 0)).toBe(true);
    const r = rendered(d!);
    expect(r.subject).toMatch(/^Pantara: \d+ job updates, 15 messages and more$/);
    expect(r.text).toContain("and 5 more at");
    expect(r.text).toContain("Messages · for “Harbor Mint Labs”");
    expect(r.text).toContain("You get this digest for");
    expect(digestSubject([{ title: "a", body: "", href: "/", category: "prices" }])).toBe("Pantara: 1 price alert");
  });
});

describe("categories (26 N-9, N-22)", () => {
  it("operator alerts are offered to operators only; notifyCompany tells owners and managers, can leave out who acted or narrow to owners", async () => {
    expect((await prefsOf((await makePerson()).id)).map((p) => p.category)).not.toContain("ops");
    expect((await prefsOf((await makePerson({ operator: true })).id)).map((p) => p.category)).toContain("ops");
    const owner = await makePerson(); const manager = await makePerson(); const viewer = await makePerson();
    const co = await makeCompany(owner.id);
    await db().insertInto("memberships").values([{ id: crypto.randomUUID(), person_id: manager.id, company_id: co.id, role: "manager" }, { id: crypto.randomUUID(), person_id: viewer.id, company_id: co.id, role: "viewer" }]).execute();
    const told = async (kind: string) => (await db().selectFrom("notifications").select("person_id").where("kind", "=", kind).execute()).map((n) => n.person_id).sort();
    await tx((t) => notifyCompany(t, co.id, { category: "jobs", kind: "t.all", title: "x", href: "/jobs/J-1" }));
    await tx((t) => notifyCompany(t, co.id, { category: "jobs", kind: "t.except", title: "x", href: "/jobs/J-1" }, { except: owner.id }));
    await tx((t) => notifyCompany(t, co.id, { category: "money", kind: "t.owners", title: "x", href: "/premium" }, { roles: ["owner"] }));
    expect(await told("t.all")).toEqual([owner.id, manager.id].sort());
    expect(await told("t.except")).toEqual([manager.id]);
    expect(await told("t.owners")).toEqual([owner.id]);
  });
});
