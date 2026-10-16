import { redirect } from "next/navigation";
import { safePath } from "@/core/public-routes";
import { viewer } from "@/core/session";
import { env } from "@/core/env";
import { latestCodeFor } from "@/modules/accounts/queries";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EntryCard, entryForm } from "@/modules/accounts/ui/EntryCard";
import { CodeBox } from "@/modules/accounts/ui/CodeBox";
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
    <EntryCard mark="code" title="Check your email" lead={<>Six digits went to <b className="text-ink break-all">{actor.email}</b>. Type them here and you can post, accept and message. Reading needs nothing.</>}
      foot={<>
        <div className="flex items-center gap-2 flex-wrap justify-center">
          <span>Nothing arrived after a minute?</span>
          <ActForm action={resendAction} submit="Send a new code" tone="line" follow={false} className="[&>div]:mt-0 [&>div]:justify-center"><span /></ActForm>
        </div>
        <details className="w-full max-w-[340px] text-left">
          <summary className="cursor-pointer text-center">Typed the address wrong?</summary>
          <ActForm action={correctEmailAction} submit="Use this address" tone="quiet" className="mt-3 grid gap-3">
            <Field label="Correct email"><Input name="email" type="email" required /></Field>
          </ActForm>
        </details>
      </>}>
      <ActForm action={verifyAction} submit="Confirm" className={entryForm}>
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        <CodeBox given={shownCode} />
      </ActForm>
    </EntryCard>
  );
}
