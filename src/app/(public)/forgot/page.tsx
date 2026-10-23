import Link from "next/link";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EntryCard, entryForm } from "@/modules/accounts/ui/EntryCard";
import { requestResetAction } from "@/app/_actions/auth";

export const metadata = { title: "Reset your password" };

export default function Forgot() {
  return (
    <EntryCard back={{ href: "/enter", label: "Signing in" }} title="Forgotten it?" lead="Your address. If it has an account, a six-digit code is on its way."
      foot={<><p>Have the code already? <Link href="/reset" className="font-semibold text-ink underline">Set a new password</Link></p><p>Remembered it? <Link href="/enter" className="font-semibold text-ink underline">Sign in</Link></p></>}>
      <ActForm action={requestResetAction} submit="Send a code" className={entryForm}>
        <Field label="Email" hint="Setting a new password signs every other device out."><Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></Field>
      </ActForm>
    </EntryCard>
  );
}
