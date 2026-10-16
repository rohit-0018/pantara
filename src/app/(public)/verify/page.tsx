import { redirect } from "next/navigation";
import { safePath } from "@/core/public-routes";
import { viewer } from "@/core/session";
import { env } from "@/core/env";
import { latestCodeFor } from "@/modules/accounts/queries";
import { Room, Display, Lead, Field, Input, Rule } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { verifyAction, resendAction, correctEmailAction } from "@/app/_actions/auth";

export const metadata = { title: "Confirm your email" };

export default async function Verify({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const sp = await searchParams;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=${encodeURIComponent(sp.to ? `/verify?to=${encodeURIComponent(safePath(sp.to))}` : "/verify")}`); // sign in, confirm, then where they were going
  if (actor.verified) redirect(safePath(sp.to)); // already confirmed: straight to where they were going
  // a test host sends no mail (console mailer): the code is shown here so testers can get in; production never reaches this branch
  const shownCode = env().MAIL_ADAPTER === "console" && env().APP_ENV !== "production" ? await latestCodeFor(actor.email) : null;
  return (
    <Room className="max-w-[520px] mx-auto mt-2">
      <Display>Six digits, and you can act.</Display>
      <Lead className="mt-3">A code is on its way to <b className="text-ink">{actor.email}</b>. Reading needs nothing; posting, accepting and messaging wait for it.</Lead>
      {shownCode && <p className="mt-4 rounded-[12px] bg-brand-soft text-brand-deep px-4 py-3 text-[13.5px]">This is a test host, so no email is sent. Your code is <b className="font-mono text-[16px]">{shownCode}</b>.</p>}
      <ActForm action={verifyAction} submit="Confirm" className="mt-6 grid gap-4">
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        <Field label="Code"><Input name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoComplete="one-time-code" className="font-mono text-[20px] tracking-[0.3em]" /></Field>
      </ActForm>
      <Rule />
      <ActForm action={resendAction} submit="Send a new code" tone="quiet" follow={false}><span /></ActForm>
      <details className="mt-4 text-[13px] text-ink-2">
        <summary className="cursor-pointer">Typed the address wrong?</summary>
        <ActForm action={correctEmailAction} submit="Use this address" tone="quiet" className="mt-3 grid gap-3">
          <Field label="Correct email"><Input name="email" type="email" required /></Field>
        </ActForm>
      </details>
    </Room>
  );
}
