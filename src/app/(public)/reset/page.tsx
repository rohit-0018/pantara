import Link from "next/link";
import { Field, Input } from "@/ui/prim";
import { PasswordField } from "@/ui/PasswordField";
import { ActForm } from "@/ui/ActForm";
import { EntryCard, entryForm } from "@/modules/accounts/ui/EntryCard";
import { resetAction } from "@/app/_actions/auth";

export const metadata = { title: "Set a new password" };

export default async function Reset({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const sp = await searchParams;
  const email = typeof sp.email === "string" && sp.email.length <= 254 ? sp.email : ""; // carried over from "Forgotten it?" so it is not typed twice
  return (
    <EntryCard back={{ href: "/forgot", label: "Forgotten it?" }} title="Set a new password" lead="The code from the email, and the password you want from now on."
      foot={<p>No code arrived? <Link href="/forgot" className="font-semibold text-ink underline">Send another</Link></p>}>
      <ActForm action={resetAction} submit="Reset" className={entryForm}>
        <Field label="Email"><Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" defaultValue={email} /></Field>
        <Field label="Code"><Input name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoComplete="one-time-code" placeholder="000000" className="font-mono text-[22px] tracking-[0.4em] text-center py-3" /></Field>
        <PasswordField label="New password" hint="At least 12 characters." name="password" minLength={12} required autoComplete="new-password" />
      </ActForm>
    </EntryCard>
  );
}
