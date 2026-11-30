import Link from "next/link";
import { redirect } from "next/navigation";
import { safePath } from "@/core/public-routes";
import { viewer } from "@/core/session";
import { termsCurrent } from "@/modules/accounts/queries";
import { env } from "@/core/env";
import { Field, Input } from "@/ui/prim";
import { PasswordField } from "@/ui/PasswordField";
import { ActForm } from "@/ui/ActForm";
import { joinAction } from "@/app/_actions/auth";
import { JoinWho } from "@/modules/accounts/ui/JoinWho";
import { EntryCard, entryForm } from "@/modules/accounts/ui/EntryCard";
import { JoinFloaters, JoinSteps } from "@/modules/accounts/ui/JoinStage";
import { readParams } from "@/core/params";
import { inviteByToken, inviteProblem, ROLE_SAYS } from "@/modules/companies/invites";
import { inviteLinkWhy } from "@/modules/accounts/invite-link";
import { offeredProviders, PROVIDER_LABEL } from "@/core/ports/login";
import { openIdentity, readJoinVia } from "@/core/login-flow";
import { ProviderButtons, ProviderMark } from "@/modules/accounts/ui/ProviderButtons";
import { LoginNote } from "@/modules/accounts/ui/LoginNote";
import { TermsConsent } from "@/modules/accounts/ui/TermsConsent";
import { TermsMd, CustodyToday } from "@/modules/accounts/ui/TermsMd";
import { cardOn } from "@/core/rail-words";

export const metadata = { title: "Join" };

export default async function Join({ searchParams }: { searchParams: Promise<{ invite?: string; member?: string; to?: string; via?: string }> }) {
  // After the join action the page re-renders signed in; an unconfirmed member belongs on /verify, not home.
  const sp = await readParams(searchParams);
  const already = await viewer();
  const back = sp.to ? `?to=${encodeURIComponent(safePath(sp.to))}` : "";
  if (already) redirect(already.verified ? safePath(sp.to) : `/verify${back}`); // the return path survives the re-render after joining
  const [terms, policy] = await Promise.all([termsCurrent("terms"), termsCurrent("data_policy")]);
  // back from a provider with an account Pantara has not seen: the address is the provider's and no password is asked (design/07)
  const via = sp.via ? openIdentity(await readJoinVia()) : null;
  const viaLost = !!sp.via && !via;
  const viaCard = via && (
    <div className="rounded-[14px] bg-sunk px-4 py-3 flex items-center gap-3 text-[13.5px]">
      <ProviderMark id={via.provider} />
      <span>Joining with {PROVIDER_LABEL[via.provider]} as <b>{via.email}</b>{via.emailVerified ? "" : ". A six-digit code goes to it, because the provider has not confirmed it"}. No password needed.</span>
      <input type="hidden" name="via" value="1" /><input type="hidden" name="email" value={via.email ?? ""} />
    </div>
  );
  const providers = via ? [] : offeredProviders();
  const consent = (
    <>
      <label className="flex items-start gap-2 text-[13px] text-ink-2"><input type="checkbox" name="analytics" className="mt-1 accent-brand" /> Share anonymous usage data.</label>
      {/* a box the person ticks, with the text a click away in a window over the form; the version shown is the version recorded (item 25) */}
      <TermsConsent versionId={terms?.id ?? null} versionWords={terms ? (terms.version.includes("draft") ? " (a draft while a lawyer reviews it)" : `, version ${terms.version}`) : ""}>
        {terms ? <section className="grid gap-2"><h3 className="font-display font-[800] text-[17px]">Terms{terms.version ? ` · ${terms.version}` : ""}</h3><TermsMd body={terms.body_md} today={terms.version.includes("draft") ? <CustodyToday card={cardOn()} /> : null} /></section>
          : <p className="text-[13.5px] text-ink-2">The terms are not published yet. <Link href="/promises" className="underline">See what Pantara promises</Link>.</p>}
        {policy && <section className="grid gap-2"><h3 className="font-display font-[800] text-[17px]">Data policy · {policy.version}</h3><TermsMd body={policy.body_md} /></section>}
      </TermsConsent>
      <p className="text-[12px] text-ink-3">The version you accept and the moment are recorded. <Link href="/promises" className="underline">Open them on their own page</Link>.</p>
    </>
  );
  // from a colleague's invitation: say who asked, to which company and as what, and ask for no company of their own (design/22 A9)
  const invite = sp.member ? await inviteByToken(sp.member) : null;
  const inviteWhy = sp.member ? inviteProblem(invite) : null;
  if (invite && !inviteWhy) return (
    <EntryCard wide live stage={<JoinFloaters />} title={`Join ${invite.companyName}`} lead={`${invite.inviter} invited you to ${invite.companyName} on Pantara as ${invite.role}: ${ROLE_SAYS[invite.role] ?? invite.role}. Set a password; once the code sent to your email is in, you are on ${invite.companyName} and acting as it.`}
      foot={<p>Already on Pantara? <Link href={`/enter?to=${encodeURIComponent(`/invite/${sp.member}`)}`} className="font-semibold text-ink underline">Sign in</Link> and accept it there.</p>}>
      <JoinSteps />
      <LoginNote note={viaLost ? { tone: "no", says: "That sign-up took too long. Start again with the button below." } : null} />
      <ProviderButtons providers={providers} query={{ member: sp.member, to: sp.to }} />
      <ActForm action={joinAction} submit={`Join ${invite.companyName}`} className={entryForm}>
        {viaCard || <Field label="Email" hint="The address the invitation was sent to."><Input name="email" type="email" required autoComplete="email" defaultValue={invite.email} /></Field>}
        <Field label="Your name" hint="Your colleagues and counterparties see who did what."><Input name="personName" required maxLength={120} autoComplete="name" defaultValue={via?.name ?? undefined} placeholder="e.g. Ada Okafor" /></Field>
        {!via && <PasswordField label="Password" hint="At least 12 characters." name="password" required minLength={12} autoComplete="new-password" />}
        <input type="hidden" name="memberInviteToken" value={sp.member} />
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        {consent}
      </ActForm>
    </EntryCard>
  );
  // an operator's invite link that is used up, withdrawn or unknown says so now, not after the whole form is sent (27 P-10)
  const linkWhy = sp.invite ? await inviteLinkWhy(sp.invite) : null;
  return (
    // an onboarding, not a plain form (client 2026-11-30): pieces of Pantara float round the card, the steps of the way in over it
    <EntryCard wide live stage={<JoinFloaters />} title="Join Pantara" lead="A few answers, every one of them used. You are signed in the moment you join; the code sent to your email unlocks posting and messaging. Taking work also needs an identity check, which a person reviews."
      foot={<p>Already a member? <Link href={sp.to ? `/enter?to=${encodeURIComponent(sp.to)}` : "/enter"} className="font-semibold text-ink underline">Sign in</Link></p>}>
      <JoinSteps />
      {/* a link that cannot be used says so, and the form below is an ordinary join that does not carry it */}
      {inviteWhy && <p role="status" className="rounded-[14px] px-4 py-3 text-[13.5px]" style={{ background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" }}>{inviteWhy} You can still join on your own below.</p>}
      {linkWhy && <p role="status" className="rounded-[14px] px-4 py-3 text-[13.5px]" style={{ background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" }}>{linkWhy} {env().INVITE_ONLY ? "Joining needs a working code." : "You can still join on your own below; leave the code empty."}</p>}
      <LoginNote note={viaLost ? { tone: "no", says: "That sign-up took too long. Start again with the button below." } : null} />
      <ProviderButtons providers={providers} query={{ invite: sp.invite, to: sp.to }} />
      <ActForm action={joinAction} submit="Join Pantara" className={entryForm}>
        {viaCard}
        <JoinWho name={via?.name ?? undefined} />
        {!via && <Field label="Email"><Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></Field>}
        {!via && <PasswordField label="Password" hint="At least 12 characters." name="password" required minLength={12} autoComplete="new-password" />}
        {(env().INVITE_ONLY || sp.invite) && <Field label="Invite code"><Input name="inviteCode" defaultValue={linkWhy ? "" : sp.invite ?? ""} required={env().INVITE_ONLY} /></Field>}
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        {consent}
      </ActForm>
    </EntryCard>
  );
}
