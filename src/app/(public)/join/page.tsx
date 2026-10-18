import Link from "next/link";
import { redirect } from "next/navigation";
import { safePath } from "@/core/public-routes";
import { viewer } from "@/core/session";
import { termsCurrent } from "@/modules/accounts/queries";
import { env } from "@/core/env";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { joinAction } from "@/app/_actions/auth";
import { JoinWho } from "@/modules/accounts/ui/JoinWho";
import { EntryCard, entryForm } from "@/modules/accounts/ui/EntryCard";
import { readParams } from "@/core/params";
import { inviteByToken, inviteProblem, ROLE_SAYS } from "@/modules/companies/invites";
import { inviteLinkWhy } from "@/modules/accounts/invite-link";

export const metadata = { title: "Join" };

export default async function Join({ searchParams }: { searchParams: Promise<{ invite?: string; member?: string; to?: string }> }) {
  // After the join action the page re-renders signed in; an unconfirmed member belongs on /verify, not home.
  const sp = await readParams(searchParams);
  const already = await viewer();
  const back = sp.to ? `?to=${encodeURIComponent(safePath(sp.to))}` : "";
  if (already) redirect(already.verified ? safePath(sp.to) : `/verify${back}`); // the return path survives the re-render after joining
  const terms = await termsCurrent("terms");
  const consent = (
    <>
      <label className="flex items-start gap-2 text-[13px] text-ink-2"><input type="checkbox" name="analytics" className="mt-1 accent-brand" /> Allow non-essential analytics (off unless you say so).</label>
      <p className="text-[12.5px] text-ink-3">By joining you accept the <Link href="/promises" className="underline">terms{terms ? (terms.version.includes("draft") ? " (a draft while a lawyer reviews it)" : ` (version ${terms.version})`) : ""}</Link>. The version and the moment are recorded.</p>
    </>
  );
  // from a colleague's invitation: say who asked, to which company and as what, and ask for no company of their own (design/22 A9)
  const invite = sp.member ? await inviteByToken(sp.member) : null;
  const inviteWhy = sp.member ? inviteProblem(invite) : null;
  if (invite && !inviteWhy) return (
    <EntryCard wide title={`Join ${invite.companyName}`} lead={`${invite.inviter} invited you to ${invite.companyName} on Pantara as ${invite.role}: ${ROLE_SAYS[invite.role] ?? invite.role}. Set a password; once the code sent to your email is in, you are on ${invite.companyName} and acting as it.`}
      foot={<p>Already on Pantara? <Link href={`/enter?to=${encodeURIComponent(`/invite/${sp.member}`)}`} className="font-semibold text-ink underline">Sign in</Link> and accept it there.</p>}>
      <ActForm action={joinAction} submit={`Join ${invite.companyName}`} className={entryForm}>
        <Field label="Email" hint="The address the invitation was sent to."><Input name="email" type="email" required autoComplete="email" defaultValue={invite.email} /></Field>
        <Field label="Your name" hint="Your colleagues and counterparties see who did what."><Input name="personName" required maxLength={120} autoComplete="name" placeholder="e.g. Ada Okafor" /></Field>
        <Field label="Password" hint="At least 12 characters."><Input name="password" type="password" required minLength={12} autoComplete="new-password" /></Field>
        <input type="hidden" name="memberInviteToken" value={sp.member} />
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        {consent}
      </ActForm>
    </EntryCard>
  );
  // an operator's invite link that is used up, withdrawn or unknown says so now, not after the whole form is sent (27 P-10)
  const linkWhy = sp.invite ? await inviteLinkWhy(sp.invite) : null;
  return (
    <EntryCard wide title="Join Pantara" lead="A few answers, every one of them used. You are signed in the moment you join; the code sent to your email unlocks posting and messaging. Taking work also needs an identity check, which a person reviews."
      foot={<p>Already a member? <Link href={sp.to ? `/enter?to=${encodeURIComponent(sp.to)}` : "/enter"} className="font-semibold text-ink underline">Sign in</Link></p>}>
      {/* a link that cannot be used says so, and the form below is an ordinary join that does not carry it */}
      {inviteWhy && <p role="status" className="rounded-[14px] px-4 py-3 text-[13.5px]" style={{ background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" }}>{inviteWhy} You can still join on your own below.</p>}
      {linkWhy && <p role="status" className="rounded-[14px] px-4 py-3 text-[13.5px]" style={{ background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" }}>{linkWhy} {env().INVITE_ONLY ? "Joining needs a working code." : "You can still join on your own below; leave the code empty."}</p>}
      <ActForm action={joinAction} submit="Join Pantara" className={entryForm}>
        <JoinWho />
        <Field label="Email"><Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></Field>
        <Field label="Password" hint="At least 12 characters."><Input name="password" type="password" required minLength={12} autoComplete="new-password" /></Field>
        {(env().INVITE_ONLY || sp.invite) && <Field label="Invite code"><Input name="inviteCode" defaultValue={linkWhy ? "" : sp.invite ?? ""} required={env().INVITE_ONLY} /></Field>}
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        {consent}
      </ActForm>
    </EntryCard>
  );
}
