import Link from "next/link";
import { ActBtn } from "./ActBtn";
import { declareARegistration } from "@/server/acts/declareARegistration";
import { declared, confirmed, NOT_CONFIRMED, YOUR_OWN } from "@/lib/registrations";
import { Shell } from "./Shell";
import { Avatar } from "./Picture";
import { Label, Panel, Btn, Chip } from "./prim";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import type { NamedIn } from "@/lib/db/mentions";
import { CAPITAL_BAND_LABEL, type Member } from "@/lib/types";
import { fromConsent } from "@/lib/answers";
import { ASKED } from "@/lib/asked";
import { ProfileEdit } from "./ProfileEdit";
import { date } from "@/lib/fmt";
import { standingOf } from "@/lib/standing";
import { TrustScore } from "./Trust";
import { trustOf } from "@/lib/trust";

/* ─── ROUND 22 · E1 + E2 · THE RECORD OF A MEMBER WHO JUST WALKED IN ────────

   ⛔ **`E2` STATES THE FAULT THIS EXISTS TO STOP: "a member created by `E1` 404s
   on their own profile."** *`record/[handle]/page.tsx` reads `MEMBER_BY_HANDLE`,
   built at module load from the GENERATED record.* **`lib/db/members.ts` tops
   that map up from the table; this is the page the member lands on.**

   ⛔ **AND IT DRAWS WHAT THEY ANSWERED, WHICH IS `E2`'s OWN CHECKER: "open the
   profile; assert all eight are there."** *Every answer the door took is on this
   page, under the name of the field it became — because "moved to the profile"
   is a claim about a correspondence and this is where a person checks it.*

   ⚑ **WHAT IT REFUSES TO DRAW: the standing band, the wall, the ledger, the
   repeat discount.** *`ROUND-3 §6` killed exactly that on `/record/greta` — a
   formula run over nothing. **An empty record here is not a gap, it is the
   product working**: on this platform a record is written by the people you
   finish work with.*

   *Source: refero flow `799` step 17 — the funnel ends on the member's own
   profile, in a limited state, saying what is not finished yet.*           */
export function Arrived({ m, isYou, named = [] }: {
  m: Member; isYou: boolean;
  /** ⛔ ROUND 25 · J3 · THE PUBLIC POSTS THAT NAME THEM. *`D6` built this panel
   *  on the generated branch only, which was invisible while every member was
   *  seeded — and it is the first thing a real member would look for.* */
  named?: NamedIn[];
}) {
  /* ⛔ ROUND 28 · L3 · the member's own standing, from the log the acts write. */
  const st = standingOf(m.handle);
  const seen = fromConsent(m.consent);
  const said: { k: string; v: React.ReactNode }[] = [
    { k: "Handle", v: <span className="fig">@{m.handle}</span> },
    { k: "Person or company", v: m.kind === "organisation" ? "A company" : "A person" },
    {
      k: "Fields", v: m.domains.length
        ? <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
            {m.domains.map((d) => <Chip key={d} hue={DOMAIN_HUE[d]}>{DOMAIN_BY_ID[d]?.name ?? d}</Chip>)}
          </span>
        : "None declared",
    },
    { k: "Capital behind you", v: CAPITAL_BAND_LABEL[m.capital] },
    { k: "Who sees your record", v: seen.record || "Only me" },
    { k: "Who sees your card", v: seen.card || "Only me" },
    { k: "Who may contact you", v: seen.contact || "Nobody" },
    { k: "Joined", v: date(m.joinedAt) },
  ];

  return (
    <Shell title={`@${m.handle}`} hue={SURFACE_HUE.record}>
      <div style={{ display: "grid", gap: 18, paddingTop: 6, maxWidth: 720 }}>
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <Avatar handle={m.handle} size={56} />
          <div style={{ display: "grid", gap: 4 }}>
            <span className="display" style={{ fontSize: 32 }}>{m.name}</span>
            <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
              {isYou ? "This is you. The row exists and it is yours." : "A member who joined at the door."}
            </span>
          </div>
        </div>

        {/* ─── ⛔ ROUND 28 · L4 · AND A STRANGER CAN READ WHAT THIS ACCOUNT IS WORTH ──
            > **The row: "a fresh member reads `0` with a sentence saying what
            > would move it."** *This is the surface a fresh member HAS — the
            > full record page is the generated branch — so the sentence has to
            > be here or it is nowhere.*
            ⛔ **AND IT READS `0` WITHOUT ANYTHING BEING SUBTRACTED TO MAKE IT
            SO.** *`joinPantara.ts:101` writes kind, domains, capital, consent
            and joined_at; the address is unproven until the code is entered; and
            the profile component counts only facts the door does not ask.*
            **Four components at zero is four true statements, not a penalty.** */}
        <TrustScore t={trustOf(m.handle)} name={m.name} isYou={isYou} />

        {/* ─── ⛔ ROUND 39 · N2 · A DECLARED REGISTRATION, ON THE RECORD A REAL
            ACCOUNT ACTUALLY HAS ──────────────────────────────────────────────

            > **HIS RULING, 2026-09-25:** *"a declared number gets recorded but
            > opens nothing until confirmed"* — ***"somebody else must confirm
            > it."***

            ⛔ **DRIVING FOUND THAT THE CHIP AND THE ACT WERE ON THE WRONG
            SURFACE.** *They went onto `/record/[handle]`'s hero first — which is
            this file's own header's point: **the full record page is the
            GENERATED branch**, and a member who walked in through the door
            never reaches it.* **So the control existed and no real account
            could see it**, which is the same fault this row is fixing one level
            up: an instruction pointing at something nobody can do.

            REFERENCE · **DoorDash "Profile badges"**
            `refero.design/pages/d7c5c752-9d6b-4b2f-b811-44205818b867`
            *(image opened 2026-09-25)* — **the unearned card keeps its shape
            and its slot and is rendered entirely at a reduced weight, criteria
            included.** ⛑ *So the number is printed, plainly, in the muted ink,
            with what would confirm it legible underneath — never hidden.*

            ⛒ **IT SITS DIRECTLY UNDER THE TRUST FIGURE, WHICH IS THE FIGURE IT
            DOES NOT MOVE.** *`ROUND-16`: the primary action sits with the fact
            that motivates it.* */}
        <Panel pad={false}>
          <div style={{ padding: "16px 18px", display: "grid", gap: 9 }}>
            <Label>{isYou ? "Registrations you have declared" : "Registrations they have declared"}</Label>
            {declared(m).length === 0 ? (
              <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                {isYou
                  ? "None. If you work in a field the law licenses, put your registration number here — it is kept and shown, and it opens nothing until somebody other than you has checked it."
                  : "None on this record."}
              </span>
            ) : (
              <div style={{ display: "grid", gap: 7 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {declared(m).map((c) => (
                    <span key={c.number} className="fig" data-registration={c.confirmedAt === null ? "claimed" : "confirmed"}
                      style={{ fontSize: 13, fontWeight: 700, color: c.confirmedAt === null ? "var(--color-ink-3)" : "var(--color-ink)" }}>
                      {c.number}
                    </span>
                  ))}
                </div>
                {confirmed(m).length === 0 && (
                  <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                    <b style={{ fontWeight: 700 }}>{NOT_CONFIRMED.mark}</b> · {isYou ? YOUR_OWN.says : NOT_CONFIRMED.says} {NOT_CONFIRMED.clears}
                  </span>
                )}
              </div>
            )}
            {isYou && (
              <div style={{ display: "flex" }}>
                <ActBtn label={declared(m).length ? "Declare another registration" : "Declare a registration"} kind="asks" size="sm"
                  act={declareARegistration}
                  ask="The registration number as the register issued it — “SRA 123456”. It is kept on your record and shown as your own claim. It opens nothing until somebody other than you has checked it against the register."
                  placeholder="Registration number"
                  done="On your record — and nobody has checked it yet" />
              </div>
            )}
          </div>
        </Panel>

        {/* ⛔ EVERY ANSWER, UNDER THE FIELD IT BECAME. `E2`'s checker reads this
            panel, and so does the member. */}
        <Panel pad={false}>
          <div style={{ padding: "16px 18px 6px" }}>
            <Label>{isYou ? "What you told us at the door" : "What they told us at the door"}</Label>
          </div>
          <div style={{ display: "grid", paddingBottom: 8 }}>
            {said.map((r) => (
              <div key={r.k} className="prow">
                <span>{r.k}</span>
                <span style={{ fontSize: 13, color: "var(--color-ink)" }}>{r.v}</span>
              </div>
            ))}
          </div>
        </Panel>

        {/* ⛔ ROUND 22 · E3 · WHAT WAS DECIDED FOR THEM, AND IT IS ON THE PAGE.
            *Six of nine consent fields were never asked and all nine are read.*
            **A default nobody was shown is silence pretending to be an answer**
            — so every defaulted field is drawn here with the answer it holds,
            and the ones that are asked later say when. `lib/asked.ts` is the
            ruling and `npm run asked` checks nothing the product reads is
            missing from it. */}
        <Panel>
          <div style={{ display: "grid", gap: 10 }}>
            <Label>Decided for {isYou ? "you" : "them"}, until {isYou ? "you" : "they"} say otherwise</Label>
            {ASKED.filter((a) => a.when === "default").map((a) => (
              <div key={a.path} className="prow" style={{ padding: 0, borderTop: 0 }}>
                <span>{a.says}</span>
                <span style={{ fontSize: 13, color: "var(--color-ink)" }}>{a.where}</span>
              </div>
            ))}
            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
              Every one of those is the refusing answer. The other{" "}
              <b style={{ fontWeight: 700 }}>{ASKED.filter((a) => a.when === "in-product").length}</b>{" "}
              questions are asked in the product at the moment they first matter, rather than at a door nobody
              would finish.
            </span>
          </div>
        </Panel>

        {/* ─── ⛔ ROUND 28 · L3 · AND IT STOPS SAYING "NOTHING YET" THE MOMENT SOMETHING HAPPENS ──
            > # ⛔ **THIS PANEL SAID "Nobody has ticked anything of yours" UNCONDITIONALLY, AND `L3` IS THE ROUND THAT MAKES IT FALSE.**
            > *Driven: a member joined, took a real job, delivered it, the issuer
            > ticked it — and their own record went on saying nothing had
            > happened.* **His sentence is the whole point: "as they use their
            > account things will fall into place."**
            ⚑ **THE EMPTY STATE IS STILL THE HONEST ANSWER WHEN IT IS TRUE**, and
            `BRIEF-26`'s ruling stands: a fresh member seeing nothing is correct,
            not a gap to fill. *What is new is that it is now a CONDITION rather
            than a constant.* */}
        {/* ⚑ ROUND 28 · L4 · `id="accepted"` — where the trust figure's delivery
            component points. *One list, pointed at, rather than a second copy
            inside a disclosure; and `scripts/standing.mjs` reads these rows out
            of `innerText`, which a closed disclosure would have taken them out
            of.* */}
        <Panel>
          <div id="accepted" style={{ display: "grid", gap: 9, scrollMarginTop: 76 }}>
            <Label>What the record holds beyond that</Label>
            {st.events.length === 0 ? (
              <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--color-ink-2)" }}>
                Nothing yet.{" "}
                <b style={{ fontWeight: 700 }}>Nobody has ticked anything{isYou ? " of yours" : ""}</b> — on this platform a
                record is written by the people you finish work with, so it starts empty and stays honest.
                {isYou ? " Take a job or post an ask, and the first row here will be somebody else's word for it." : ""}
              </span>
            ) : (
              <>
                <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--color-ink-2)" }}>
                  <b style={{ fontWeight: 700 }}>{st.delivered}</b>{" "}
                  {st.delivered === 1 ? "delivery accepted" : "deliveries accepted"} by{" "}
                  <b style={{ fontWeight: 700 }}>{st.acceptedBy}</b>{" "}
                  {st.acceptedBy === 1 ? "counterparty" : "counterparties"}
                  {st.failed > 0 ? <>, and <b style={{ fontWeight: 700 }}>{st.failed}</b> that did not land</> : null}.
                  {" "}Standing <b className="fig" style={{ fontWeight: 700 }}>{st.score}</b>, between{" "}
                  <span className="fig">{st.lo}</span> and <span className="fig">{st.hi}</span> — the band is how sure the
                  record is, and it narrows as more people tick.
                </span>
                {/* ⛔ AND EVERY ROW NAMES THE JOB THAT MOVED IT. *The row's own
                    words: "a row that names which brick moved it."* */}
                <div style={{ display: "grid", gap: 6, marginTop: 2 }}>
                  {st.events.slice(-6).reverse().map((e) => (
                    <div key={e.id} style={{
                      display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 10, alignItems: "baseline",
                      paddingBottom: 6, borderBottom: "1px solid var(--color-line-2)",
                    }}>
                      <Link href={`/brick/${e.brick}`} className="fig"
                        style={{ fontSize: 13, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3 }}>
                        {e.brick}
                      </Link>
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                        {e.kind === "completion" ? "accepted by" : "did not land with"} @{e.counterparty}
                        {e.k > 1 ? ` · their ${e.k}${e.k === 2 ? "nd" : e.k === 3 ? "rd" : "th"} with you, worth ${e.weight.toFixed(2)}` : ""}
                      </span>
                      <span style={{ fontSize: 11.5, color: e.kind === "completion" ? "var(--color-verified-deep)" : "var(--color-disputed-deep)", fontWeight: 650 }}>
                        {e.kind === "completion" ? "accepted" : "failed"}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </Panel>

        {/* ⛔ ROUND 22 · E4 · AND THE ANSWER SHEET IS THE EDITOR. Every
            reference sends a member to a separate settings screen; this record
            already draws each answer as a labelled row, so the row becomes the
            control and there is no second screen to disagree with the first. */}
        {isYou && <ProfileEdit m={m} />}

        {/* ⛔ ROUND 25 · J3 · WHAT NAMES THEM, ON THEIR OWN RECORD. Public posts
            only — a post written into a room is readable by that room, and
            putting it on a page a stranger can open would publish it. The rule
            is `lib/db/mentions.ts`'s and is not restated here. */}
        {named.length > 0 && (
          <Panel>
            <div style={{ display: "grid", gap: 10 }}>
              <Label>Named in</Label>
              {named.map((n) => (
                <Link key={n.post} href="/wire" className="row-hover"
                  style={{ display: "grid", gap: 4, paddingBottom: 8, borderBottom: "1px solid var(--color-line-2)" }}>
                  <span style={{ fontSize: 13, color: "var(--color-ink)", lineHeight: 1.45 }}>{n.body}</span>
                  <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>@{n.author}</span>
                </Link>
              ))}
            </div>
          </Panel>
        )}

        {isYou && (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Btn href="/market" tone="brand">Find work</Btn>
            <Btn href="/wire">See what just happened</Btn>
          </div>
        )}
        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
          The sixty-five members already here were written by the platform, and they stay while it is being
          built. <Link href="/welcome" className="hoverable">What Pantara is</Link>.
        </span>
      </div>
    </Shell>
  );
}
