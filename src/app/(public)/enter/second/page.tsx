import { Room, Display, Lead, Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { signInSecondAction } from "@/app/_actions/auth";

export const metadata = { title: "Second factor" };

export default async function Second({ searchParams }: { searchParams: Promise<{ ticket?: string; to?: string }> }) {
  const sp = await searchParams;
  return (
    <Room className="max-w-[480px] mx-auto mt-2">
      <Display>One more step</Display>
      <Lead className="mt-3">Enter the six digits from your authenticator, or one of your recovery codes.</Lead>
      <ActForm action={signInSecondAction} submit="Continue" className="mt-6 grid gap-4">
        <input type="hidden" name="ticket" value={sp.ticket ?? ""} />
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        <Field label="Authenticator code"><Input name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="one-time-code" /></Field>
        <Field label="Or a recovery code"><Input name="recoveryCode" placeholder="xxxxx-xxxxx" /></Field>
      </ActForm>
    </Room>
  );
}
