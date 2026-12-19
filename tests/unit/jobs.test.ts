// Background work under concurrency and over time (design/24-gaps/reliability L-4, L-5, L-6, L-7, L-11, L-22, L-25).
import { describe, it, expect, afterEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { sql } from "kysely";
import { db, tx } from "@/core/db/client";
import { due, enqueue, fromLondon, registerJob, runOnce, tickSchedules } from "@/core/jobs";
import "@/core/jobs-core";
import { deliverQueued, mailer, permanentMailError, queueMail, mailIsLogged, setMailerForTests, type Mailer } from "@/core/ports/mailer";
import { env, gmailUser, _resetEnvForTests } from "@/core/env";
import { uuidv7 } from "@/core/ids";
import { makePerson } from "../setup/helpers";

const sent: string[] = [];
function mailerThat(fail?: (to: string) => string | null): Mailer {
  return { name: "test", async send(mail) { await new Promise((r) => setTimeout(r, 30)); const why = fail?.(mail.to); if (why) throw new Error(why); sent.push(mail.to); return { providerId: null }; } };
}
afterEach(() => { setMailerForTests(null); sent.length = 0; });
const row = (to: string) => db().selectFrom("mail_outbox").selectAll().where("to_email", "=", to).executeTakeFirstOrThrow();

describe("the queue's clock", () => {
  it("a job queued for now is due by the database's clock, so a host clock ahead of it never hides it (review 2026-11-17)", async () => {
    let ran = 0;
    registerJob("test.clock", async () => { ran++; });
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 60_000 });
    try { await enqueue("test.clock"); } finally { vi.useRealTimers(); }
    await runOnce(10_000, "test");
    expect(ran).toBe(1);
    // the next step of a job is due by the same clock
    const steps: unknown[] = [];
    registerJob("test.clock.steps", async (_p, { cursor }) => {
      steps.push(cursor ?? null);
      if (cursor) return { done: true };
      vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 60_000 });
      return { done: false, cursor: 1 };
    });
    try { await enqueue("test.clock.steps"); await runOnce(120_000, "test"); } finally { vi.useRealTimers(); }
    expect(steps).toEqual([null, 1]);
  });
});

describe("schedules (L-7, L-11, L-25)", () => {
  it("cron hours are London wall-clock time, summer and winter, and a time the spring change skips still runs once that day", () => {
    expect(due("30 2 * * *", new Date("2026-07-14T12:00Z"), new Date("2026-07-15T01:29Z"))).toBe(false);
    expect(due("30 2 * * *", new Date("2026-07-14T12:00Z"), new Date("2026-07-15T01:30Z"))).toBe(true); // 02:30 BST
    expect(due("30 2 * * *", new Date("2026-01-14T12:00Z"), new Date("2026-01-15T01:30Z"))).toBe(false);
    expect(due("30 2 * * *", new Date("2026-01-14T12:00Z"), new Date("2026-01-15T02:30Z"))).toBe(true); // 02:30 GMT
    expect(due("0 4 * * 1", new Date("2026-10-12T05:00Z"), new Date("2026-10-19T02:59Z"))).toBe(false);
    expect(due("0 4 * * 1", new Date("2026-10-12T05:00Z"), new Date("2026-10-19T03:00Z"))).toBe(true); // Monday 04:00 BST
    expect(due("0 4 * * 1", new Date("2026-10-19T03:00Z"), new Date("2026-10-20T03:00Z"))).toBe(false); // once a week
    expect(fromLondon(2026, 3, 29, 1, 40).toISOString()).toBe("2026-03-29T01:40:00.000Z"); // 01:40 does not exist that day: 02:40 BST
    expect(due("40 1 * * *", new Date("2026-03-28T12:00Z"), new Date("2026-03-29T01:41Z"))).toBe(true);
    expect(due("40 1 * * *", new Date("2026-03-29T01:41Z"), new Date("2026-03-29T05:00Z"))).toBe(false);
    expect(due("*/5 * * * *", new Date("2026-10-18T10:00Z"), new Date("2026-10-18T10:05Z"))).toBe(true);
  });

  it("every seeded schedule runs as written: every minute, four times a day, once a month (QA 18 Dec E-OUT1)", () => {
    const fires = (cron: string, from: string, days: number, stepMin = 5) => {
      let last = new Date(from), n = 0;
      const end = last.getTime() + days * 86_400_000;
      for (let t = last.getTime() + stepMin * 60_000; t <= end; t += stepMin * 60_000) {
        const now = new Date(t);
        if (due(cron, last, now)) { n++; last = now; }
      }
      return n;
    };
    const seeded = [...readFileSync("scripts/seed-system.ts", "utf8").matchAll(/cron: "([^"]+)"/g)].map((m) => m[1]!);
    expect(seeded.length).toBeGreaterThan(30);
    for (const cron of seeded) expect(fires(cron, "2026-12-18T00:00Z", 32), cron).toBeGreaterThan(0);
    expect(fires("25 */6 * * *", "2026-12-18T00:00Z", 1)).toBe(4);
    expect(fires("25 */6 * * *", "2026-07-14T23:00Z", 1)).toBe(4); // London hours in summer too
    expect(due("25 */6 * * *", new Date("2026-12-18T06:20Z"), new Date("2026-12-18T06:25Z"))).toBe(true);
    expect(fires("0 8 1 * *", "2026-12-18T00:00Z", 32, 60)).toBe(1);
    expect(due("0 8 1 * *", new Date("2026-12-31T12:00Z"), new Date("2027-01-01T08:00Z"))).toBe(true);
    expect(due("0 8 31 * *", new Date("2027-01-31T08:00Z"), new Date("2027-02-28T08:00Z"))).toBe(true); // a short month runs on its last day
    expect(fires("0 8 31 * *", "2027-02-01T00:00Z", 28, 60)).toBe(1);
    expect(fires("* * * * *", "2026-12-18T00:00Z", 1 / 24, 1)).toBe(60);
  });

  it("a schedule that never ran waits for its next occurrence, and two ticks at once enqueue a due schedule once", async () => {
    await db().insertInto("schedules").values({ name: "test.weekly", cron: "0 4 * * 1", kind: "test.l7", payload: "{}" }).execute();
    const now = new Date("2026-10-21T12:00Z"); // a Wednesday: Monday's slot is past, which used to fire at once on a new database
    expect(await tickSchedules(now)).toBe(0);
    const seeded = await db().selectFrom("schedules").select("last_run_at").where("name", "=", "test.weekly").executeTakeFirstOrThrow();
    expect(seeded.last_run_at && new Date(seeded.last_run_at).toISOString()).toBe(now.toISOString());
    const queued = () => db().selectFrom("jobs_queue").select("id").where("kind", "=", "test.l7").execute();
    expect(await queued()).toHaveLength(0);
    const nextMonday = new Date("2026-10-26T05:00Z"); // 05:00 GMT, after the clocks went back
    const [a, b, c] = await Promise.all([tickSchedules(nextMonday), tickSchedules(nextMonday), tickSchedules(nextMonday)]);
    expect(a + b + c).toBe(1);
    expect(await queued()).toHaveLength(1);
    expect(await tickSchedules(new Date("2026-10-26T06:00Z"))).toBe(0);
  });
});

describe("a step past its budget (L-4)", () => {
  it("is not run a second time while the first is still going; its row stays locked until it ends, then it is done", async () => {
    let calls = 0; let release!: () => void;
    const gate = new Promise<void>((r) => { release = r; });
    registerJob("test.slow", async () => { calls++; await gate; });
    const id = await enqueue("test.slow");
    await runOnce(1000, "first");
    const mid = await db().selectFrom("jobs_queue").select(["locked_at", "locked_by", "done_at", "attempts"]).where("id", "=", id).executeTakeFirstOrThrow();
    expect(mid).toMatchObject({ locked_by: "first", done_at: null, attempts: 0 });
    expect(mid.locked_at).not.toBeNull();
    await runOnce(1000, "second");
    expect(calls).toBe(1);
    release();
    for (let i = 0; i < 50; i++) {
      const r = await db().selectFrom("jobs_queue").select(["done_at", "locked_at"]).where("id", "=", id).executeTakeFirstOrThrow();
      if (r.done_at) { expect(r.locked_at).toBeNull(); break; }
      await new Promise((r) => setTimeout(r, 50));
    }
    expect((await db().selectFrom("jobs_queue").select("done_at").where("id", "=", id).executeTakeFirstOrThrow()).done_at).not.toBeNull();
    expect(calls).toBe(1);
  });
});

describe("the mail outbox (L-5, L-6)", () => {
  it("senders running at the same time claim rows first, so each mail goes out once", async () => {
    setMailerForTests(mailerThat());
    const to = ["claim-a@example.test", "claim-b@example.test", "claim-c@example.test"];
    await tx(async (t) => { for (const x of to) await queueMail(t, { to: x, template: "notification", data: { title: "T", body: "B", href: "/" } }); });
    await Promise.all([deliverQueued(), deliverQueued(), deliverQueued()]);
    expect(sent.filter((x) => to.includes(x)).sort()).toEqual(to);
    for (const x of to) expect(await row(x)).toMatchObject({ state: "sent", attempts: 1, locked_at: null });
  });

  it("a provider outage backs off instead of spending all five attempts at once; a refused address fails at once", async () => {
    let failWith: string | null = "resend 503: unavailable";
    setMailerForTests(mailerThat((to) => (to === "outage@example.test" ? failWith : null)));
    await tx((t) => queueMail(t, { to: "outage@example.test", template: "notification", data: { title: "T", body: "B", href: "/" } }));
    await deliverQueued();
    const first = await row("outage@example.test");
    expect(first).toMatchObject({ state: "queued", attempts: 1 });
    expect(new Date(first.next_attempt_at).getTime() - Date.now()).toBeGreaterThan(50_000); // about a minute on
    for (let i = 0; i < 5; i++) await deliverQueued();
    expect((await row("outage@example.test")).attempts).toBe(1); // not retried before its time
    await db().updateTable("mail_outbox").set({ next_attempt_at: sql`now()` }).where("to_email", "=", "outage@example.test").execute();
    await deliverQueued();
    const second = await row("outage@example.test");
    expect(second).toMatchObject({ state: "queued", attempts: 2 });
    expect(new Date(second.next_attempt_at).getTime() - Date.now()).toBeGreaterThan(4 * 60_000); // five minutes on
    failWith = "resend 422: invalid to address";
    await db().updateTable("mail_outbox").set({ next_attempt_at: sql`now()` }).where("to_email", "=", "outage@example.test").execute();
    await deliverQueued();
    expect(await row("outage@example.test")).toMatchObject({ state: "failed", attempts: 3 });
    expect(permanentMailError(new Error("resend 429: slow down"))).toBe(false);
    expect(permanentMailError(new Error("fetch failed"))).toBe(false);
    expect(permanentMailError(new Error("no mail template x"))).toBe(true);
  });

  it("MAIL_ADAPTER picks the provider; MAIL_ONLY sends only its kinds and logs the rest; each adapter refuses to start without its login", () => {
    const at = (vars: Record<string, string>) => { vi.unstubAllEnvs(); for (const [k, v] of Object.entries(vars)) vi.stubEnv(k, v); _resetEnvForTests(); };
    const login = { SMTP_USER: "pantara.test@example.test", SMTP_PASS: "app-password" };
    try {
      at({ MAIL_ADAPTER: "smtp" });
      expect(() => env()).toThrow(/MAIL_ADAPTER=smtp needs SMTP_USER and SMTP_PASS/);
      at({ MAIL_ADAPTER: "resend" });
      expect(() => env()).toThrow(/MAIL_ADAPTER=resend needs RESEND_API_KEY/);
      at({ MAIL_ADAPTER: "gmail", MAIL_FROM: "Pantara" });
      expect(() => env()).toThrow(/MAIL_ADAPTER=gmail needs GMAIL_PSW, and GMAIL_USER or an address in MAIL_FROM/);
      at({ MAIL_ADAPTER: "console", MAIL_ONLY: "member-invite" });
      expect(() => env()).toThrow(/MAIL_ONLY .* needs MAIL_ADAPTER=gmail, smtp or resend/);

      at({ MAIL_ADAPTER: "gmail", GMAIL_PSW: "app-password", MAIL_FROM: "Pantara <pantara.team@gmail.com>", MAIL_ONLY: "member-invite,export-ready" }); // staging today
      expect(gmailUser(env())).toBe("pantara.team@gmail.com"); // signs in as the address it sends from
      expect([mailer("member-invite").name, mailer("export-ready").name, mailer("verify-code").name]).toEqual(["gmail", "gmail", "console"]);
      expect([mailIsLogged("member-invite"), mailIsLogged("verify-code")]).toEqual([false, true]);
      at({ MAIL_ADAPTER: "gmail", GMAIL_PSW: "app-password", GMAIL_USER: "sender@gmail.com" });
      expect(gmailUser(env())).toBe("sender@gmail.com");

      at({ MAIL_ADAPTER: "smtp", ...login }); // every kind goes
      expect([mailer("member-invite").name, mailer("verify-code").name, mailer().name]).toEqual(["smtp", "smtp", "smtp"]);
      expect([mailIsLogged("member-invite"), mailIsLogged("verify-code")]).toEqual([false, false]);
      at({ MAIL_ADAPTER: "smtp", MAIL_ONLY: "member-invite, export-ready", ...login }); // staging trying out mail
      expect([mailer("member-invite").name, mailer("export-ready").name, mailer("verify-code").name]).toEqual(["smtp", "smtp", "console"]);
      expect([mailIsLogged("member-invite"), mailIsLogged("verify-code")]).toEqual([false, true]);
      at({ MAIL_ADAPTER: "resend", RESEND_API_KEY: "re_test", MAIL_ONLY: "member-invite" }); // the move to Resend is the adapter alone
      expect([mailer("member-invite").name, mailer("verify-code").name]).toEqual(["resend", "console"]);
      at({ MAIL_ADAPTER: "console" });
      expect([mailer("member-invite").name, mailIsLogged("member-invite")]).toEqual(["console", true]);
      at({ MAIL_ADAPTER: "outbox" }); // kept for tests to read, shown nowhere
      expect([mailer("member-invite").name, mailIsLogged("member-invite")]).toEqual(["outbox", false]);

      expect(permanentMailError(new Error("smtp 550: no such user"))).toBe(true);
      expect(permanentMailError(new Error("smtp 421: try again later"))).toBe(false);
      expect(permanentMailError(new Error("smtp error: connection timeout"))).toBe(false);
      expect(permanentMailError(new Error("smtp auth: Invalid login: 535 Username and Password not accepted"))).toBe(false);
      expect(permanentMailError(new Error("smtp 550: 5.4.5 Daily user sending limit exceeded"))).toBe(false);
    } finally { vi.unstubAllEnvs(); _resetEnvForTests(); }
  });

  it("a code mail older than its code is dropped, not sent late; a claim left by a sender that died goes back in the queue", async () => {
    setMailerForTests(mailerThat());
    await tx((t) => queueMail(t, { to: "late-code@example.test", template: "verify-code", data: { code: "123456" } }));
    await db().updateTable("mail_outbox").set({ created_at: new Date(Date.now() - 11 * 60_000) }).where("to_email", "=", "late-code@example.test").execute();
    await tx((t) => queueMail(t, { to: "orphan@example.test", template: "notification", data: { title: "T", body: "B", href: "/" } }));
    await db().updateTable("mail_outbox").set({ state: "sending", locked_at: new Date(Date.now() - 11 * 60_000) }).where("to_email", "=", "orphan@example.test").execute();
    await deliverQueued();
    expect(await row("late-code@example.test")).toMatchObject({ state: "failed" });
    expect((await row("late-code@example.test")).error).toMatch(/expired/);
    expect(sent).not.toContain("late-code@example.test");
    expect(await row("orphan@example.test")).toMatchObject({ state: "sent" });
  });
});

describe("the nightly sweep (L-22)", () => {
  it("prunes done queue rows after 30 days, read notices after 180, failed mail after 90, and keeps what is recent or still owed", async () => {
    const p = await makePerson();
    const old = (days: number) => new Date(Date.now() - days * 86400_000);
    const done = [uuidv7(), uuidv7(), uuidv7()];
    await db().insertInto("jobs_queue").values([
      { id: done[0]!, kind: "test.old", done_at: old(31) },
      { id: done[1]!, kind: "test.old", done_at: old(2) },
      { id: done[2]!, kind: "test.old", failed_at: old(60) },
    ]).execute();
    const notes = [uuidv7(), uuidv7(), uuidv7()];
    await db().insertInto("notifications").values([
      { id: notes[0]!, person_id: p.id, category: "jobs", kind: "x", title: "old read", href: "/", read_at: old(181), created_at: old(200) },
      { id: notes[1]!, person_id: p.id, category: "jobs", kind: "x", title: "old unread", href: "/", created_at: old(200) },
      { id: notes[2]!, person_id: p.id, category: "jobs", kind: "x", title: "recent read", href: "/", read_at: old(3) },
    ]).execute();
    await db().insertInto("mail_outbox").values({ id: uuidv7(), to_email: "sweep-failed@example.test", template: "notification", state: "failed", created_at: old(91) }).execute();
    await enqueue("core.sweep");
    await runOnce(10_000, "test");
    expect((await db().selectFrom("jobs_queue").select("id").where("id", "in", done).execute()).map((r) => r.id).sort()).toEqual([done[1]!, done[2]!].sort());
    expect((await db().selectFrom("notifications").select("id").where("id", "in", notes).execute()).map((r) => r.id).sort()).toEqual([notes[1]!, notes[2]!].sort());
    expect(await db().selectFrom("mail_outbox").select("id").where("to_email", "=", "sweep-failed@example.test").execute()).toHaveLength(0);
  });
});
