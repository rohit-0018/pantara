import { Room, Display, Lead, Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { requestResetAction } from "@/app/_actions/auth";

export const metadata = { title: "Reset your password" };

export default function Forgot() {
  return (
    <Room className="max-w-[480px] mx-auto mt-2">
      <Display>Forgotten it?</Display>
      <Lead className="mt-3">Tell us the address. If it has an account, a six-digit code is on its way; using it signs every other device out.</Lead>
      <ActForm action={requestResetAction} submit="Send a code" className="mt-6 grid gap-4">
        <Field label="Email"><Input name="email" type="email" required autoComplete="email" /></Field>
      </ActForm>
    </Room>
  );
}
