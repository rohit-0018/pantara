import { describe, it, expect, vi } from "vitest";
import { isValidElement, type ReactNode } from "react";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor, deviceFromRequest: async () => ({ country: null }) }));
vi.mock("@/core/views", () => ({ noteRecordView: async () => {}, admitRecordView: async () => true, browseNote: async () => null, VIEW_LIMIT: 120 }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, permanentRedirect: () => { throw new Error("redirect"); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import Record from "@/app/(public)/record/[handle]/page";
import { About, Attached, Vouches } from "../ui/record/Sections";
import { setSections, setVisibility } from "../acts/looks";
import { OfferVouch } from "@/modules/vouches/ui/OfferVouch";
import { offer, ignore } from "@/modules/vouches/acts/vouch";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

type El = { type: unknown; props: { id?: string; "data-docs"?: number; "aria-label"?: string; children?: ReactNode } };
const walk = (n: ReactNode, out: El[] = []): El[] => {
  if (Array.isArray(n)) n.forEach((c) => walk(c, out));
  else if (isValidElement(n)) { out.push(n as El); walk((n.props as El["props"]).children, out); }
  return out;
};
async function vouch(from: string, to: string) {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  const by = (await db().selectFrom("memberships").select("person_id").where("company_id", "=", from).executeTakeFirstOrThrow()).person_id;
  await db().insertInto("vouches").values({ id: crypto.randomUUID(), from_company_id: from, to_company_id: to, field_id: "PR", year: 2026, offered_by_person_id: by, state: "confirmed", confirmed_at: new Date() }).execute();
}
const MARK = new Map<unknown, string>([[About, "about"], [Attached, "documents"], [Vouches, "vouches"]]);
async function page(handle: string, actor: Actor | null) {
  as.actor = actor;
  const els = walk(await Record({ params: Promise.resolve({ handle }), searchParams: Promise.resolve({}) }));
  return {
    order: els.map((e) => MARK.get(e.type) ?? (e.props.id === "work" ? "deliveries" : null)).filter(Boolean),
    // three columns since 2026-12-04: the right panel's "Documents and vouches" says how many it holds, counting only what is drawn
    docs: els.find((e) => e.props["aria-label"] === "Documents and vouches")?.props["data-docs"] ?? null,
  };
}

describe("the record page draws what the company set (QA W3-4)", () => {
  it("sections come in the stored order within their column; a switched-off one is gone for a visitor, panel and count too, and kept for the company", async () => {
    // @spec §How a record looks · 1, U1
    const p = await makePerson(); const co = await makeCompany(p.id, { name: "Ordered record" });
    const owner = await actorFor(p.id, co.id, "owner");
    await setVisibility({ field: "licences", audience: "public" }, { actor: owner });
    await db().insertInto("licences").values({ id: crypto.randomUUID(), company_id: co.id, kind: "sra", number: "654321" }).execute();
    await setSections({ sections: [{ section: "deliveries", shown: true }, { section: "vouches", shown: true }, { section: "about", shown: true }, { section: "documents", shown: false }, { section: "people", shown: true }] }, { actor: owner });
    const visitor = await page(co.handle, null);
    expect(visitor.order).toEqual(["about", "deliveries"]); // the overview's column, then the middle's Wall tab (2026-12-04)
    expect(visitor.docs).toBeNull(); // its licence is on a switched-off section, so no panel holds it
    await vouch(co.id, (await makeCompany((await makePerson()).id)).id); // one it gave: its vouches part is drawn for that alone
    const self = await page(co.handle, owner);
    expect(self.order).toEqual(["about", "deliveries", "vouches", "documents"]); // the left column (about), the middle's Wall tab, then the right (vouches, documents) in the stored order
    expect(self.docs).toBe(2);
    expect((await page(co.handle, null)).docs).toBe(1);
  });

  it("documents on and vouches off: the panel shows and counts only the documents", async () => {
    // @spec §How a record looks · 1, U1
    const p = await makePerson(); const co = await makeCompany(p.id, { name: "Documents only" });
    const owner = await actorFor(p.id, co.id, "owner");
    await setVisibility({ field: "licences", audience: "public" }, { actor: owner });
    await db().insertInto("licences").values({ id: crypto.randomUUID(), company_id: co.id, kind: "sra", number: "123456" }).execute();
    await vouch((await makeCompany((await makePerson()).id)).id, co.id);
    await setSections({ sections: [{ section: "about", shown: true }, { section: "deliveries", shown: true }, { section: "documents", shown: true }, { section: "vouches", shown: false }, { section: "people", shown: true }] }, { actor: owner });
    const visitor = await page(co.handle, null);
    expect(visitor.order).toEqual(["about", "deliveries", "documents"]);
    expect(visitor.docs).toBe(1);
  });

  it("the right panel follows the stored section order too (Q28)", async () => {
    // @spec §How a record looks · 1, U1
    const p = await makePerson(); const co = await makeCompany(p.id, { name: "Tabs in order" });
    const owner = await actorFor(p.id, co.id, "owner");
    await setSections({ sections: [{ section: "people", shown: true }, { section: "documents", shown: true }, { section: "about", shown: true }, { section: "deliveries", shown: true }, { section: "vouches", shown: true }] }, { actor: owner });
    expect((await page(co.handle, owner)).order.filter((k) => k === "documents" || k === "vouches")).toEqual(["documents", "vouches"]);
  });
});

describe("an offer waiting on you, seen from its maker's record (NEW-F7-1)", () => {
  it("pending or ignored, the record offers one back with the words for each; offering back confirms theirs", async () => {
    // @spec §Vouches · 4, 7
    const member = async () => { const p = await makePerson(); const co = await makeCompany(p.id); await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute(); return { co, actor: await actorFor(p.id, co.id, "owner") }; };
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const a = await member(); const b = await member();
    const v = shows(await offer({ toCompanyId: b.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor }));
    const drawn = async () => { as.actor = b.actor; const els = walk((walk(await Record({ params: Promise.resolve({ handle: a.co.handle }), searchParams: Promise.resolve({}) })).find((e) => "acts" in e.props)!.props as { acts: ReactNode }).acts); return { form: els.some((e) => e.type === OfferVouch), words: els.map((e) => e.props.children).filter((c): c is string => typeof c === "string" && c.startsWith("They offered you")) }; };
    expect(await drawn()).toEqual({ form: true, words: ["They offered you a vouch; offer one back and it confirms theirs. It also waits in your requests."] });
    expect((await ignore({ vouchId: v.vouchId }, { actor: b.actor })).ok).toBe(true);
    expect(await drawn()).toEqual({ form: true, words: ["They offered you a vouch; offer one back and it confirms theirs."] });
    expect((await offer({ toCompanyId: a.co.id, fieldId: "PR", year: 2026 }, { actor: b.actor })).ok).toBe(true);
    expect((await db().selectFrom("vouches").select("state").where("id", "=", v.vouchId).executeTakeFirstOrThrow()).state).toBe("confirmed");
    expect((await drawn()).form).toBe(false);
  });
});
