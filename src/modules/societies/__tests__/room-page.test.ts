import { describe, it, expect, vi } from "vitest";
import { isValidElement, type ReactNode } from "react";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import Society from "@/app/(member)/societies/[slug]/page";
import { Vote } from "../ui/Running";
import { create, apply } from "../acts/society";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const has = (n: ReactNode, type: unknown): boolean => Array.isArray(n) ? n.some((c) => has(c, type)) : isValidElement(n) && (n.type === type || has((n.props as { children?: ReactNode }).children, type));

describe("a vote room's page (QA W3-6)", () => {
  it("draws the vote for the owner of a one-member vote room, so the room can admit anyone at all", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id, { name: "Page owner" });
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const owner = await actorFor(p.id, co.id, "owner");
    const slug = `page-${crypto.randomUUID().slice(0, 8)}`;
    const room = shows(await create({ slug, name: "Page vote room", purpose: "A new vote room whose only member is its owner.", door: { kind: "vote" } }, { actor: owner }));
    const xp = await makePerson(); const xc = await makeCompany(xp.id, { name: "Page applicant" });
    shows(await apply({ societyId: room.societyId }, { actor: await actorFor(xp.id, xc.id, "owner") }));
    as.actor = owner;
    expect(has(await Society({ params: Promise.resolve({ slug }) }), Vote)).toBe(true);
  });
});
