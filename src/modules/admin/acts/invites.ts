// admin.makeInviteLink / revokeInviteLink — SPEC §Administration · 6; §Account · 9, U3 (capped, countable rows)
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { uuidv7, token } from "@/core/ids";
import { MakeInviteLinkInput, RevokeInviteLinkInput } from "../schema";

export const makeInviteLink = defineAct({
  name: "admin.makeInviteLink",
  input: MakeInviteLinkInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const id = uuidv7();
    const code = token(9);
    await tx.insertInto("invite_links").values({ id, code, created_by: actor.personId, cap: input.cap, note: input.note || null }).execute();
    await audit(tx, actor, "admin.makeInviteLink", "invite_link", id, input.note || null, { cap: input.cap });
    await emit({ name: "invite_link.made", subjectType: "invite_link", subjectId: id, data: { cap: input.cap } });
    return did(`Link made: /join?invite=${code} (${input.cap} ${input.cap === 1 ? "use" : "uses"}).`, { href: "/ops/invites", shows: { id, code } });
  },
});

export const revokeInviteLink = defineAct({
  name: "admin.revokeInviteLink",
  input: RevokeInviteLinkInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const link = await tx.selectFrom("invite_links").select(["id", "revoked_at", "used"]).where("id", "=", input.linkId).forUpdate().executeTakeFirst();
    if (!link) throw new Refused("No such link.", "not-found");
    if (link.revoked_at) return did("That link was already withdrawn.");
    await tx.updateTable("invite_links").set({ revoked_at: new Date() }).where("id", "=", link.id).execute();
    await audit(tx, actor, "admin.revokeInviteLink", "invite_link", link.id, null, { used: link.used });
    await emit({ name: "invite_link.revoked", subjectType: "invite_link", subjectId: link.id });
    return did(`Withdrawn after ${link.used} use${link.used === 1 ? "" : "s"}.`, { href: "/ops/invites" });
  },
});
