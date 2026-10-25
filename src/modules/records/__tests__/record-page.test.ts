import { describe, it, expect, vi } from "vitest";
import { isValidElement, type ReactNode } from "react";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor, deviceFromRequest: async () => ({ country: null }) }));
vi.mock("@/core/views", () => ({ noteRecordView: async () => {} }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, permanentRedirect: () => { throw new Error("redirect"); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import Record from "@/app/(public)/record/[handle]/page";
import { About, Attached, Vouches } from "../ui/record/Sections";
import { RecordTabs, type RecordTab } from "../ui/record/RecordTabs";
import { setSections, setVisibility } from "../acts/looks";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

type El = { type: unknown; props: { id?: string; tabs?: RecordTab[]; children?: ReactNode } };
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
    tabs: els.find((e) => e.type === RecordTabs)!.props.tabs!.map((t) => [t.id, t.count]),
  };
}

describe("the record page draws what the company set (QA W3-4)", () => {
  it("sections come in the stored order; a switched-off one is gone for a visitor, tab and count too, and kept for the company", async () => {
    // @spec §How a record looks · 1, U1
    const p = await makePerson(); const co = await makeCompany(p.id, { name: "Ordered record" });
    const owner = await actorFor(p.id, co.id, "owner");
    await setVisibility({ field: "licences", audience: "public" }, { actor: owner });
    await db().insertInto("licences").values({ id: crypto.randomUUID(), company_id: co.id, kind: "sra", number: "654321" }).execute();
    await setSections({ sections: [{ section: "deliveries", shown: true }, { section: "vouches", shown: true }, { section: "about", shown: true }, { section: "documents", shown: false }, { section: "people", shown: true }] }, { actor: owner });
    const visitor = await page(co.handle, null);
    expect(visitor.order).toEqual(["deliveries", "about"]);
    expect(visitor.tabs.map(([id]) => id)).not.toContain("documents"); // its licence is on a switched-off section, so no tab leads to it
    await vouch(co.id, (await makeCompany((await makePerson()).id)).id); // one it gave: its vouches part is drawn for that alone
    const self = await page(co.handle, owner);
    expect(self.order).toEqual(["deliveries", "vouches", "about", "documents"]);
    expect(self.tabs).toContainEqual(["documents", 2]);
    expect((await page(co.handle, null)).tabs).toContainEqual(["documents", 1]);
  });

  it("documents on and vouches off: the tab shows and counts only the documents", async () => {
    // @spec §How a record looks · 1, U1
    const p = await makePerson(); const co = await makeCompany(p.id, { name: "Documents only" });
    const owner = await actorFor(p.id, co.id, "owner");
    await setVisibility({ field: "licences", audience: "public" }, { actor: owner });
    await db().insertInto("licences").values({ id: crypto.randomUUID(), company_id: co.id, kind: "sra", number: "123456" }).execute();
    await vouch((await makeCompany((await makePerson()).id)).id, co.id);
    await setSections({ sections: [{ section: "about", shown: true }, { section: "deliveries", shown: true }, { section: "documents", shown: true }, { section: "vouches", shown: false }, { section: "people", shown: true }] }, { actor: owner });
    const visitor = await page(co.handle, null);
    expect(visitor.order).toEqual(["about", "deliveries", "documents"]);
    expect(visitor.tabs).toContainEqual(["documents", 1]);
  });
});
