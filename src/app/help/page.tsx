/* ─── ROUND 27 · K4 · A WAY TO REACH A HUMAN ───────────────────────────────

   > # ⛔ **THE ROW NAMES THE PLACE THIS IS MISSING FROM, AND IT IS THE WORST ONE: "a member who is stuck on money has a door out of the money surface — today the one screen where money can be visibly wrong offers no way to reach anybody."**

   ⛔ **AND IT DOES NOT INVENT A SUPPORT DESK.** *There is no ticket table, no
   inbox for it to land in and nobody staffing one — `lib/db/mail.ts` cannot
   even send an email.* **A form that swallows a message into a table nobody
   reads is worse than no form**, and this product has already learned that
   twice: `ROUND-15`'s dismissal control that stored nothing, and round 11's
   *"`Book a call` writes a row nobody can open."*

   ⚑ **SO IT DOES THE TWO THINGS IT HONESTLY CAN.** *It says what a member can
   check themselves, with a door to each — because most of what looks like a
   money fault on this platform is a state the product can already explain — and
   it names the address, once, as the only way through to a person.*

   ⛔ **THE ADDRESS IS AN ENVIRONMENT VARIABLE AND IT IS NOT SET.** *Same shape
   as the mail provider and the payments partner, and for the same reason: a
   support address is a commitment somebody has to answer, and the builder does
   not make it.*                                                            */
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { H, Label, Panel, Btn, Refusal } from "@/components/prim";
import { supportAddress } from "@/lib/promises-contact";
import { wayTo } from "@/lib/way";
import { viewer } from "@/lib/db/session";

export const metadata = pageMeta("help");
export const dynamic = "force-dynamic";

/* ⛔ WHAT A MEMBER CAN ANSWER THEMSELVES, AND WHERE. *Every one of these is a
   real surface that states the thing a stuck member is usually asking about.* */
const FIRST = [
  { q: "Money that has not arrived", a: "No payments partner is connected, so nothing can be paid out yet. Every ask you have made is on your money page with the reason it was refused.", href: "/money", go: "Your money" },
  { q: "A job you disagree about", a: "A disputed job carries three endings and the money moves when both of you say the same thing. Nobody at Pantara decides it.", href: "/work", go: "Your work" },
  { q: "You cannot get in", a: "A six-digit code goes to the address on the account, and setting a new password signs out every device.", href: "/forgot", go: "Reset it" },
  { q: "What this platform holds about you", a: "Every answer you gave at the door is on your own record, under the field it became.", href: "/promises?d=held", go: "What we hold" },
];

export default async function Help() {
  /* ⛔ ROUND 32 · P1 · THIS PAGE IS PUBLIC, SO THERE MAY BE NOBODY. *A member
     goes straight to the place; a stranger goes to the door carrying it.*
     `lib/way.ts` is the one home for the decision. */
  const signedIn = !!(await viewer());
  const to = supportAddress();
  return (
    <Shell title="Reaching a person" sub="Pantara">
      <div className="pr-help">
        <H level={1}>Something is wrong</H>
        <p>
          Most of what looks like a fault on this platform is a state it can already explain, and the
          four below are the ones that come up. If none of them is it, the address at the bottom
          reaches a person.
        </p>

        <div className="pr-first">
          {FIRST.map((f) => (
            <Panel key={f.href}>
              <div style={{ display: "grid", gap: 8 }}>
                <Label>{f.q}</Label>
                <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--color-ink-2)" }}>{f.a}</span>
                <Btn href={wayTo(f.href, signedIn)} size="sm">{f.go}</Btn>
              </div>
            </Panel>
          ))}
        </div>

        {/* ⛔ AND THE ONE WAY THROUGH, OR THE HONEST ABSENCE OF IT. */}
        {to ? (
          <Panel>
            <div style={{ display: "grid", gap: 8 }}>
              <Label>A person</Label>
              <span style={{ fontSize: 13, lineHeight: 1.55 }}>
                Write to <b className="fig">{to}</b>. Say which job or which figure, because the record is
                what anybody answering will read.
              </span>
            </div>
          </Panel>
        ) : (
          <Refusal label="There is no support address on this install yet">
            {/* ⛔ ROUND 38 · N5 · IT NAMED THE ENVIRONMENT VARIABLE. *The
                sentence is unchanged in what it PROMISES — that an address is a
                commitment somebody answers — and no longer tells a member the
                name of a thing only an operator can set.* */}
            A support address is a commitment somebody has to answer, so it is set rather than
            invented, and on this install it has not been set yet. Until it is, nothing on this page
            can reach a person, and saying so is better than a form that swallows a message into a
            table nobody reads.
          </Refusal>
        )}
      </div>
    </Shell>
  );
}
