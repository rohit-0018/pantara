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
import { SpringNum, Dial, StackBar } from "@/components/draw";
import { Avatar } from "@/components/Picture";
import { MEMBER_BY_HANDLE, ME, BRICKS, ACTIVE } from "@/lib/seed";
import { standingOf } from "@/lib/standing";
import { mutuals, neighbours, other } from "@/lib/network";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { CAPITAL_BAND_LABEL, ASSET_LABEL } from "@/lib/types";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { gbp, totalGbp } from "@/lib/fmt";

export const dynamic = "force-dynamic";

export default async function LifePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const m = MEMBER_BY_HANDLE[handle];
  if (!m) notFound();
  const hue = SURFACE_HUE.life;
  const isMe = handle === ME;
  const s = standingOf(handle);
  const shared = isMe ? [] : mutuals(ME, handle);
  /* the distinct PEOPLE, and the true total separately from the list we show —
     the card was printing the length of a list capped at twelve as if it were
     the count, while keyInfoFor printed the number of EDGES (36) under the same
     label */
  const workedAll = [...new Set(neighbours(handle).map((e) => other(e, handle)))];
  const workedWith = workedAll.slice(0, 12);
  const introBricks = BRICKS.filter((b) => b.domain === "IT").slice(0, 3);
  const lp = lifeProfile(handle);

  return (
    <Shell title={isMe ? "Pantara Life" : `${m.name} · personal`} sub="declared, not confirmed" hue={hue} wide>
      <div style={{ display: "grid", gap: 28, paddingTop: 6 }}>

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ display: "grid", gap: 14, maxWidth: 600 }}>
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <Avatar handle={handle} size={54} title />
                <div style={{ display: "grid", gap: 3 }}>
                  <h1 className="display" style={{ fontSize: "clamp(26px, 3.6vw, 44px)" }}>{m.name}</h1>
                  <span className="fig" style={{ fontSize: 13, color: "var(--room-ink-2)" }}>@{handle}</span>
                </div>
              </div>
              <p style={{ fontSize: 15.5, color: "var(--room-ink-2)", lineHeight: 1.5 }}>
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
              <span style={{ fontSize: 12.5, color: "var(--room-ink-2)", maxWidth: "28ch", textAlign: "right", lineHeight: 1.4 }}>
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
          <H level={2} sub="Both free, and always will be. What Operator opens is the place they are used in, not the cards.">
            Your two cards
          </H>
          <TwoCards handle={handle} mine={isMe} seed={{
            general: {
              headline: m.bio,
              about: `${m.kind === "person" ? "Person" : "Organisation"} in ${m.location}. ${lp ? `Confirmed work in ${lp.fields.length} ${lp.fields.length === 1 ? "field" : "fields"}.` : ""}`.trim(),
              open: lp ? lp.offers.map((o) => INTENT_BY_ID[o].offer).join(", ") : "",
            },
            life: {
              line: lp?.line ?? "",
              hobbies: m.personal?.hobbies.join(", ") ?? "",
              causes: m.personal?.causes.join(", ") ?? "",
              place: m.location,
            },
          }} />
        </section>


        {m.personal ? (
          <LifeCard
            handle={handle} isMe={isMe}
            personal={{
              hobbies: m.personal.hobbies, interests: m.personal.interests, causes: m.personal.causes,
              nationality: m.personal.nationality, age: m.personal.age, industry: m.personal.industry,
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
            clearing={ACTIVE.filter((x) => standingOf(x.handle).score >= m.personal!.bars.minStanding && standingOf(x.handle).delivered >= m.personal!.bars.minRungs).length}
          />
        ) : (
          <Panel>
            <Empty title={`${m.name} has not written one`} hue={hue}>
              You write this one. Nothing on it is derived.
            </Empty>
          </Panel>
        )}

        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} >
            Introductions are priced work
          </H>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
            {introBricks.map((b) => (
              <Link key={b.code} href={`/brick/${b.code}`}>
                <div className="hoverable" style={{ padding: 18, borderRadius: "var(--r-card)", background: DOMAIN_HUE.IT.room, color: DOMAIN_HUE.IT.deep, display: "grid", gap: 10, height: "100%", alignContent: "start" }}>
                  <DomainMark id="IT" size={28} />
                  <span style={{ fontSize: 14.5, fontWeight: 650, lineHeight: 1.3 }}>{b.title}</span>
                  <Money gbp={totalGbp(b.consideration)} size={20} />
                  <span style={{ fontSize: 12, color: "var(--room-ink-2)", lineHeight: 1.4 }}>
                    Consented in a row written before the introduction existed.
                  </span>
                </div>
              </Link>
            ))}
            <Panel hue={hue}>
              <div style={{ display: "grid", gap: 9 }}>
                <Label tone={hue.deep}>Where an accepted introduction goes</Label>
                <span style={{ fontSize: 13.5, lineHeight: 1.5 }}>
                  Into a conversation, then a call.
                </span>
                <Btn size="sm" href="/inbox">Open the Inbox</Btn>
              </div>
            </Panel>
          </div>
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
                  <span style={{ fontSize: 13.5, fontWeight: 650 }}>{t}</span>
                  <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>{d}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>
    </Shell>
  );
}
