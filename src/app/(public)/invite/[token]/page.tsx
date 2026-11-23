// The address a colleague's invitation mail points at (SPEC §People · 2). Signed in: accept it here, for the account you are on.
// Signed out: Join from the invitation, which asks for no company of your own and puts you on theirs the moment your address is
// confirmed. Either way the page names who invited you, to which company and as what, or says in words why the link no longer works.
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { ActForm } from "@/ui/ActForm";
import { EntryCard, entryForm } from "@/modules/accounts/ui/EntryCard";
import { acceptInviteAction } from "@/app/_actions/invites";
import { inviteByToken, inviteProblem, ROLE_SAYS } from "@/modules/companies/invites";

export const metadata = { title: "Invitation" };

export default async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/join?member=${encodeURIComponent(token)}`);
  const invite = await inviteByToken(token);
  const why = inviteProblem(invite, actor.email);
  if (!invite || why) return <EntryCard title="This invitation does not work" lead={why}>{null}</EntryCard>;
  return (
    <EntryCard title={`Join ${invite.companyName}`} lead={`${invite.inviter} invited you to ${invite.companyName} as ${invite.role}: ${ROLE_SAYS[invite.role] ?? invite.role}. Accept and ${invite.companyName} appears on your account at once, next to the companies you are already on; you act as it straight away. The link works for seven days.`}>
      <ActForm action={acceptInviteAction} submit={`Join ${invite.companyName} as ${invite.role}`} tone="brand" className={entryForm}><input type="hidden" name="token" value={token} /></ActForm>
    </EntryCard>
  );
}
