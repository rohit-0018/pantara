// accounts.join — SPEC §Account · 1 (signed in immediately), · 9 (invite link), §Terms · 1, §People (owner seat)
import "../mail";
import { safePath } from "@/core/public-routes";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { uuidv7 } from "@/core/ids";
import { hashPassword, isWeakPassword, NO_PASSWORD } from "@/core/secret";
import { openIdentity } from "@/core/login-flow";
import { PROVIDER_LABEL } from "@/core/ports/login";
import { takeClaimedInvites, tellJoined } from "@/modules/companies/acts/invite-seats";
import { env } from "@/core/env";
import { queueMail } from "@/core/ports/mailer";
import { openSession, type DeviceInfo } from "@/core/session";
import { JoinInput } from "../schema";
import { claimableInvite } from "@/modules/companies/invites";
import { issueCode } from "@/core/codes";
import { z } from "zod";
import { sql } from "kysely";
import { handleReserved, handleVerdict, personNameProblem } from "@/modules/companies/names";
import { inviteLinkProblem } from "../invite-link";


type JoinShows = { pending: true } | { personId: string; companyId: string | null; handle: string | null; sessionToken: string }; // no company of their own when joining from a colleague's invitation

const Input = JoinInput.extend({ device: z.object({ ua: z.string().max(1000), ip: z.string().nullable(), country: z.string().nullable() }).optional() });

export const join = defineAct({
  name: "accounts.join",
  input: Input,
  requires: "none",
  rate: { gate: "join.ip", subject: (i) => i.device?.ip ?? null }, // without a trusted address there is nothing to key on; the email itself must be unique
  async run({ input: raw, tx, emit }) {
    // through a provider the address is the one it vouched for, whatever the form says, and there is no password to set
    const via = raw.via ? openIdentity(raw.via) : null;
    if (raw.via && (!via || !via.email)) throw new Refused("That sign-up took too long. Start again with the provider's button on Join.", "bad-ticket");
    const input = via ? { ...raw, email: via.email! } : raw;
    if (!via && !input.password) throw new Refused("Set a password of at least 12 characters.", "input");
    if (input.password && isWeakPassword(input.password)) throw new Refused("That password is on the common list. Pick a longer, rarer one.", "weak-password");
    if (input.handle && handleReserved(input.handle)) throw new Refused("That handle is reserved: it would read as Pantara's own. Try another.", "handle-taken"); // 25 I-11

    if (via) {
      const linked = await tx.selectFrom("login_links").select("id").where("provider", "=", via.provider).where("subject", "=", via.subject).executeTakeFirst();
      if (linked) throw new Refused(`That ${PROVIDER_LABEL[via.provider]} account already signs in to Pantara. Sign in with it instead.`, "taken");
    }
    const existing = await tx.selectFrom("persons").select("id").where("email", "=", input.email).executeTakeFirst();
    if (existing) {
      // same screen as success; the owner gets a mail instead of a stranger learning the address exists
      await queueMail(tx, { to: input.email, template: "already-registered", data: {} });
      // no session is opened, so /verify would bounce to sign-in; ?sent shows the same "check your email" card signed out
      return did<JoinShows>("Check your email for a six-digit code.", { href: `/verify?sent=1${input.to ? `&to=${encodeURIComponent(safePath(input.to))}` : ""}`, shows: { pending: true } });
    }
    // a colleague's invitation puts the person on that company; a link that cannot be used says why
    // rather than quietly becoming an ordinary join (design/22 A9)
    const invite = input.memberInviteToken ? await claimableInvite(tx, input.memberInviteToken, input.email) : null;
    const handle = invite ? null : input.handle?.trim().toLowerCase() ?? null;
    if (!invite && !handle) throw new Refused("Pick a username (@tag): it becomes your address.", "input");

    const personName = input.personName?.trim() || null;
    if (!personName) throw new Refused("Say your name: a licence you confirm or work you sign names you.", "name");
    const badPerson = personNameProblem(personName, false); // nobody joins as staff (25 I-1)
    if (badPerson) throw new Refused(badPerson, "name");

    // taken, kept for a redirect, held back, or a look-alike of another address (25 I-11): the live check's own verdict
    if (handle) {
      // serialize handle reservation: two actors cannot claim the same address concurrently (SPEC §Account · 1).
      await sql`select pg_advisory_xact_lock(hashtext(${handle}))`.execute(tx);
      const badHandle = await handleVerdict(tx, handle, null);
      if (badHandle) throw new Refused(badHandle, "handle-taken");
    }

    let inviteLinkId: string | null = null;
    if ((env().INVITE_ONLY && !invite) || input.inviteCode) { // a colleague's invitation is itself the way in on an invite-only host
      const link = input.inviteCode
        ? await tx.selectFrom("invite_links").selectAll().where("code", "=", input.inviteCode).forUpdate().executeTakeFirst()
        : null;
      const why = inviteLinkProblem(link, input.inviteCode); // the same words /join says on load (27 P-10)
      if (why || !link) throw new Refused(why?.says ?? "That invite link does not work.", why?.code ?? "invite");
      inviteLinkId = link.id;
    }

    const terms = input.termsVersionId
      ? await tx.selectFrom("terms_versions").select(["id"]).where("id", "=", input.termsVersionId).where("kind", "=", "terms").executeTakeFirst()
      : await tx.selectFrom("terms_versions").select(["id"]).where("kind", "=", "terms").orderBy("published_at", "desc").limit(1).executeTakeFirst();

    const personId = uuidv7();
    const confirmed = !!via?.emailVerified; // the provider checked the address, so no code is sent for it
    await tx.insertInto("persons").values({
      id: personId,
      email: input.email,
      password_hash: via ? NO_PASSWORD : await hashPassword(input.password!),
      name: personName,
      handle,
      verified_at: confirmed ? new Date() : null,
    }).execute();

    if (via) await tx.insertInto("login_links").values({ id: uuidv7(), person_id: personId, provider: via.provider, subject: via.subject, email: via.email, last_used_at: new Date() }).execute();
    if (terms) await tx.insertInto("terms_acceptances").values({ id: uuidv7(), person_id: personId, terms_version_id: terms.id }).execute();
    const policy = await tx.selectFrom("terms_versions").select("id").where("kind", "=", "data_policy").orderBy("published_at", "desc").limit(1).executeTakeFirst();
    if (policy) await tx.insertInto("terms_acceptances").values({ id: uuidv7(), person_id: personId, terms_version_id: policy.id }).execute(); // the data policy is accepted at the same moment, as its own row
    await tx.insertInto("consents").values({ person_id: personId, key: "analytics", allowed: input.consent.analytics }).execute();
    if (inviteLinkId) {
      await tx.updateTable("invite_links").set((eb) => ({ used: eb("used", "+", 1) })).where("id", "=", inviteLinkId).execute();
      await tx.insertInto("invite_uses").values({ invite_link_id: inviteLinkId, company_id: null, person_id: personId }).execute();
    }
    // the seat is held for this person and taken when their address is confirmed (accounts.verifyEmail), never before
    if (invite) await tx.updateTable("member_invites").set({ claimed_by: personId }).where("id", "=", invite.id).execute();
    if (!confirmed) await issueCode(tx, personId, "verify", input.email, "verify-code");
    const device: DeviceInfo = input.device ?? { ua: "", ip: null, country: null };
    const { token, sessionId } = await openSession(tx, personId, null, device);
    await emit({ name: "person.joined", subjectType: "person", subjectId: personId, data: { companyId: null, handle, inviteLinkId, memberInviteId: invite?.id ?? null, provider: via?.provider ?? null } });
    await emit({ name: "session.opened", subjectType: "session", subjectId: sessionId, data: { personId, device: device.ua.slice(0, 80) } });
    const shows = { personId, companyId: null, handle, sessionToken: token };
    if (confirmed) {
      await emit({ name: "person.verified", subjectType: "person", subjectId: personId, data: { by: via!.provider } });
      // the seat a colleague's invitation held is taken at once, as accounts.verifyEmail takes it when a code confirms the address
      const seats = await takeClaimedInvites(tx, personId, input.email, sessionId);
      for (const j of seats.joined) {
        const ev = await emit({ name: "member.joined", subjectType: "company", subjectId: j.companyId, data: { personId, role: j.role } });
        await tellJoined(tx, j, { personId, name: personName }, ev.id);
      }
      const label = PROVIDER_LABEL[via!.provider];
      const says = invite ? `Joined with ${label}. ${seats.says}`.trim() : `@${handle} is ready. ${label} confirmed your address, so you can act now.`;
      const destination = seats.joined.length
        ? safePath(input.to, "/")
        : (input.to && input.to !== "/" ? safePath(input.to) : "/start?step=who");
      return did<JoinShows>(says, { href: destination, shows });
    }
    const says = invite ? `A six-digit code is on its way to ${input.email}; enter it and you are on ${invite.companyName} as ${invite.role}.` : `@${handle} is ready. A six-digit code is on its way to ${input.email}; enter it to start acting.`;
    return did<JoinShows>(says, {
      href: input.to ? `/verify?to=${encodeURIComponent(safePath(input.to))}` : "/verify", shows,
    });
  },
});
