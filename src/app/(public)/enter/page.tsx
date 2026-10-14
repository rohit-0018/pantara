import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { safePath } from "@/core/public-routes";
import { Room, Display, Lead, Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { signInAction } from "@/app/_actions/auth";

export const metadata = { title: "Sign in" };

/** The place the member is really going: a nested /verify?to=… names its own destination. */
const shown = (to: string): string => { const p = safePath(to); const m = /^\/verify\?to=([^&]+)$/.exec(p); return m ? safePath(decodeURIComponent(m[1]!)) : p; };

export default async function Enter({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const sp = await searchParams;
  if (await viewer()) redirect(safePath(sp.to));
  return (
    <Room className="max-w-[480px] mx-auto mt-2">
      <Display>Sign in</Display>
      <Lead className="mt-3">{sp.to ? `Sign in to open ${shown(sp.to)}; you land there straight after.` : "The address you joined with, and the password you set."}</Lead>
      <ActForm action={signInAction} submit="Sign in" className="mt-6 grid gap-4">
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        <Field label="Email"><Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></Field>
        <Field label="Password"><Input name="password" type="password" required autoComplete="current-password" /></Field>
      </ActForm>
      <p className="mt-5 text-[13px] text-ink-3"><Link href="/forgot" className="underline">Forgotten your password?</Link> · Not a member yet? <Link href={sp.to ? `/join?to=${encodeURIComponent(sp.to)}` : "/join"} className="underline">Join</Link></p>
    </Room>
  );
}
