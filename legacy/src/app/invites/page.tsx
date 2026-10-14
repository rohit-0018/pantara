/* ─── ROUND 27 · K5 · THE THOUSAND, AS A NUMBER RATHER THAN A HOPE ─────────

   > # ⛔ **THE ROW: "the invite link is a real token that can be REVOKED and COUNTED, so 'the 1000' is a number the product knows rather than a hope."**
   > *A link forwarded to a thousand people is forwarded again by some of them.
   > Without a token, a thousand beta members is a sentence somebody said.*

   ⛔ **HOUSE ONLY, AND THE GATE IS `isHouse` RATHER THAN A ROUTE NOBODY LINKS
   TO.** *`G15`'s rule: no special path — one extra FIELD, never a route.* **The
   acts are guarded by their own `where` regardless, so this page being reachable
   would leak a list and not a capability** — which is still a leak, so it is
   gated.

   ⚑ **AND IT SHOWS THE LOCK'S OWN STATE FIRST.** *A roster of tokens on a door
   that is not locked is a list of keys to an open room, and a reader would draw
   exactly the wrong conclusion from a page that did not say so.*

   ⛔ **NO MOTION.** `STILL.md`.                                            */
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { HouseGate } from "@/components/HouseGate";
import { H, Label, Panel, Refusal } from "@/components/prim";
import { ActBtn } from "@/components/ActBtn";
import { makeInvite } from "@/server/acts/makeInvite";
import { revokeInvite } from "@/server/acts/revokeInvite";
import { roster, inviteOnly } from "@/lib/db/invites";
import { isHouse } from "@/lib/house";
import { youAre } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { SURFACE_HUE } from "@/lib/palette";
import { date } from "@/lib/fmt";
import { InviteLink } from "@/components/InviteLink";

export const metadata = pageMeta("premium");
export const dynamic = "force-dynamic";

export default async function Invites() {
  await hydrate();
  const you = await youAre();
  const hue = SURFACE_HUE.premium;

  if (!isHouse(you)) {
    return <HouseGate name="Invitations" hue={hue} tier="house"
      what="make and withdraw the links that let people in" preview="/premium"
      behind={[{ figure: "1", label: "token per cohort" }, { figure: "0", label: "accounts a withdrawn one makes" }]} />;
  }

  const rows = await roster();
  const made = rows.reduce((t, r) => t + r.used, 0);
  const allowed = rows.filter((r) => r.revokedAt === null).reduce((t, r) => t + r.cap, 0);
  const locked = inviteOnly();

  return (
    <Shell title="Invitations" sub="The house" hue={hue}>
      <div style={{ display: "grid", gap: 22, paddingTop: 6, maxWidth: 860 }}>
        {/* ⛔ THE LOCK'S OWN STATE FIRST — see the header. */}
        {!locked && (
          <Refusal label="The door is not locked, so a token is not required to join">
            {/* ⛔ ROUND 38 · N5 · THE VARIABLE'S NAME WAS PRINTED AT MEMBERS.
                *A member cannot set it, cannot find it and cannot act on it; the
                person who can already knows what it is called.* **What is true
                for the reader is that the door is open and these tokens are not
                the reason anybody gets in.** */}
            Anybody who reaches the funnel can make an account with or without one. Tokens are still
            counted, so this page is true either way — but it is a list of keys to an open room until
            somebody closes the door.
          </Refusal>
        )}

        <div style={{ display: "grid", gap: 6 }}>
          <H level={1}>{made} of {allowed}</H>
          <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
            accounts made against a token, out of what the live tokens allow. Every one of them is a row
            saying which token and when.
          </span>
        </div>

        <ActBtn label="Make an invitation" kind="asks" size="sm" tone="brand"
          act={makeInvite.bind(null, "a cohort")}
          ask="How many accounts it may make. Say a number — it becomes the cap, and the token stops at it whoever forwards it on."
          placeholder="50"
          done="Made" />

        {rows.length === 0 ? (
          <Panel><span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
            No token has been made. Until one is, nothing on this platform counts who came in through what.
          </span></Panel>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {rows.map((r) => {
              const dead = r.revokedAt !== null;
              const spent = !dead && r.used >= r.cap;
              return (
                <Panel key={r.code}>
                  <div style={{ display: "grid", gap: 9 }}>
                    <div style={{ display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
                      <span className="fig" style={{ fontSize: 15, fontWeight: 700 }}>{r.code}</span>
                      <Label tone={dead ? "var(--color-disputed-deep)" : spent ? "var(--color-delivered-deep)" : undefined}>
                        {dead ? "Withdrawn" : spent ? "Spent" : "Live"}
                      </Label>
                      <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>{r.note}</span>
                    </div>
                    <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
                      <b className="fig">{r.used}</b> of <b className="fig">{r.cap}</b> used · made {date(r.madeAt)}
                      {dead ? <> · withdrawn {date(r.revokedAt!)}</> : null}
                    </span>
                    {/* ⛔ ROUND 32 · P6 · A LINK, NOT A SENTENCE ABOUT A LINK.
                        *This read "The link is /onboarding?i=CODE" — a relative
                        path in a span. Nothing to press, nothing to copy, and
                        not a URL anybody could paste into a message.* */}
                    <InviteLink code={r.code} />
                    {!dead && (
                      <ActBtn label="Withdraw it" kind="decides" size="sm"
                        act={revokeInvite.bind(null, r.code)}
                        ask={`It stops here. The ${r.used} accounts it made keep their rows and nothing about them changes.`}
                        done="Withdrawn" />
                    )}
                  </div>
                </Panel>
              );
            })}
          </div>
        )}
      </div>
    </Shell>
  );
}
