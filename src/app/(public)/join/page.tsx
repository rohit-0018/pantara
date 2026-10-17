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

export const metadata = { title: "Join" };

export default async function Join({ searchParams }: { searchParams: Promise<{ invite?: string; member?: string; to?: string }> }) {
  // After the join action the page re-renders signed in; an unconfirmed member belongs on /verify, not home.
  const sp = await readParams(searchParams);
  const already = await viewer();
  const back = sp.to ? `?to=${encodeURIComponent(safePath(sp.to))}` : "";
  if (already) redirect(already.verified ? safePath(sp.to) : `/verify${back}`); // the return path survives the re-render after joining
  const terms = await termsCurrent("terms");
  return (
    <EntryCard wide title="Join Pantara" lead="A few answers, every one of them used. You are signed in the moment you join; the code sent to your email unlocks posting and messaging. Taking work also needs an identity check, which a person reviews."
      foot={<p>Already a member? <Link href={sp.to ? `/enter?to=${encodeURIComponent(sp.to)}` : "/enter"} className="font-semibold text-ink underline">Sign in</Link></p>}>
      <ActForm action={joinAction} submit="Join Pantara" className={entryForm}>
        <JoinWho />
        <Field label="Email"><Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></Field>
        <Field label="Password" hint="At least 12 characters."><Input name="password" type="password" required minLength={12} autoComplete="new-password" /></Field>
        {(env().INVITE_ONLY || sp.invite) && <Field label="Invite code"><Input name="inviteCode" defaultValue={sp.invite ?? ""} required={env().INVITE_ONLY} /></Field>}
        {sp.member && <input type="hidden" name="memberInviteToken" value={sp.member} />}
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        <label className="flex items-start gap-2 text-[13px] text-ink-2"><input type="checkbox" name="analytics" className="mt-1 accent-brand" /> Allow non-essential analytics (off unless you say so).</label>
        <p className="text-[12.5px] text-ink-3">By joining you accept the <Link href="/promises" className="underline">terms{terms ? ` (version ${terms.version})` : ""}</Link>. The version and the moment are recorded.</p>
      </ActForm>
    </EntryCard>
  );
}
