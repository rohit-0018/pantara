import { Room, Display, Lead, Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { resetAction } from "@/app/_actions/auth";

export const metadata = { title: "Set a new password" };

export default function Reset() {
  return (
    <Room className="max-w-[480px] mx-auto mt-2">
      <Display>Set a new password</Display>
      <Lead className="mt-3">The code from the email, and the password you want from now on.</Lead>
      <ActForm action={resetAction} submit="Reset" className="mt-6 grid gap-4">
        <Field label="Email"><Input name="email" type="email" required autoComplete="email" /></Field>
        <Field label="Code"><Input name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} required /></Field>
        <Field label="New password" hint="At least 12 characters."><Input name="password" type="password" minLength={12} required autoComplete="new-password" /></Field>
      </ActForm>
    </Room>
  );
}
