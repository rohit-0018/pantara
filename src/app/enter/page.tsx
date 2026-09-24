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
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Btn } from "@/components/prim";
import { CAPS } from "@/lib/db/limit";

export const metadata = pageMeta("welcome");
export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

export default async function Enter({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  /* ⛔ ROUND 29 · N1 · A PATH ON THIS SITE, OR THE FRONT. *`api/signin/route.ts`
     resolves this with `new URL(to, req.url)`, which happily resolves an
     absolute or protocol-relative address to somebody else’s host.* **The act
     guards it too — this is the surface half, so the address bar cannot put a
     foreign destination into the form in the first place.** */
  const asked = one(sp, "to") ?? "/";
  const to = /^\/(?![/\\])/.test(asked) ? asked : "/";
  /* ⛔ THE REFUSAL COMES BACK IN THE ADDRESS, NOT IN A COOKIE OR A STORE. *A
     server action that redirects loses its state; the alternative is a client
     component holding a form this page does not need to be.* ⚑ **And it is a
     flag, not the sentence** — the words live here, in one place, so the act
     cannot say one thing and the page another. */
  const refused = one(sp, "no") === "1";
  /* ⛔ ROUND 27 · K5 · AND THE OTHER REFUSAL THIS DOOR CAN GIVE. *A cap with no
     sentence is a form that silently stops working, which reads as the product
     being broken rather than as the product protecting the account.* */
  const slow = one(sp, "slow") === "1";
  /* ⛔ ROUND 27 · K1 · AND THE OTHER WAY IN. *`reset` carries how many sessions
     the reset ended, because that is the fact a member needs to see: it is the
     whole reason a reset is worth doing when somebody else has your password.*
     ⚑ `at` fills the field, so the last step of getting back in is typing one
     thing rather than two. */
  const reset = Number(one(sp, "reset") ?? NaN);
  const at = one(sp, "at") ?? "";

  /* ⚑ ROUND 29 · N1 · AND THE "ALREADY SIGNED IN" GUARD IS NOT HERE. *It was,
     and it answered 200 with this form on it plus a one-second meta refresh,
     because `redirect()` in a streaming context is a client-side tag rather
     than an HTTP status.* **`src/middleware.ts` turns them round before the
     render, which is what this Next's own `redirect.md` says to do and is the
     same place and the same rule that turns a stranger away from a private
     route.** */

  return (
    <Shell title="Sign in" sub="Pantara">
      <div className="en">
        <h1>Sign in</h1>
        <p>
          The address you joined with, and the password you set.
          {" "}<Link href="/onboarding">Not a member yet?</Link>
        </p>

        {/* ⛔ ROUND 27 · K1 · WHAT JUST HAPPENED, IN FIGURES. *Every flow in
            `notes/reset-sources.md` §① ends back here with a confirmation, and
            all six are right: the reset does not sign you in, so the page you
            land on has to say the thing worked.* */}
        {Number.isFinite(reset) && (
          <i className="en-ok">
            The password is changed{reset > 0
              ? <>, and <b>{reset}</b> {reset === 1 ? "session was" : "sessions were"} signed out — every device that was
                signed in as you, including one somebody else was holding.</>
              : <>. There were no other sessions to sign out.</>}
            {" "}Sign in with the new one.
          </i>
        )}

        {/* ⛔ A PLAIN FORM POST TO A ROUTE HANDLER, NOT A SERVER ACTION.
            *The first version was an action and the cookie never reached the
            browser — `src/app/api/signin/route.ts` carries the log line that
            found it.* **And it works with scripting off, which the way IN to a
            product had better.** */}
        <form method="post" action="/api/signin">
          <input type="hidden" name="to" value={to} />

          <label htmlFor="en-email">Email</label>
          <input id="en-email" name="email" type="email" autoComplete="email" required
            defaultValue={at} placeholder="you@example.com" />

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

          {/* ⛔ ROUND 27 · K5 · AND IT SAYS NOTHING ABOUT THE ACCOUNT EITHER —
              the same rule one line up, applied to the cap. */}
          {slow && (
            <i>
              That is {CAPS.signin.address} attempts in {Math.round(CAPS.signin.windowMs / 60_000)} minutes.
              Wait {Math.round(CAPS.signin.windowMs / 60_000)} minutes and try again. Nothing here says whether
              there is an account at that address.
            </i>
          )}

          {/* ⛔ AN ID, BECAUSE THE RAIL'S LOG OUT IS ALSO A SUBMIT BUTTON ON EVERY
              PAGE. *Driven: a gate selecting `button[type="submit"]` first got
              the way OUT while it was trying to come in, and the log said
              `POST /enter` where `POST /api/signin` should have been.* */}
          <span className="en-go"><Btn tone="brand" type="submit" id="en-go">Sign in</Btn></span>
        </form>

        {/* ⛔ ROUND 27 · K1 · AND THE WAY OUT OF BEING LOCKED OUT. *It sits under
            the act rather than beside the password field: Refero `9ac3167f`
            puts the recovery affordance at the foot, out of the way of the
            thing most people came to do.* */}
        <span className="en-note">
          <Link href="/forgot">Forgotten your password?</Link> A six-digit code goes to the address on
          the account, and setting a new one signs out every device.
        </span>

        {/* ⛔ AND THE RECORD'S OWN MEMBERS ARE NAMED AS WHAT THEY ARE, ONCE.
            *Round 21 listed them because there was nothing else to offer; the
            honest version of that disclosure is one line saying they exist and
            cannot be entered.* */}
        <span className="en-note">
          {/* ⛔ ROUND 32 · P4 · THE SAME STATEMENT AS THE DOOR'S, NOT A SECOND
              ONE. *This line said "the members the platform wrote are scenery"
              to a person who had, one click earlier, read a settlement total, a
              member count and twelve field valuations on `/welcome` — and
              nothing there said what those figures were.* **The door now says
              it with its own figures, in this word; this says it again in the
              place it matters, and neither contradicts the other.**
              ⚑ *"scenery" is dropped: it reads as "none of this is real", and
              the rows ARE real — what is true is narrower and is said.* */}
          The record Pantara wrote to build on is real rows, and the members holding
          them are the platform&rsquo;s own: they have no password and nobody can sign
          in as them. <Link href="/welcome">What Pantara is</Link>,{" "}
          {/* ⛔ ROUND 27 · K4 · and what it promises, before you agree to it. */}
          <Link href="/promises">what it promises</Link>.
        </span>
      </div>
    </Shell>
  );
}
