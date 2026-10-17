import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { safePath } from "@/core/public-routes";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EntryCard, entryForm } from "@/modules/accounts/ui/EntryCard";
import { signInAction } from "@/app/_actions/auth";
import { guideFor } from "@/modules/assistant/guide";
import { readParams } from "@/core/params";

export const metadata = { title: "Sign in" };

/** The place the member is really going: a nested /verify?to=… names its own destination. */
const shown = (to: string): string => { const p = safePath(to); const m = /^\/verify\?to=([^&]+)$/.exec(p); return m ? safePath(decodeURIComponent(m[1]!)) : p; };

/** The destination named as the place a member knows it by, never as a raw path. */
const lead = (path: string): string => {
  const g = guideFor(path);
  if (g?.path === "/verify") return "Sign in to confirm your email.";
  const named = !g ? "that page" : g.path.includes(":") ? `the ${g.name.toLowerCase()} ${decodeURIComponent(path.split("?")[0]!.split("/").filter(Boolean).at(-1) ?? "")}` : g.name; // a job or a record is named by its code
  return `Sign in to open ${named}; you land there straight after.`;
};

export default async function Enter({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const sp = await readParams(searchParams);
  if (await viewer()) redirect(safePath(sp.to));
  return (
    <EntryCard title="Sign in" lead={sp.to ? lead(shown(sp.to)) : "The address you joined with, and the password you set."}
      foot={<p>Not a member yet? <Link href={sp.to ? `/join?to=${encodeURIComponent(sp.to)}` : "/join"} className="font-semibold text-ink underline">Join</Link></p>}>
      <ActForm action={signInAction} submit="Sign in" className={entryForm}>
        {sp.to && <input type="hidden" name="to" value={sp.to} />}
        <Field label="Email"><Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></Field>
        <div className="grid gap-1.5">
          <Field label="Password"><Input name="password" type="password" required autoComplete="current-password" /></Field>
          <Link href="/forgot" className="justify-self-end text-[12.5px] text-ink-2 underline">Forgotten your password?</Link>
        </div>
      </ActForm>
    </EntryCard>
  );
}
