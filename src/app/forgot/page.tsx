/* ─── ROUND 27 · K1 · A MEMBER WHO FORGOT THEIR PASSWORD GETS BACK IN ───────

   > # ⛔ **DRIVEN BEFORE THE ROW: `0 matches` for reset or forgot anywhere in the door, the acts, the credentials or the API.**
   > *Losing a password was the permanent loss of an account with money inside
   > it.* **A credential implies losing it, and he never had to say so.**

   ── THE COMPOSITION · `notes/reset-sources.md` ─────────────────────────────

   > **Refero `b7df8424` (imgs.so, *Sign in*)** — ⛔ **chosen by rule 5, and the
   > reasoning is in the notes: four of the ten style results are warm
   > parchment, serif display, airy centred editorial. Every one of them is a
   > description of Pantara.** *A tiny cluster in a large field, small
   > functional type, fields that recede, one control carrying the only
   > contrast.*
   > ⛔ **REFUSED: its monochrome and its 8px radius** — §④, palette and radii
   > are not a reference's to change.

   > **Refero `79c3c43d` (Wealthsimple, flow `8522`, *reset request
   > confirmation*) — the image opened**, and it decided the thing I would have
   > got wrong: ⛔ **THE FORM DOES NOT GO AWAY.** *My instinct was to replace it
   > with a confirmation. Keeping it — and quoting the address back — lets a
   > member who mistyped see the typo, **without the product saying a word about
   > whether either address exists**.* **The act changes rather than
   > disappearing: "Send it" becomes "Send it again".**

   > **Refero `9ac3167f` (Glorify, flow `3738`) — the image opened.** *Code and
   > new password in ONE step; the rule stated under the field it governs; the
   > resend affordance at the foot, out of the way of the act.* **Five of the
   > six flows put both on one screen and the sixth sends you a link — this
   > product sends a code, so one screen is the only honest shape.**

   ⛑ **AND ONE THING REFUSED FROM TWO OF THE SIX FLOWS: an "unregistered email"
   error.** *That is exactly what `whoOwns` was written to stop at the sign-in
   door — "a form that answers differently for a known address is a membership
   list with a search box".*

   ── ⛔ NO JAVASCRIPT, AND THE STATE IS IN THE ADDRESS ───────────────────────

   **Two plain form posts, the way `/enter` posts.** *`H1`'s ruling — "the
   address is the honest place: it is where a READ parameter belongs" — and
   round 25's, which is louder: a server action lost the cookie and the door
   became a `<form method="post">`.* **A person locked out of an account is the
   last person who should need scripting to get back in.**

   MOTION: `motion://examples/react/exit-animation` (MotionScore S) — **on the
   answer panel only**, height and opacity, 200ms, arriving over warm paper
   `#fbf9f7`. ⚑ *Its at-rest state is its full height with the text in the
   served markup; the animation is the transition INTO it, and `STILL.md` rules
   everything else on this surface still: a sign-in form that performs is asking
   to be admired, and a reset is that with the stakes raised.*             */
import Link from "next/link";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Btn } from "@/components/prim";
import { Said } from "@/components/Said";
import { CAPS } from "@/lib/db/limit";

export const metadata = pageMeta("welcome");
export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

export default async function Forgot({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const at = (one(sp, "at") ?? "").trim();
  const sent = one(sp, "sent") === "1";
  const slow = one(sp, "slow") === "1";
  /* `code` · `short` · `slow` — three refusals, and only one of them is about
     what the member typed rather than about the code. */
  const no = one(sp, "no") ?? "";

  return (
    <Shell title="Forgotten password" sub="Pantara">
      <div className="en">
        {/* ⛔ THE WAY BACK SITS ABOVE THE HEADING, WHICH IS WHERE BOTH OPENED
            SCREENS PUT IT — Wealthsimple `79c3c43d`'s "← Back" and Glorify
            `9ac3167f`'s "Go to back to Sign in". ⚑ *And the first draft put it
            at the end of the paragraph, where it read as the last clause of the
            sentence: "…signed in as you. Back to signing in".* **A link inside
            a paragraph has to survive being read as prose, and "Not a member
            yet?" on the door does because it is a question. This does not.** */}
        <Link href="/enter" className="fg-back">← Signing in</Link>
        <h1>{sent ? "Check your email" : "Forgotten password"}</h1>
        <p>
          {sent
            ? "Type the six digits and choose a new password. Doing this also signs out every device that was signed in as you."
            : "The address you joined with. A six-digit code goes to it."}
        </p>

        {/* ⛔ THE ANSWER, ABOVE THE FORM, AND IT NAMES NO ACCOUNT. *Refero
            `79c3c43d`'s panel, in this product's own delivered tint.* ⚑ It
            quotes the address back so a mistyped one can be SEEN rather than
            reported. */}
        {(sent || slow) && (
          <Said>
            {slow ? (
              <>That is {CAPS.forgot.address} attempts in {Math.round(CAPS.forgot.windowMs / 60_000)} minutes.
                Wait and try again. Nothing is wrong with the account, and nothing here says whether there is one.</>
            ) : (
              <>If there is an account at <b>{at || "that address"}</b>, a six-digit code is on its way to it.
                It is good for ten minutes and it can be used once. <b>Nothing here says whether there is one.</b></>
            )}
          </Said>
        )}

        {!sent ? (
          <form method="post" action="/api/forgot">
            <label htmlFor="fg-email">Email</label>
            <input id="fg-email" name="email" type="email" autoComplete="email" required
              defaultValue={at} placeholder="you@example.com" />
            <span className="en-go"><Btn tone="brand" type="submit" id="fg-go">Send the code</Btn></span>
          </form>
        ) : (
          <form method="post" action="/api/reset">
            {/* the address travels in the form, so the member never retypes it */}
            <input type="hidden" name="email" value={at} />

            <label htmlFor="fg-code">The code</label>
            <input id="fg-code" name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required
              autoComplete="one-time-code" placeholder="000000" className="fg-code" />

            <label htmlFor="fg-pass">A new password</label>
            <input id="fg-pass" name="password" type="password" autoComplete="new-password"
              minLength={10} required />
            {/* ⛔ THE RULE UNDER THE FIELD IT GOVERNS — Refero `9ac3167f`. And it
                is ONE rule, because length is the only one that reliably helps
                and a list of character classes is theatre. */}
            <span className="fg-rule">At least ten characters. Nothing else is required of it.</span>

            {no && (
              <i>
                {no === "short" ? "A password of at least ten characters."
                  : no === "slow" ? `Too many tries. Wait ${Math.round(CAPS.reset.windowMs / 60_000)} minutes and use a fresh code.`
                  : "That code is wrong, or it has already been used, or it has expired. Ask for another below."}
              </i>
            )}

            <span className="en-go"><Btn tone="brand" type="submit" id="fg-set">Set it and sign out everywhere</Btn></span>
          </form>
        )}

        {/* ⛔ THE RESEND AT THE FOOT, OUT OF THE WAY OF THE ACT — Refero
            `9ac3167f`, and the second half of Wealthsimple's pattern: the act
            changes rather than disappearing. */}
        {sent && (
          <form method="post" action="/api/forgot" className="fg-again">
            <input type="hidden" name="email" value={at} />
            <span>No code? Check the spam folder, then</span>
            <Btn type="submit" size="sm" id="fg-again">send it again</Btn>
          </form>
        )}

        <span className="en-note">
          A reset ends every session on the account, including one somebody else
          is holding. <Link href="/welcome">What Pantara is</Link>.
        </span>
      </div>
    </Shell>
  );
}
