import Link from "next/link";
import { redirect } from "next/navigation";
import { safePath } from "@/core/public-routes";
import { viewer } from "@/core/session";
import { termsCurrent } from "@/modules/accounts/queries";
import { env } from "@/core/env";
import { Room, Display, Lead, Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { joinAction } from "@/app/_actions/auth";

export const metadata = { title: "Join" };

export default async function Join({ searchParams }: { searchParams: Promise<{ invite?: string; member?: string; to?: string }> }) {
  // After the join action the page re-renders signed in; an unconfirmed member belongs on /verify, not home.
  const sp = await searchParams;
  const already = await viewer();
  const back = sp.to ? `?to=${encodeURIComponent(safePath(sp.to))}` : "";
  if (already) redirect(already.verified ? safePath(sp.to) : `/verify${back}`); // the return path survives the re-render after joining
  const terms = await termsCurrent("terms");
  return (
    <Room className="max-w-[640px] mx-auto mt-2">
      <Display>Six answers, and none of them are decoration.</Display>
      <Lead className="mt-3">Each one becomes a row something later reads. You are signed in the moment you join; the code we email unlocks acting.</Lead>
      <ActForm action={joinAction} submit="Join Pantara" className="mt-6 grid gap-4">
        <Field label="Company name"><Input name="companyName" required maxLength={120} placeholder="Acme Audits Ltd" /></Field>
        <Field label="Handle" hint="Your address: pantara/record/your-handle. Lowercase letters, digits, hyphens."><Input name="handle" required pattern="[a-z0-9][a-z0-9-]{1,28}[a-z0-9]" placeholder="acme-audits" /></Field>
        <Field label="Company or individual?">
          <Select name="kind" defaultValue="company"><option value="company">A company</option><option value="individual">An individual</option></Select>
        </Field>
        <Field label="Email"><Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></Field>
        <Field label="Password" hint="At least 12 characters."><Input name="password" type="password" required minLength={12} autoComplete="new-password" /></Field>
        {(env().INVITE_ONLY || sp.invite) && <Field label="Invite code"><Input name="inviteCode" defaultValue={sp.invite ?? ""} required={env().INVITE_ONLY} /></Field>}
        {sp.member && <input type="hidden" name="memberInviteToken" value={sp.member} />}
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        <label className="flex items-start gap-2 text-[13px] text-ink-2"><input type="checkbox" name="analytics" className="mt-1" /> Allow non-essential analytics (off unless you say so).</label>
        <p className="text-[12.5px] text-ink-3">By joining you accept the <Link href="/promises" className="underline">terms{terms ? ` (version ${terms.version})` : ""}</Link>. The version and the moment are recorded.</p>
      </ActForm>
      <p className="mt-5 text-[13px] text-ink-3">Already a member? <Link href="/enter" className="underline">Sign in</Link></p>
    </Room>
  );
}
