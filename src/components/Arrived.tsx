import Link from "next/link";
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

        <Panel>
          <div style={{ display: "grid", gap: 9 }}>
            <Label>What the record holds beyond that</Label>
            <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--color-ink-2)" }}>
              Nothing yet.{" "}
              <b style={{ fontWeight: 700 }}>Nobody has ticked anything{isYou ? " of yours" : ""}</b> — on this platform a
              record is written by the people you finish work with, so it starts empty and stays honest.
              {isYou ? " Take a job or post an ask, and the first row here will be somebody else's word for it." : ""}
            </span>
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
