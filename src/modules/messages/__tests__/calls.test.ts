import { describe, it, expect, vi } from "vitest";
import { isValidElement, type ReactNode } from "react";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, redirect: () => { throw new Error("redirect"); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import CallPage from "@/app/(member)/call/[id]/page";
import { db } from "@/core/db/client";
import "../events";
import "@/modules/jobs/events";
import { open } from "../acts/conversations";
import { bookCall, answerCall, cancelCall } from "../acts/calls";
import { callFor, thread } from "../queries";
import { waitingOn } from "../inbox-queries";
import { updateSettings } from "@/modules/accounts/acts/settings";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

async function company(name?: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, name ? { name } : {});
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function talking() {
  const a = await company(); const b = await company();
  const { conversationId } = shows(await open({ toCompanyId: b.co.id, body: "Shall we talk it through?" }, { actor: a.actor })) as { conversationId: string };
  return { a, b, conversationId };
}
const at = (days: number) => new Date(Date.now() + days * 86400_000);
const kinds = async (personId: string) => (await db().selectFrom("notifications").select("kind").where("person_id", "=", personId).execute()).map((n) => n.kind);
const text = (n: ReactNode): string => Array.isArray(n) ? n.map(text).join(" ") : typeof n === "string" || typeof n === "number" ? String(n) : isValidElement(n) ? text((n.props as { children?: ReactNode }).children) : "";

describe("Book a call (Week 3 close F3)", () => {
  it("a call asked for in a thread reaches the other side's requests; they accept it, and either side can call it off", async () => {
    // @spec Scope p8 figure 8 "Book a call"; §Messages · 4
    const { a, b, conversationId } = await talking();
    const { callId } = shows(await bookCall({ conversationId, startsAt: at(3), note: "Twenty minutes on the scope", link: "https://meet.example.test/abc" }, { actor: a.actor })) as { callId: string };
    expect(await db().selectFrom("calls").select(["state", "from_company_id", "to_company_id", "proposed_by"]).where("id", "=", callId).executeTakeFirstOrThrow()).toEqual({ state: "proposed", from_company_id: a.co.id, to_company_id: b.co.id, proposed_by: a.p.id });
    expect((await waitingOn(b.co.id)).find((w) => w.kind === "call")).toMatchObject({ id: callId, from: { id: a.co.id }, note: "Twenty minutes on the scope" });
    expect((await waitingOn(a.co.id)).some((w) => w.kind === "call")).toBe(false);
    expect(await kinds(b.p.id)).toContain("call.proposed");
    expect((await thread(conversationId, a.co.id))!.call).toMatchObject({ id: callId, state: "proposed" });
    expect(await bookCall({ conversationId, startsAt: at(4) }, { actor: b.actor })).toMatchObject({ ok: false, code: "already-proposed" });
    expect(await answerCall({ callId, decision: "accept" }, { actor: a.actor })).toMatchObject({ ok: false, code: "not-yours" });
    expect(await cancelCall({ callId }, { actor: b.actor })).toMatchObject({ ok: false, code: "answer-it" });
    expect((await answerCall({ callId, decision: "accept" }, { actor: b.actor })).ok).toBe(true);
    expect(await kinds(a.p.id)).toContain("call.accepted");
    expect(await answerCall({ callId, decision: "decline" }, { actor: b.actor })).toMatchObject({ ok: false, code: "already-decided" });
    expect((await waitingOn(b.co.id)).some((w) => w.kind === "call")).toBe(false);
    expect((await cancelCall({ callId }, { actor: b.actor })).ok).toBe(true);
    expect((await db().selectFrom("calls").select(["state", "cancelled_by"]).where("id", "=", callId).executeTakeFirstOrThrow())).toEqual({ state: "cancelled", cancelled_by: b.p.id });
    expect(await kinds(a.p.id)).toContain("call.cancelled");
  });

  it("declining may suggest another time, which goes back the other way; the call is read only by its two companies", async () => {
    // @spec Scope p8 figure 8; prototype call page
    const { a, b, conversationId } = await talking(); const c = await company();
    const { callId } = shows(await bookCall({ conversationId, startsAt: at(2) }, { actor: a.actor })) as { callId: string };
    expect(await answerCall({ callId, decision: "accept" }, { actor: c.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await cancelCall({ callId }, { actor: c.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await callFor(callId, c.co.id)).toBeNull();
    expect((await answerCall({ callId, decision: "decline", startsAt: at(5) }, { actor: b.actor })).ok).toBe(true);
    const next = (await callFor(callId, a.co.id))!.next!;
    expect(await db().selectFrom("calls").select(["state", "from_company_id", "to_company_id", "replaces"]).where("id", "=", next).executeTakeFirstOrThrow()).toEqual({ state: "proposed", from_company_id: b.co.id, to_company_id: a.co.id, replaces: callId });
    expect((await callFor(callId, b.co.id))!.state).toBe("declined");
    expect((await waitingOn(a.co.id)).find((w) => w.kind === "call")).toMatchObject({ id: next });
    expect(await bookCall({ conversationId, startsAt: new Date(Date.now() - 60_000) }, { actor: a.actor })).toMatchObject({ ok: false, code: "input" });
    expect(await bookCall({ conversationId, startsAt: at(3), link: "javascript:alert(1)" }, { actor: a.actor })).toMatchObject({ ok: false, code: "input" });
  });

  it("there is nobody to book with in a job room, and the other side's contact rule applies as to a message", async () => {
    // @spec §Messages · U1
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company(); const holder = await company();
    const j = shows(await post({ title: "Index it", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: at(1), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    await acceptNow({ jobId: j.jobId }, { actor: holder.actor });
    const room = (await db().selectFrom("conversations").select("id").where("job_id", "=", j.jobId).executeTakeFirstOrThrow()).id;
    expect(await bookCall({ conversationId: room, startsAt: at(2) }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-direct" });
    const { a, b, conversationId } = await talking();
    await updateSettings({ contactRule: "nobody" }, { actor: b.actor });
    expect(await bookCall({ conversationId, startsAt: at(2) }, { actor: a.actor })).toMatchObject({ ok: false, code: "contact-rule" });
  });

  it("the call's page shows the two parties the call and refuses anyone else without naming anything", async () => {
    // @spec prototype call page: "a refusal that names what it is refusing is not a refusal"
    const a = await company("Kestrel Audits"); const b = await company("Harbour Labs"); const c = await company();
    const { conversationId } = shows(await open({ toCompanyId: b.co.id, body: "A call?" }, { actor: a.actor })) as { conversationId: string };
    const { callId } = shows(await bookCall({ conversationId, startsAt: at(3), note: "About the audit scope" }, { actor: a.actor })) as { callId: string };
    as.actor = b.actor;
    const theirs = text(await CallPage({ params: Promise.resolve({ id: callId }) }));
    expect(theirs).toContain("Kestrel Audits");
    expect(theirs).toContain("About the audit scope");
    as.actor = c.actor;
    const stranger = text(await CallPage({ params: Promise.resolve({ id: callId }) }));
    expect(stranger).toContain("This call is not yours to read");
    for (const leak of ["Kestrel Audits", "Harbour Labs", "About the audit scope"]) expect(stranger).not.toContain(leak);
    expect(text(await CallPage({ params: Promise.resolve({ id: "not-a-call" }) }))).toBe(stranger); // no difference between a stranger's call and none
  });

  it("the call's page names who asked once when the person and the company share a name; a bad link reads as one sentence", async () => {
    // @spec Scope p8 figure 8 "Book a call" (W3 QA2)
    const { a, b, conversationId } = await talking();
    const same = (await db().selectFrom("companies").select("name").where("id", "=", a.co.id).executeTakeFirstOrThrow()).name;
    await db().updateTable("persons").set({ name: same }).where("id", "=", a.p.id).execute();
    expect(await bookCall({ conversationId, startsAt: at(3), link: "meet.example.test/abc" }, { actor: a.actor })).toMatchObject({ ok: false, code: "input", says: "The link must be a full address starting https://." });
    const { callId } = shows(await bookCall({ conversationId, startsAt: at(3) }, { actor: a.actor })) as { callId: string };
    as.actor = b.actor;
    const theirs = text(await CallPage({ params: Promise.resolve({ id: callId }) })).replace(/\s+/g, " ");
    expect(theirs).toContain(`asked for by ${same} on`);
    expect(theirs).not.toContain(`${same} of ${same}`);
    as.actor = a.actor;
    expect(text(await CallPage({ params: Promise.resolve({ id: callId }) })).replace(/\s+/g, " ")).toContain("asked for by you on");
  });
});
