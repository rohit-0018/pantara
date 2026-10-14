// The address a colleague's invitation mail points at (SPEC §People · 2). Signed in: accept it here, for the account you are on.
// Signed out: join with the token, which puts you on the company the moment your address is confirmed.
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { Room, Display, Lead } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { acceptInviteAction } from "@/app/_actions/invites";

export const metadata = { title: "Invitation" };

export default async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(token)) redirect("/join");
  const actor = await viewer();
  if (!actor) redirect(`/join?member=${encodeURIComponent(token)}&to=/settings`);
  return (
    <Room className="max-w-[520px] mx-auto mt-2">
      <Display>You were invited</Display>
      <Lead className="mt-3">Accept and the company appears on your account at once; the role is the one the inviter chose. The link works for seven days.</Lead>
      <ActForm action={acceptInviteAction} submit="Accept the invitation" tone="brand" className="mt-6"><input type="hidden" name="token" value={token} /></ActForm>
    </Room>
  );
}
