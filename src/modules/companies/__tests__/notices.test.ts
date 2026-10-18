// Who on a company hears of changes to who is on it (design/26-gaps/notices.md N-6).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { inviteMember, acceptInvite, changeRole, removeMember, transferOwnership } from "../acts/members";
import { inbox } from "@/modules/notifications/queries";
import { actorFor, makeCompany, makePerson, outbox } from "../../../../tests/setup/helpers";

const notices = (personId: string, kind: string) => db().selectFrom("notifications").select(["title", "category", "company_id", "href"]).where("person_id", "=", personId).where("kind", "=", kind).execute();

describe("membership notices (26 N-6)", () => {
  it("owners hear a join; the person hears a role change, a removal and a handover; the old owner hears the handover too", async () => {
    const owner = await makePerson();
    const co = await makeCompany(owner.id, { name: "Harbor Mint Labs" });
    const ownerActor = await actorFor(owner.id, co.id, "owner");
    const colleague = await makePerson();
    const inv = await inviteMember({ email: colleague.email, role: "viewer" }, { actor: ownerActor });
    if (!inv.ok) throw new Error(inv.says);
    const token = ((await outbox(colleague.email)).find((m) => m.template === "member-invite")!.data as { token: string }).token;
    expect((await acceptInvite({ token }, { actor: await actorFor(colleague.id) })).ok).toBe(true);
    expect(await notices(owner.id, "member.joined")).toEqual([expect.objectContaining({ category: "security", company_id: co.id, href: "/settings#people" })]);
    expect(await notices(colleague.id, "member.joined")).toEqual([]); // not told of their own join

    expect((await changeRole({ personId: colleague.id, role: "manager" }, { actor: ownerActor })).ok).toBe(true);
    expect(await notices(colleague.id, "member.role_changed")).toEqual([expect.objectContaining({ title: "Your role on Harbor Mint Labs is manager now", category: "security" })]);

    expect((await transferOwnership({ personId: colleague.id }, { actor: ownerActor })).ok).toBe(true);
    expect(await notices(colleague.id, "ownership.received")).toEqual([expect.objectContaining({ title: "You own Harbor Mint Labs now" })]);
    expect(await notices(owner.id, "ownership.handed")).toHaveLength(1);
    expect((await outbox(owner.email)).some((m) => (m.data as { title?: string }).title === "You handed Harbor Mint Labs to another owner")).toBe(true); // by mail: security

    // removed: a personal notice (no company), so it still shows once their access to the company's notices has ended
    const newOwner = await actorFor(colleague.id, co.id, "owner");
    expect((await removeMember({ personId: owner.id }, { actor: newOwner })).ok).toBe(true);
    expect(await notices(owner.id, "member.removed")).toEqual([expect.objectContaining({ company_id: null, title: "You were removed from Harbor Mint Labs on Pantara" })]);
    expect((await inbox(owner.id)).map((n) => n.kind)).toContain("member.removed");
  });
});
