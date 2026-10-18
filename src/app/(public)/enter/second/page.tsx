import Link from "next/link";
import { redirect } from "next/navigation";
import { safePath } from "@/core/public-routes";
import { viewer, readSecondTicket } from "@/core/session";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EntryCard, entryForm } from "@/modules/accounts/ui/EntryCard";
import { signInSecondAction } from "@/app/_actions/auth";
import { readParams } from "@/core/params";

export const metadata = { title: "Second factor" };

export default async function Second({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const sp = await readParams(searchParams);
  if (await viewer()) redirect(safePath(sp.to)); // the second step done: straight to where they were going
  // the step is carried by a five-minute httpOnly cookie, never the address (25 T-28): without it there is nothing to finish
  if (!(await readSecondTicket())) return (
    <EntryCard mark="code" title="Start again" lead="This step lasts five minutes after the password, and it has run out or was never started.">
      <p className="text-[14px]"><Link href={`/enter${sp.to ? `?to=${encodeURIComponent(safePath(sp.to))}` : ""}`} className="font-semibold text-ink underline">Sign in again</Link></p>
    </EntryCard>
  );
  return (
    <EntryCard mark="code" title="One more step" lead="The six digits your authenticator shows now." foot={<p>Lost the authenticator? Use a recovery code above, or <Link href="/help" className="font-semibold text-ink underline">reach a person</Link>.</p>}>
      <ActForm action={signInSecondAction} submit="Continue" className={entryForm}>
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        <Field label="Authenticator code"><Input name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="one-time-code" autoFocus placeholder="000000" className="font-mono text-[24px] tracking-[0.4em] text-center py-3.5" /></Field>
        <details className="text-[13px] text-ink-2">
          <summary className="cursor-pointer w-fit">Use a recovery code instead</summary>
          <div className="mt-3"><Field label="Recovery code"><Input name="recoveryCode" placeholder="xxxxx-xxxxx" className="font-mono" /></Field></div>
        </details>
      </ActForm>
    </EntryCard>
  );
}
