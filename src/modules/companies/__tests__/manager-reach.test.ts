import { describe, it, expect, vi } from "vitest";
import { isValidElement, type ReactNode } from "react";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, redirect: (to: string) => { throw new Error(`redirect ${to}`); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import Settings from "@/app/(member)/settings/page";
import { db } from "@/core/db/client";
import { encrypt } from "@/core/secret";
import { allowed } from "@/core/authz";
import { updateCompany, setFields, changeHandle } from "../acts/company";
import { setVisibility, setSections } from "@/modules/records/acts/looks";
import { uploadDocument, declareLicence } from "@/modules/records/acts/documents";
import { makeCredential } from "@/modules/records/acts/credentials";
import { offer, confirm, withdraw } from "@/modules/vouches/acts/vouch";
import { appeal } from "@/modules/moderation/acts/appeals";
import { addSocialLink } from "@/modules/accounts/acts/settings";
import { startCheck } from "@/modules/verification/acts/start";
import { post as postJob } from "@/modules/jobs/acts/post";

import { open } from "@/modules/messages/acts/conversations";
import { post as wirePost } from "@/modules/feed/acts/feed";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

const PDF = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(64, 2)]);
const REFUSED = { ok: false, code: "not-allowed", says: "Only an owner can change the company's record, its documents, vouches and appeals; a manager posts, accepts and messages." };
const walk = (n: ReactNode, out: { type: unknown; props: Record<string, unknown> }[] = []) => {
  if (Array.isArray(n)) n.forEach((c) => walk(c, out));
  else if (isValidElement(n)) { out.push(n as never); walk((n.props as { children?: ReactNode }).children, out); }
  return out;
};
async function checked(personId: string) {
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: personId, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
}
async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name }); await checked(p.id);
  const m = await makePerson(); await checked(m.id);
  await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: m.id, company_id: co.id, role: "manager" }).execute();
  return { co, owner: await actorFor(p.id, co.id, "owner"), manager: await actorFor(m.id, co.id, "manager") };
}

describe("a manager posts, accepts and messages; the record and its standing are the owner's (Spec l.35; Q25)", () => {
  it("the record's acts refuse a manager with the reason and still work for the owner", async () => {
    // @spec §People inside a company · 3
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const a = await company("Reach A"); const b = await company("Reach B");
    const m = { actor: a.manager };
    expect(await updateCompany({ name: "Renamed by a manager" }, m)).toMatchObject(REFUSED);
    expect(await updateCompany({ inDirectory: false }, m)).toMatchObject(REFUSED); // the directory listing too
    expect(await setFields({ worked: ["PR"], wanted: [] }, m)).toMatchObject(REFUSED);
    expect(await changeHandle({ handle: `mgr-${crypto.randomUUID().slice(0, 8)}` }, m)).toMatchObject(REFUSED);
    expect(await setVisibility({ field: "licences", audience: "nobody" }, m)).toMatchObject(REFUSED);
    expect(await setSections({ sections: [{ section: "about", shown: true }] }, m)).toMatchObject(REFUSED);
    expect(await uploadDocument({ kind: "certificate", title: "Cert", file: PDF }, m)).toMatchObject(REFUSED);
    expect(await declareLicence({ kind: "SRA", number: "123456" }, m)).toMatchObject(REFUSED);
    expect(await makeCredential({ fields: ["name"] }, m)).toMatchObject(REFUSED);
    expect(await addSocialLink({ kind: "website", url: "https://example.test", onCompany: true }, m)).toMatchObject(REFUSED);
    expect(await startCheck({ kind: "entity" }, m)).toMatchObject(REFUSED);
    expect(await offer({ toCompanyId: b.co.id, fieldId: "PR", year: 2026 }, m)).toMatchObject(REFUSED);
    const theirs = shows(await offer({ toCompanyId: a.co.id, fieldId: "PR", year: 2026 }, { actor: b.owner }));
    expect(await confirm({ vouchId: theirs.vouchId }, m)).toMatchObject(REFUSED);
    expect(await appeal({ about: "A decision", body: "We think it was wrong, here is why." }, m)).toMatchObject(REFUSED);
    expect((await confirm({ vouchId: theirs.vouchId }, { actor: a.owner })).ok).toBe(true);
    expect(await withdraw({ vouchId: theirs.vouchId }, m)).toMatchObject(REFUSED);
    expect((await updateCompany({ name: "Renamed by the owner" }, { actor: a.owner })).ok).toBe(true);
    expect(allowed(a.manager, "company.record", null)).toEqual({ ok: false, why: REFUSED.says });
  });

  it("a manager still posts, accepts and messages", async () => {
    // @spec §People inside a company · 3
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const a = await company("Does A"); const b = await company("Does B");
    const j = shows(await postJob({ title: "A manager's job", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: a.manager }));
    expect((await acceptNow({ jobId: j.jobId }, { actor: b.manager })).ok).toBe(true);
    expect((await open({ toCompanyId: a.co.id, body: "Starting today." }, { actor: b.manager })).ok).toBe(true);
    expect((await wirePost({ body: "Posted by a manager." }, { actor: a.manager })).ok).toBe(true);
  });

  it("Settings shows a manager the reason instead of the company form, and says the contact rule is the owners' strictest (Q25)", async () => {
    // @spec §People inside a company · 3, §Messages · 6
    const a = await company("Settings reach");
    as.actor = a.manager;
    const els = walk(await Settings({ searchParams: Promise.resolve({}) }));
    expect(els.some((e) => e.props.submit === "Save company")).toBe(false);
    expect(els.some((e) => e.props.children === REFUSED.says)).toBe(true);
    expect(els.find((e) => e.props.title === "Who may write to you")!.props.sub).toContain("Your company takes the strictest rule its owners set.");
    as.actor = a.owner;
    expect(walk(await Settings({ searchParams: Promise.resolve({}) })).some((e) => e.props.submit === "Save company")).toBe(true);
  });

  it("Settings keeps a manager's own links under Your links and shows the company's read-only; the owner adds to both", async () => {
    // @spec §People inside a company · 3
    const a = await company("Settings links");
    expect((await addSocialLink({ kind: "website", url: "https://co.example.test", onCompany: true }, { actor: a.owner })).ok).toBe(true);
    const rooms = async () => { const els = walk(await Settings({ searchParams: Promise.resolve({}) })); const room = (id: string) => walk(els.find((e) => e.props.id === id && e.props.title)!.props.children as ReactNode); return { co: room("company"), mine: room("account") }; };
    const adds = (els: ReturnType<typeof walk>) => els.filter((e) => e.props.submit === "Add link");
    const onCompany = (form: ReturnType<typeof walk>[number]) => walk(form.props.children as ReactNode).some((e) => e.props.name === "onCompany");
    as.actor = a.manager;
    let r = await rooms();
    expect(adds(r.co)).toHaveLength(0);
    expect(r.co.some((e) => e.props.href === "https://co.example.test")).toBe(true);
    expect(r.co.some((e) => e.props.submit === "Remove")).toBe(false);
    expect(r.mine.some((e) => e.props.label === "Your links")).toBe(true);
    expect(adds(r.mine).map(onCompany)).toEqual([false]);
    as.actor = a.owner;
    r = await rooms();
    expect(adds(r.co).map(onCompany)).toEqual([true]);
    expect(adds(r.mine).map(onCompany)).toEqual([false]);
  });

  it("an owner replaces a saved model key in one step; a manager sees neither form (review 2026-11-17)", async () => {
    const a = await company("Settings key");
    await db().insertInto("company_model_keys").values({ company_id: a.co.id, provider: "anthropic", key_enc: encrypt("sk-ant-" + "k".repeat(40)), hint: "kkkk", model: "claude-sonnet-5-5" }).execute();
    const room = async () => walk(walk(await Settings({ searchParams: Promise.resolve({}) })).find((e) => e.props.id === "model-key" && e.props.title)!.props.children as ReactNode).map((e) => e.props.submit).filter(Boolean);
    as.actor = a.owner;
    expect(await room()).toEqual(["Remove", "Replace key"]);
    as.actor = a.manager;
    expect(await room()).toEqual([]);
  });
});
