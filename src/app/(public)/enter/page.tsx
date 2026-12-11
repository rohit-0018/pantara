import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer, suspendedHere } from "@/core/session";
import { safePath } from "@/core/public-routes";
import { Field, Input } from "@/ui/prim";
import { PasswordField } from "@/ui/PasswordField";
import { ActForm } from "@/ui/ActForm";
import { nightOn } from "@/ui/theme";
import { entryForm } from "@/modules/accounts/ui/EntryCard";
import { EnterSplit } from "@/modules/accounts/ui/EnterSplit";
import { signInAction } from "@/app/_actions/auth";
import { readParams } from "@/core/params";
import { gateLead as lead } from "@/modules/accounts/gate-words";
import { offeredProviders } from "@/core/ports/login";
import { ProviderButtons } from "@/modules/accounts/ui/ProviderButtons";
import { LoginNote } from "@/modules/accounts/ui/LoginNote";
import { loginSays } from "@/modules/accounts/login-words";

export const metadata = { title: "Sign in" };

/** The place the member is really going: a nested /verify?to=… names its own destination. */
const shown = (to: string): string => { const p = safePath(to); const m = /^\/verify\?to=([^&]+)$/.exec(p); return m ? safePath(decodeURIComponent(m[1]!)) : p; };

export default async function Enter({ searchParams }: { searchParams: Promise<{ to?: string; login?: string; provider?: string }> }) {
  const sp = await readParams(searchParams);
  if (await viewer()) redirect(safePath(sp.to));
  const stopped = await suspendedHere();
  const join = sp.to ? `/join?to=${encodeURIComponent(sp.to)}` : "/join";
  return (
    <EnterSplit night={await nightOn()} title="Sign in" lead={sp.to ? lead(shown(sp.to)) : undefined} joinHref={join}
      foot={<><p>Not a member yet? <Link href={join} className="font-semibold text-ink underline">Join</Link></p>
        <p className="text-[12.5px] text-ink-3"><Link href="/welcome" className="underline">What Pantara is</Link>, and <Link href="/promises" className="underline">what it promises</Link>.</p></>}>
      {/* what a trip to a provider came back with; the act's sentence cannot ride in an address, so its code is said here */}
      <LoginNote note={loginSays(sp.login, sp.provider ?? "")} />
      <LoginNote note={stopped ? { tone: "no", says: stopped } : null} />
      <ProviderButtons providers={offeredProviders()} query={{ to: sp.to }} />
      <ActForm action={signInAction} submit="Sign in" className={entryForm}>
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        <Field label="Email"><Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></Field>
        <div className="grid gap-1.5">
          <PasswordField label="Password" name="password" required autoComplete="current-password" />
          <Link href="/forgot" className="justify-self-end text-[12.5px] text-ink-2 underline">Forgotten your password?</Link>
        </div>
      </ActForm>
    </EnterSplit>
  );
}
