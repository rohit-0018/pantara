import Link from "next/link";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Doorway } from "@/components/Doorway";
import { TheMeeting } from "@/components/TheMeeting";
import { H, Panel, Btn, Chip, Empty } from "@/components/prim";
import { Avatar } from "@/components/Picture";
import { Icon, type IconName } from "@/components/icons";
import { LifeSwipe } from "@/components/LifeSwipe";
import { mayReach } from "@/lib/reach";
import { INTENTS, intentSupply, INTENT_BY_ID, lifeProfile, matchesFor, reasonFor, type IntentId } from "@/lib/life";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrateStanding } from "@/lib/db/standing";
import { hydrate } from "@/lib/db/members";
import { standingOf } from "@/lib/standing";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { SURFACE_HUE } from "@/lib/palette";
import { PAID } from "@/lib/escalation";
import { past } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

export const metadata = pageMeta("life");

export const dynamic = "force-dynamic";

/* Each want its own mark. Five hearts said nothing about the difference between
   looking for a co-founder and looking for an investor. */
const INTENT_ICON: Record<IntentId, IconName> = {
  cofounder: "societies", mentor: "record", advise: "life", invest: "money",
  hire: "work", join: "offer", collaborate: "workroom", introduce: "network", learn: "consensus",
};

type SP = Record<string, string | string[] | undefined>;

/* L2 · THE TAB IS OPERATOR. The two profile cards are free and always will be —
   a person's own description of themselves is not a feature to sell. What
   Operator buys is the PLACE: the matching, which costs something to run and is
   worth something to be in. */
export default async function Life({ searchParams }: { searchParams: Promise<SP> }) {
  const supply = intentSupply();
  const totalSupply = Object.values(supply).reduce((t: number, n) => t + (n as number), 0);
  const sp = await searchParams;
  const want = (Array.isArray(sp.want) ? sp.want[0] : sp.want) as IntentId | undefined;
  /* The gate is real: the reader is on Standard and the place is Operator. A
     preview is offered anyway, labelled as one on every screen of it, because
     refusing to show somebody what they would be buying is a worse product than
     showing it honestly. Nothing here is actionable in preview. */
  const preview = (Array.isArray(sp.preview) ? sp.preview[0] : sp.preview) === "1";
  const hue = SURFACE_HUE.life;
  /* ⛔ ROUND 26 · K2 · WHOSE TIER, WHOSE MATCHES, WHOSE LISTING. *The gate on
     this tab is priced off a tier — and it was the protagonist's, so a standard
     member could be let through on somebody else's plan and an operator could
     be turned away on it. The 24 people below were matched to her, and the line
     "You are listed as wanting …" read her listing.* ⚑ **A fresh member is
     `standard` and meets the gate, which is the honest answer and is already
     written.** */
  await hydrate();
  /* ⛔ ROUND 28 · L3 · THE STANDING EVENTS A MEMBER CAUSED. *Step ⑤: without
     it an act writes a row and every figure on this page is unchanged.* */
  await hydrateStanding();
  const you = await youAre();
  const me = MEMBER_BY_HANDLE[you];
  const paid = PAID.includes((me?.tier ?? "standard") as never);
  const mine = lifeProfile(you);

  if (!paid && !preview) {
    return (
      <Shell title="Pantara Life" hue={hue} wide>
        <div style={{ display: "grid", gap: 26, paddingTop: 6 }}>
            {/* ⛔ ROUND 13 · VOICE.md §⑤② · "Find a person, not a job" IS THE
                DEFINITIONAL NEGATION, and it was the h1. The shape corrects a
                misconception nobody had so the product can name itself twice —
                and it is the largest type on the tab. The replacement is an
                imperative with the reader as its subject, and it can say
                something the negation could not: that the other side is
                already there, with the figure to prove it.
                ⛔ AND THE `fact` WENT FROM 27 WORDS TO 15. "The Market matches
                a brief to whoever can fill it. This matches two people to each
                other — what you are looking for against what somebody else is
                offering" is the schema again: subject `The Market`, verb
                `matches`, then the same clause twice in two directions. */}
            {/* ⛔ THREE CALLS TO ACTION ON A GATE IS NO CALL TO ACTION. "Open it
                with Operator", "Look at it first" and "Your two cards, free"
                gave a visitor three equal doors and the middle one is what
                almost everybody wants first. Two: look, or buy. The free cards
                are one click inside the preview, which is where somebody who
                has looked actually reaches for them. */}
          <Doorway
            eyebrow="Pantara Life"
            icon="life"
            hue={hue}
            job="Say who you need"
            fact={`The Market fills a job. This finds you a person — and ${totalSupply} of them are already looking back.`}
            actions={<>
              <Btn href="/life?preview=1" tone="brand">Look at it first</Btn>
              <Btn href="/premium" tone="ghost">Open it with Operator</Btn>
            </>}
            /* five identical hearts and no figure became five icons and a live
               count of who is actually offering the other side of each */
            ways={INTENTS.slice(0, 5).map((i) => ({
              href: "/premium", name: i.want, icon: INTENT_ICON[i.id],
              figure: String(supply[i.id] ?? 0),
              /* ⛔ ROUND 14 · S3 · "people offering it" five times in a row is
                 fifteen words saying one thing about the row, not five things
                 about five tiles. The door's own fact one line above already
                 names what the figures are — "99 of them are already looking
                 back" — so the tile keeps the noun and drops the verb. */
              label: supply[i.id] === 1 ? "person" : "people",
              accent: i.hue,
            }))}
            /* ⛔ 9V V-F3 · THE MEETING. The door's own sentence — "what you are
                looking for against what somebody else is offering" — is a
                picture of two columns and the lines between them, and the page
                drew five identical cards in a row. ⚑ It sits on the GATED door
                on purpose: this is the surface a visitor actually lands on, and
                the honest argument for paying is that the other side of your
                card is already there. */
            aside={<TheMeeting
              unanswered={(mine?.wants ?? []).filter((w) => (supply[INTENT_BY_ID[w].mirror] ?? 0) === 0).length}
              rows={[
                ...(mine?.wants ?? []).map((w) => {
                  const i = INTENT_BY_ID[w], m = INTENT_BY_ID[i.mirror];
                  return { id: `w-${w}`, dir: "want" as const, want: i.want, offer: m.offer, hue: i.hue, supply: supply[i.mirror] ?? 0 };
                }),
                ...(mine?.offers ?? []).map((o) => {
                  const i = INTENT_BY_ID[o], m = INTENT_BY_ID[i.mirror];
                  return { id: `o-${o}`, dir: "offer" as const, want: i.offer, offer: m.want, hue: i.hue, supply: supply[i.mirror] ?? 0 };
                }),
              ]}
            />}
          />

          <Panel>
            <div style={{ display: "grid", gap: 12, maxWidth: "70ch" }}>
              <H level={2} >What is free, and what is not</H>
              <div style={{ display: "grid", gap: 10 }}>
                <Line ok t="Both of your cards" d="The general one and the life one. Write them, change them, hide any field from anybody. This costs nothing and it never will — a person's own description of themselves is not a feature to sell." />
                <Line ok t="Being found" d="Somebody on Operator can match with you and ask for an introduction whether or not you pay." />
                <Line t="Doing the matching yourself" d="Seeing who fits what you are looking for, and asking. That is the place, and the place is Operator." />
              </div>
              <Btn href="/premium" tone="brand">What Operator covers</Btn>
            </div>
          </Panel>
        </div>
      </Shell>
    );
  }

  /* ⛔ ROUND 38 · N2 · the rung sits with the list it caps, because the list is
     computed before anything renders. */
  const matches = matchesFor(you, want);
  const open_matches = past(sp.matches, 24, matches.length);
  const rows = matches.slice(0, open_matches.cap).map((m) => {
    const p = lifeProfile(m.handle)!;
    const mem = MEMBER_BY_HANDLE[m.handle]!;
    const st = standingOf(m.handle);
    return {
      handle: m.handle,
      name: mem.name,
      place: p.place,
      line: p.line,
      reason: reasonFor(m),
      mutual: m.mutual,
      offers: p.offers.map((o) => ({ id: o, label: INTENT_BY_ID[o].offer, hue: INTENT_BY_ID[o].hue })),
      wants: p.wants.map((o) => ({ id: o, label: INTENT_BY_ID[o].want, hue: INTENT_BY_ID[o].hue })),
      fields: p.fields.map((f) => DOMAIN_BY_ID[f].name),
      via: m.via.slice(0, 3).map((h) => ({ handle: h, name: MEMBER_BY_HANDLE[h]?.name.split(" ")[0] ?? h })),
      direct: m.direct,
      confirmed: st?.delivered ?? 0,
      reach: mayReach(you, m.handle),
    };
  });

  return (
    <Shell title="Pantara Life" sub={`${rows.length} people fit`} hue={hue} wide>
      <div style={{ display: "grid", gap: 22, paddingTop: 6 }}>
        {!paid && (
          <div style={{
            display: "flex", justifyContent: "space-between", gap: 14, alignItems: "center", flexWrap: "wrap",
            padding: "12px 16px", borderRadius: "var(--r-card)", background: "var(--color-ink)", color: "var(--color-paper)",
          }}>
            <span style={{ display: "grid", gap: 2 }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>You are looking at a preview</span>
              <span style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>
                These are real matches against your real record. Asking for an introduction is the part Operator opens.
              </span>
            </span>
            <Btn href="/premium" tone="brand" size="sm">Open it</Btn>
          </div>
        )}

        {/* Delphi's register: warm, centred, human — deliberately not the
            Market's instrument. A place about people should not look like a
            ledger with different rows. */}
        <div style={{
          background: "var(--color-life-room, #f6efe6)", borderRadius: "var(--r-room)",
          padding: "clamp(24px, 4.4vw, 56px) clamp(20px, 3.4vw, 44px)",
          display: "grid", gap: 20, justifyItems: "center", textAlign: "center",
        }}>
          <span className="arrive" style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
            <span style={{ width: 26, height: 26, borderRadius: "var(--r-xs)", background: hue.solid, color: "#fff", display: "grid", placeItems: "center" }}>
              <Icon name="life" size={15} />
            </span>
            <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".17em", textTransform: "uppercase", color: "#7a6a55" }}>Pantara Life</span>
          </span>
          <h1 className="display arrive" style={{ fontSize: "clamp(32px, 5vw, 62px)", color: "#3a3026", textWrap: "balance", ["--delay" as string]: "50ms" }}>
            Who are you looking for?
          </h1>
          <p className="arrive" style={{ fontSize: 15, color: "#6b5c48", lineHeight: 1.45, maxWidth: "48ch", ["--delay" as string]: "90ms" }}>
            You say what you want and what you are open to. So does everybody else. A match is where
            one answers the other — and you get there through somebody you have both worked with.
          </p>

          <div className="arrive noscroll fade-x" data-scroller style={{ display: "flex", gap: 8, overflowX: "auto", maxWidth: "100%", paddingBottom: 4, paddingRight: 30, ["--delay" as string]: "130ms" }}>
            <Link href="/life" style={{ flex: "0 0 auto" }}>
              <span style={{
                display: "inline-flex", alignItems: "center", height: 36, padding: "0 15px", borderRadius: "var(--r-xs)",
                fontSize: 13, fontWeight: 650,
                background: !want ? "#3a3026" : "rgba(255,255,255,.66)", color: !want ? "#f6efe6" : "#6b5c48",
              }}>Anything</span>
            </Link>
            {INTENTS.map((i) => (
              <Link key={i.id} href={`/life?want=${i.id}`} title={i.blurb} style={{ flex: "0 0 auto" }}>
                <span style={{
                  display: "inline-flex", alignItems: "center", height: 36, padding: "0 15px", borderRadius: "var(--r-xs)",
                  fontSize: 13, fontWeight: 650,
                  background: want === i.id ? "#3a3026" : "rgba(255,255,255,.66)", color: want === i.id ? "#f6efe6" : "#6b5c48",
                }}>{i.want}</span>
              </Link>
            ))}
            <PastEnd shown={Math.min(open_matches.cap, matches.length)} total={matches.length}
              what="people who fit" past={open_matches} param="matches" href={`/life`} />
          </div>

          {mine && (
            <span className="arrive" style={{ fontSize: 13, color: "#7a6a55", ["--delay" as string]: "170ms" }}>
              You are listed as wanting {mine.wants.map((w) => INTENT_BY_ID[w].want.toLowerCase()).join(" and ")} ·{" "}
              <Link href={`/life/${you}`} style={{ textDecoration: "underline" }}>change it</Link>
            </span>
          )}
        </div>

        {rows.length === 0 ? (
          <Panel><Empty title="Nobody fits that yet" hue={hue}>
            A match needs somebody whose offer answers your want. Widen it, or change what you are looking for on your own card.
          </Empty></Panel>
        ) : (
          <LifeSwipe rows={rows} />
        )}
      </div>
    </Shell>
  );
}

function Line({ ok, t, d }: { ok?: boolean; t: string; d: string }) {
  return (
    <span style={{ display: "grid", gridTemplateColumns: "20px minmax(0,1fr)", gap: 11, alignItems: "start" }}>
      <span style={{
        width: 20, height: 20, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center", marginTop: 2,
        background: ok ? "var(--color-verified)" : "var(--color-brand)", color: "#fff",
      }}>
        {ok
          ? <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden><path d="M2.4 6.2l2.5 2.5L9.6 3.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          : <Icon name="premium" size={11} />}
      </span>
      <span style={{ display: "grid", gap: 3 }}>
        <span style={{ fontSize: 13, fontWeight: 700 }}>{t}</span>
        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>{d}</span>
      </span>
    </span>
  );
}
