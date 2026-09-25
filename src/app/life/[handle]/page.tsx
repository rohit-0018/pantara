import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { TwoCards } from "@/components/TwoCards";
import { lifeProfile, INTENT_BY_ID } from "@/lib/life";
import { KeyLine } from "@/components/Follow";
import { keyInfoFor } from "@/lib/social";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, Money, DomainMark } from "@/components/prim";
import { LifeCard } from "@/components/LifeCard";
import { Halves } from "@/components/Halves";
import { Attachments } from "@/components/Attachments";
import { attachmentsOn, mayOpen } from "@/lib/attach";
import { SpringNum, Dial, StackBar } from "@/components/draw";
import { Avatar } from "@/components/Picture";
import { MEMBER_BY_HANDLE, BRICKS, ACTIVE } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrateStanding } from "@/lib/db/standing";
import { hydrate } from "@/lib/db/members";
import { trustOf } from "@/lib/trust";
import { standingOf } from "@/lib/standing";
import { mutuals, neighbours, other } from "@/lib/network";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { CAPITAL_BAND_LABEL, ASSET_LABEL } from "@/lib/types";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { gbp, totalGbp } from "@/lib/fmt";
import { roomMeta } from "@/lib/surfaces";
import { past } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

/* ⛔ ROUND 20 · W1 · THIS ROOM HAD NO NAME. Driven before: every dynamic route
   in the tree served `<title>Pantara</title>`, so four open projects were four
   identical browser tabs and the member with the most work in the record is in
   seventeen. `lib/surfaces.ts`'s `roomMeta` puts what it IS first and where it
   lives second — a tab strip of seventeen "Pantara · …" truncates to seventeen
   copies of one word. */
export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return roomMeta(MEMBER_BY_HANDLE[decodeURIComponent(handle)]?.name, "life");
}


export const dynamic = "force-dynamic";

/* ⛔ ROUND 38 · N2 · a list on this page ended at a number somebody typed; the
   rung and its total sit with the list. */
export default async function LifePage(
  { params, searchParams }: { params: Promise<{ handle: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> },
) {
  const sp = await searchParams;
  const { handle } = await params;
  /* ⛔ ROUND 40 · N1 · `hydrate()` WAS CALLED FIVE LINES BELOW THIS GUARD.
     *`MEMBER_BY_HANDLE` is the fixture map until it is filled from the table, so
     a member who joined at the front door is NOT in it on a cold process — and
     this route answered* **"NOT IN THE RECORD · Nothing answers to that
     address"** *for their own Life card.* ⛑ **IT LOOKED INTERMITTENT AND WAS
     NOT:** *any earlier request in the same bundle warms the map, so it renders
     perfectly until the route recompiles — which is why driving it twice in one
     session is the only way to see it.* **`members.ts`'s own header says the
     cache is per bundle and a route handler and a page are two copies.** */
  await hydrate();
  const m = MEMBER_BY_HANDLE[handle];
  if (!m) notFound();
  const hue = SURFACE_HUE.life;
  /* ⛔ ROUND 26 · K2 · "THIS IS YOU" WAS A CLAIM ABOUT THE PROTAGONIST. *So
     `ines`'s Life page said it to every reader, nobody could see their own, and
     the mutuals strip counted her connections into somebody else's profile.* */
  /* ⛔ hydrated above the guard — `ROUND 40 · N1`. */
  /* ⛔ ROUND 28 · L3 · THE STANDING EVENTS A MEMBER CAUSED. *Step ⑤: without
     it an act writes a row and every figure on this page is unchanged.* */
  await hydrateStanding();
  const you = await youAre();
  const isMe = handle === you;
  const s = standingOf(handle);
  const shared = isMe ? [] : mutuals(you, handle);

  /* ⛔ ROUND THREE · THE PRIVACY FIX I CLAIMED IN ROUND TWO DID NOT HOLD, AND
     I VERIFIED THAT MYSELF WITH `curl` BEFORE CHANGING ANYTHING.

     Round two moved the readability test into `LifeCard` and the commit said
     "a field the viewer does not clear is never serialised". `LifeCard` carries
     `"use client"`. Every prop a client component receives is written into the
     RSC Flight payload whether it is rendered or not — so
     `curl /life/finn | grep Estonian` returns a hit, and the whole
     `fieldVisibility` map sits beside it. Twenty-eight of twenty-eight member
     pages. My round-two verification grepped the RENDERED TEXT and missed the
     payload underneath it, which is the same class of mistake as measuring the
     first copy of a string and calling the rest absent.

     ⛔ A GATE THAT RUNS AFTER THE DATA HAS CROSSED THE BOUNDARY IS NOT A GATE.
     The redaction happens here, on the server, and a withheld field crosses as
     `null`. The LEVEL still crosses, because the interface says "open inside
     one room" out loud and that sentence is the honest part. The value does
     not.

     The rule is `LifeCard`'s own, moved rather than rewritten: yours, or
     derived from the record, or open, or scoped to mutuals and you have one. */
  const mutualCount = shared.length;
  const vis = (m.personal?.fieldVisibility ?? {}) as Record<string, string>;
  const canRead = (key: string) => {
    if (isMe) return true;
    const level = vis[key] ?? "private";
    return level === "open" || (level === "mutuals" && mutualCount > 0);
  };
  /* what actually crosses the boundary, per field */
  const p0 = m.personal;
  const safe = p0 && {
    hobbies: canRead("hobbies") ? p0.hobbies : null,
    interests: canRead("interests") ? p0.interests : null,
    causes: canRead("causes") ? p0.causes : null,
    nationality: canRead("nationality") ? p0.nationality : null,
    age: canRead("age") ? p0.age : null,
    industry: canRead("industry") ? p0.industry : null,
  };
  /* the distinct PEOPLE, and the true total separately from the list we show —
     the card was printing the length of a list capped at twelve as if it were
     the count, while keyInfoFor printed the number of EDGES (36) under the same
     label */
  const workedAll = [...new Set(neighbours(handle).map((e) => other(e, handle)))];
  const openWorked = past(sp.worked, 12, workedAll.length);
  const workedWith = workedAll.slice(0, openWorked.cap);
  /* ⛔ ROUND 40 · N1 · THIS WAS `BRICKS.filter(b => b.domain === "IT").slice(0, 3)`.
     *The first three introduction jobs in the whole record, drawn on EVERY
     member's Life card as that member's business.* **Driven 2026-09-25 on an
     account thirty seconds old: three priced introductions, £900 among them,
     each with a consent line — none of them his, and the block names nobody, so
     a detector looking for a seeded member's name would never have fired.**
     ⛑ **The round's one distinction: the test is not who made it, it is whose
     record it is read from.** *These are read from this member's record now —
     the introductions they issued or are holding.* */
  const introBricks = BRICKS.filter((b) => b.domain === "IT" && (b.issuer === handle || b.holder === handle)).slice(0, 3);
  const lp = lifeProfile(handle);
  const lifeAttach = attachmentsOn("member", handle, "life").map((a) => ({ a, ...mayOpen(a, you) }));

  return (
    <Shell title={isMe ? "Pantara Life" : `${m.name} · personal`} sub="declared, not confirmed" hue={hue} wide>
      <div style={{ display: "grid", gap: 28, paddingTop: 6 }}>

        {/* ⛔ ROUND 10 · §AI1 · THE SAME OBJECT ON THE OTHER HALF. A split that
            is only visible from one side is a one-way door, and the complaint
            was about not being able to FIND the halves — which is as true
            coming back as going. `components/Halves.tsx`. */}
        <Halves handle={handle} here="life" name={m.name}
          workFigure={String(BRICKS.filter((b) => b.holder === handle && (b.state === "verified" || b.state === "settled")).length)}
          workLabel="confirmed deliveries"
          lifeFigure={String(lp ? lp.wants.length + lp.offers.length : 0)}
          lifeLabel="open to" />

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ display: "grid", gap: 14, maxWidth: 600 }}>
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <Avatar handle={handle} size={54} title />
                <div style={{ display: "grid", gap: 3 }}>
                  <h1 className="display" style={{ fontSize: "clamp(24px, 3.6vw, 44px)" }}>{m.name}</h1>
                  <span className="fig" style={{ fontSize: 13, color: "var(--room-ink-2)" }}>@{handle}</span>
                </div>
              </div>
              <p style={{ fontSize: 15, color: "var(--room-ink-2)", lineHeight: 1.5 }}>
                Two cards you write, and a third assembled from the record that you cannot touch.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Btn href={`/record/${handle}`} tone="ghost">The card you cannot write</Btn>
                <Btn href="/life" tone="brand">The matching place</Btn>
              </div>
            </div>
            <div style={{ display: "grid", gap: 10, justifyItems: "end" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 9, padding: "10px 16px", borderRadius: "var(--r-pill)", background: "rgba(255,255,255,.6)", fontSize: 13, fontWeight: 650 }}>
                <span style={{ width: 3, height: 13, borderRadius: 2, background: hue.solid }} />
                Declared · nobody checked this
              </span>
              <span style={{ fontSize: 13, color: "var(--room-ink-2)", maxWidth: "28ch", textAlign: "right", lineHeight: 1.4 }}>
                A declared value never contributes to standing.
              </span>
            </div>
          </div>
        </Room>

        <section style={{ display: "grid", gap: 10 }}>
          <KeyLine figures={keyInfoFor(handle)} />
        </section>

        {/* L1 · two cards, both free to write and both free to change. */}
        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} sub="Both free, and always will be. Operator opens the place they get used.">
            Your two cards
          </H>
          <TwoCards handle={handle} mine={isMe} seed={{
            general: {
              headline: m.bio,
              /* ⛔ ROUND 40 · N4 · THIS RENDERED `Person in .` — A FULL STOP
                 WITH NOTHING BEFORE IT.
                 *The eight questions at the door never ask for a location and
                 the column defaults to empty, so every member who joined for
                 real read that sentence on their own card.* ⛑ **The clause is
                 dropped when there is nothing to put in it**, rather than the
                 field being invented or the sentence being padded. ⚑ *`BRIEF-40`
                 says this was the ONLY instance of its class the walk found —
                 it is fixed here and not generalised into a sweep.* */
              about: [
                `${m.kind === "person" ? "Person" : "Organisation"}${m.location.trim() ? ` in ${m.location.trim()}` : ""}.`,
                lp ? `Confirmed work in ${lp.fields.length} ${lp.fields.length === 1 ? "field" : "fields"}.` : "",
              ].filter(Boolean).join(" "),
              open: lp ? lp.offers.map((o) => INTENT_BY_ID[o].offer).join(", ") : "",
            },
            /* ⛔ AND `TwoCards` HAD NO GATE AT ALL — not a leaky one, none. It
               read `m.personal` directly, so on `/life/finn` "OUTSIDE WORK ·
               bread, amateur radio" sat at y=667 and "Hobbies · Not readable by
               you — it is open inside one room" at y=882, both in one
               viewport, on eighteen of twenty-eight member pages. */
            life: {
              line: lp?.line ?? "",
              hobbies: safe?.hobbies?.join(", ") ?? "",
              causes: safe?.causes?.join(", ") ?? "",
              place: m.location,
            },
          }} />
        </section>


        {m.personal ? (
          <LifeCard
            handle={handle} isMe={isMe}
            personal={{
              hobbies: safe!.hobbies, interests: safe!.interests, causes: safe!.causes,
              nationality: safe!.nationality, age: safe!.age, industry: safe!.industry,
              fieldVisibility: m.personal.fieldVisibility,
              bars: {
                minRungs: m.personal.bars.minRungs,
                minStanding: m.personal.bars.minStanding,
                capital: m.personal.bars.capital.map((c) => CAPITAL_BAND_LABEL[c]),
                entityKind: m.personal.bars.entityKind,
                domains: m.personal.bars.domains.map((d) => DOMAIN_BY_ID[d].name),
              },
            }}
            consent={{
              introduce: m.consent.mayIntroduce, price: m.consent.introductionPrice,
              tag: m.consent.mayTagIntoWork, name: m.consent.mayNameOnVenture, reference: m.consent.mayListAsReference,
              contact: m.consent.contactable,
            }}
            workedWith={workedWith.map((h) => ({ handle: h, name: MEMBER_BY_HANDLE[h]?.name ?? h }))}
            workedWithTotal={workedAll.length}
            mutualNames={shared.map((h) => ({ handle: h, name: MEMBER_BY_HANDLE[h]?.name ?? h }))}
            mutualCount={shared.length}
            /* ⛔ ROUND 28 · L4 · THE PERSONAL BAR IS AGAINST THE TRUST SCORE TOO, AND
                ITS SEEDED POOL MOVED IN THE SAME ACT. *`seed.ts:77`'s
                `[0, 0, 0, 40, 55, 65, 72]` is now `[0, 0, 0, 28, 30, 39, 48]` —
                the derivation is above `SOCIETIES` in that file.* **`minRungs`
                is still the standing's own delivery count, which is a different
                question and is labelled as one.** */
            clearing={ACTIVE.filter((x) => trustOf(x.handle).score >= m.personal!.bars.minStanding && standingOf(x.handle).delivered >= m.personal!.bars.minRungs).length}
          />
        ) : (
          <Panel>
            <Empty title={`${m.name} has not written one`} hue={hue}>
              You write this one. Nothing on it is derived.
            </Empty>
          </Panel>
        )}

        {/* ⛔ ROUND 10 · §AK1 · THE LIFE HALF'S OWN ATTACHMENTS, AND THEY ARE A
            DIFFERENT KIND OF THING FROM THE WORK HALF'S. His example is exactly
            right: *"Pantara Life: proof you are an art investor, or whatever
            the claim is."* A work attachment is evidence about a DELIVERY and
            sits under a wall of confirmed rows that outrank it. A life
            attachment is evidence about a PERSON and there is nothing on this
            page that outranks it — which is why this half's defaults are
            tighter, and why not one of them is seeded `open`. */}
        {lifeAttach.length > 0 && (
          <section style={{ display: "grid", gap: 14 }}>
            <H level={2}>Attached to this card</H>
            <Attachments mine={isMe} rows={lifeAttach}
              note="Nothing here touches standing. A valuation, a membership, a result somebody else published — evidence about a person rather than about a delivery." />
          </section>
        )}

        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} >
            Introductions are priced work
          </H>
          {/* ⛒ AND WITH NONE OF THEIR OWN IT SAYS SO AND OFFERS THE ONE THING
              THAT WOULD START IT — `N1`'s END for a surface he did not rule on.
              *The adidas empty bag, opened 2026-09-25: the emptiness is the
              statement, one control, and nothing borrowed to fill the space.* */}
          {introBricks.length === 0 ? (
            <Panel hue={hue}>
              <div style={{ display: "grid", gap: 9 }}>
                <Label tone={hue.deep}>{isMe ? "You have not been asked for one" : "None on this card"}</Label>
                <span style={{ fontSize: 13, lineHeight: 1.5, maxWidth: "58ch" }}>
                  {isMe
                    ? "An introduction is a job like any other: somebody asks for one, names a price, and you decide. None has been asked of you yet, and nothing here is placed by paying for it."
                    : "Nobody has asked this member for an introduction yet."}
                </span>
                {isMe && <div><Btn size="sm" href="/market/open" tone="brand">Find work</Btn></div>}
              </div>
            </Panel>
          ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
            {introBricks.map((b) => (
              <Link key={b.code} href={`/brick/${b.code}`}>
                <div className="hoverable" style={{ padding: 18, borderRadius: "var(--r-card)", background: DOMAIN_HUE.IT.room, color: DOMAIN_HUE.IT.deep, display: "grid", gap: 10, height: "100%", alignContent: "start" }}>
                  <DomainMark id="IT" size={28} />
                  <span style={{ fontSize: 15, fontWeight: 650, lineHeight: 1.3 }}>{b.title}</span>
                  <Money gbp={totalGbp(b.consideration)} size={20} />
                  <span style={{ fontSize: 11.5, color: "var(--room-ink-2)", lineHeight: 1.4 }}>
                    Consented in a row written before the introduction existed.
                  </span>
                </div>
              </Link>
            ))}
            <Panel hue={hue}>
              <div style={{ display: "grid", gap: 9 }}>
                <Label tone={hue.deep}>Where an accepted introduction goes</Label>
                <span style={{ fontSize: 13, lineHeight: 1.5 }}>
                  Into a conversation, then a call.
                </span>
                <Btn size="sm" href="/inbox">Open the Inbox</Btn>
              </div>
            </Panel>
          </div>
          )}
        </section>

        <Panel tone="sunk">
          <div style={{ display: "grid", gap: 12 }}>
            <Label>What this card refuses to be</Label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 12 }}>
              {[
                ["No follower leaderboard", "Nothing here is ranked by attention."],
                ["No ranking people by personal fields", "A declared interest is not a score."],
                ["No paid placement in introductions", "You cannot buy your way into somebody's inbox."],
                ["No mirroring somebody's positions", "What another member holds is theirs to disclose."],
              ].map(([t, d]) => (
                <div key={t} style={{ display: "grid", gap: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 650 }}>{t}</span>
                  <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.45 }}>{d}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>
    </Shell>
  );
}
