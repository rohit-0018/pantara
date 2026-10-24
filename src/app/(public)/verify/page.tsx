import Link from "next/link";
import { redirect } from "next/navigation";
import { safePath } from "@/core/public-routes";
import { viewer } from "@/core/session";
import { env } from "@/core/env";
import { mailIsLogged } from "@/core/ports/mailer";
import { latestCodeFor, verifyTargetFor, latestVerifyCodeId } from "@/modules/accounts/queries";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EntryCard, entryForm } from "@/modules/accounts/ui/EntryCard";
import { CodeBox } from "@/modules/accounts/ui/CodeBox";
import { verifyAction, resendAction, correctEmailAction } from "@/app/_actions/auth";
import { readParams } from "@/core/params";

export const metadata = { title: "Confirm your email" };

export default async function Verify({ searchParams }: { searchParams: Promise<{ to?: string; sent?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  // a join with an address that already has an account opens no session; it must still read as a join (it never says the address exists)
  if (!actor && sp.sent) return (
    <EntryCard title="Check your email" lead="A message is on its way to the address you gave. It says what to do next."
      foot={<p>Already confirmed your address? <Link href={`/enter${sp.to ? `?to=${encodeURIComponent(safePath(sp.to))}` : ""}`} className="font-semibold text-ink underline">Sign in</Link> · <Link href="/forgot" className="font-semibold text-ink underline">Forgotten your password?</Link></p>}>
      <p className="text-[13.5px] text-ink-2">Nothing after a minute? Look in spam, then check the address and <Link href="/join" className="underline">join again</Link>.</p>
    </EntryCard>
  );
  if (!actor) redirect(`/enter?to=${encodeURIComponent(sp.to ? `/verify?to=${encodeURIComponent(safePath(sp.to))}` : "/verify")}`); // sign in, confirm, then where they were going
  if (actor.verified) redirect(safePath(sp.to)); // already confirmed: straight to where they were going
  // a test host that does not mail the code (console, or MAIL_ONLY without verify-code): it is shown here so testers can get in; production never reaches this branch
  // the address the newest code went to: after a correction that is the corrected one, whether or not it could be used
  const [target, codeKey] = await Promise.all([verifyTargetFor(actor.personId, actor.email), latestVerifyCodeId(actor.personId)]);
  const shownCode = mailIsLogged("verify-code") && env().APP_ENV !== "production" ? await latestCodeFor(target, actor.personId) : null;
  return (
    <EntryCard title="Check your email" lead={<>Six digits went to <b className="text-ink [overflow-wrap:anywhere]">{target}</b>. Type them here and you can post and message. Taking work also needs an identity check, which a person reviews.</>}
      foot={<>
        <div className="flex items-center gap-2 flex-wrap justify-center">
          <span>Nothing arrived after a minute?</span>
          {/* keyed by the address: a correction starts this form afresh, so it never goes on naming the old address (design/22 A2) */}
          <ActForm key={target} sayOnLeave={false} action={resendAction} submit="Send a new code" tone="line" follow={false} className="[&>div]:mt-0 [&>div]:justify-center"><span /></ActForm>
        </div>
        <details className="w-full max-w-[340px] text-left">
          <summary className="cursor-pointer text-center">Typed the address wrong?</summary>
          <ActForm action={correctEmailAction} submit="Use this address" tone="quiet" className="mt-3 grid gap-3">
            <Field label="Correct email"><Input name="email" type="email" required /></Field>
          </ActForm>
        </details>
      </>}>
      {/* keyed by the newest code: after "Send a new code" the old code's "not right" line goes with it (QA 2026-10-22) */}
      <ActForm key={codeKey} action={verifyAction} submit="Confirm" className={entryForm}>
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        <CodeBox given={shownCode} />
      </ActForm>
    </EntryCard>
  );
}
