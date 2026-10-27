import { describe, it, expect, vi } from "vitest";
import { isValidElement, type ReactNode } from "react";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor, deviceFromRequest: async () => ({ country: null }) }));
vi.mock("@/core/views", () => ({ noteRecordView: async () => {}, admitRecordView: async () => true, browseNote: async () => null, VIEW_LIMIT: 120 }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, permanentRedirect: () => { throw new Error("redirect"); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import Record from "@/app/(public)/record/[handle]/page";
import { Hero } from "../ui/record/Hero";
import { setAvailability } from "@/modules/network/acts/network";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

type El = { type: unknown; props: { children?: ReactNode; available?: { note: string | null; until: Date | null } | null } };
const walk = (n: ReactNode, out: El[] = []): El[] => {
  if (Array.isArray(n)) n.forEach((c) => walk(c, out));
  else if (isValidElement(n)) { out.push(n as El); walk((n.props as El["props"]).children, out); }
  return out;
};
async function header(handle: string, actor: Actor | null) {
  as.actor = actor;
  return walk(await Record({ params: Promise.resolve({ handle }), searchParams: Promise.resolve({}) })).find((e) => e.type === Hero)!.props.available ?? null;
}

describe("availability on the record's header (SPEC l.393 \"visible to others\")", () => {
  it("shows the stored flag to a stranger while the company is listed, and goes with the directory listing or a past date", async () => {
    // @spec §The network · 7, U5
    const p = await makePerson(); const co = await makeCompany(p.id, { name: "Free next month" });
    const owner = await actorFor(p.id, co.id, "owner");
    expect(await header(co.handle, null)).toBeNull();
    expect((await setAvailability({ available: true, note: "Two engineers free in November" }, { actor: owner })).ok).toBe(true);
    expect(await header(co.handle, null)).toMatchObject({ note: "Two engineers free in November", until: null });
    await db().updateTable("companies").set({ in_directory: false }).where("id", "=", co.id).execute();
    expect(await header(co.handle, null)).toBeNull(); // the directory's own listing choice
    await db().updateTable("companies").set({ in_directory: true }).where("id", "=", co.id).execute();
    await db().updateTable("availability").set({ until: new Date(Date.now() - 3 * 86400_000) }).where("company_id", "=", co.id).execute();
    expect(await header(co.handle, null)).toBeNull();
  });
});
