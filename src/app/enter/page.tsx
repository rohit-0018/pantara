/* ─── ROUND 25 · J4 · KNOWING A HANDLE GETS YOU NOTHING ─────────────────────

   > # ⛔ **WHAT THIS PAGE WAS, UNTIL TODAY: A LIST OF EVERY MEMBER IN THE SYSTEM WITH A BUTTON BESIDE EACH NAME.**
   > *Pantara's own house account included. Its sign-in read only a handle.*
   > **Anyone with the URL could be anyone**, and `D4` wrote it that way on
   > purpose in round 21, when there was no credential to ask for and the honest
   > thing was to say so out loud rather than to pretend.
   > ⚑ *That page's own header argued the case: "a product that discloses its
   > own incompleteness is the deliverable; one that hides it is a lie with a
   > session table."* **It was right, and the incompleteness is over.**

   ⛔ **THE LIST IS GONE AND NOTHING REPLACES IT.** *An email, a password, and
   the refusal says nothing about which half was wrong.* **Invented members have
   no credential row and cannot be signed in as at all** — `J4`'s ruling, and
   `lib/db/credentials.ts` is where it is enforced.

   ── THE COMPOSITION · `notes/door-credential-sources.md` ③ ──────────────────

   > Refero `4fd4d6f2` (Zara, *Sign in*) — **chosen because it is the furthest
   > thing in the library from this product**, which is rule 5. *A compact
   > column of fields, small uppercase labels, a strict vertical rhythm with
   > generous space.*
   ⛔ **REFUSED: its severity.** *No rounding, no shadow, monochrome, a button
   "more like a functional label than a control" — this product has radii
   tokens, twelve domain hues and a brand fill, and §④ says those are not a
   reference's to change.*

   MOTION: none. ⚑ `STILL.md` — *a sign-in form that performs is a sign-in form
   asking to be admired, and the one thing a member wants here is to be
   through it.*                                                            */
import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Btn } from "@/components/prim";
import { whoOwns } from "@/lib/db/credentials";
import { open, COOKIE, TTL_DAYS } from "@/lib/db/session";

export const metadata = pageMeta("welcome");
export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

export default async function Enter({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const to = one(sp, "to") ?? "/";
  /* ⛔ THE REFUSAL COMES BACK IN THE ADDRESS, NOT IN A COOKIE OR A STORE. *A
     server action that redirects loses its state; the alternative is a client
     component holding a form this page does not need to be.* ⚑ **And it is a
     flag, not the sentence** — the words live here, in one place, so the act
     cannot say one thing and the page another. */
  const refused = one(sp, "no") === "1";

  async function signIn(form: FormData) {
    "use server";
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    const where = String(form.get("to") ?? "/");
    const out = await whoOwns(email, password);
    if (!out.ok) redirect(`/enter?no=1&to=${encodeURIComponent(where)}`);

    const token = await open(out.who.handle);
    if (!token) redirect(`/enter?no=1&to=${encodeURIComponent(where)}`);
    (await cookies()).set(COOKIE, token!, {
      httpOnly: true, sameSite: "lax", path: "/", maxAge: TTL_DAYS * 86400,
    });
    /* ⛔ AN UNVERIFIED ACCOUNT SIGNS IN AND LANDS WHERE IT WAS GOING. *`J3`: it
       may READ and may not ACT — a check stops an act, never a read — so
       sending it to `/verify` instead would be a wall.* */
    redirect(where);
  }

  return (
    <Shell title="Sign in" sub="Pantara">
      <div className="en">
        <h1>Sign in</h1>
        <p>
          The address you joined with, and the password you set.
          {" "}<Link href="/onboarding">Not a member yet?</Link>
        </p>

        <form action={signIn}>
          <input type="hidden" name="to" value={to} />

          <label htmlFor="en-email">Email</label>
          <input id="en-email" name="email" type="email" autoComplete="email" required
            placeholder="you@example.com" />

          <label htmlFor="en-pass">Password</label>
          <input id="en-pass" name="password" type="password" autoComplete="current-password" required />

          {/* ⛔ ONE SENTENCE FOR BOTH HALVES, AND IT IS NOT LAZINESS. *"No
              address here" and "wrong password" are two different facts, and
              telling them apart turns this form into a list of who has an
              account* — which is the thing the page above it just deleted. */}
          {refused && (
            <i>
              That address and that password do not go together. Nothing else
              about the account is said here, on purpose.
            </i>
          )}

          <span className="en-go"><Btn tone="brand" type="submit">Sign in</Btn></span>
        </form>

        {/* ⛔ AND THE RECORD'S OWN MEMBERS ARE NAMED AS WHAT THEY ARE, ONCE.
            *Round 21 listed them because there was nothing else to offer; the
            honest version of that disclosure is one line saying they exist and
            cannot be entered.* */}
        <span className="en-note">
          The members the platform wrote are scenery: they have no password and
          nobody can sign in as them. <Link href="/welcome">What Pantara is</Link>.
        </span>
      </div>
    </Shell>
  );
}
