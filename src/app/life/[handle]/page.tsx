import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, Money, DomainMark } from "@/components/prim";
import { LifeCard } from "@/components/LifeCard";
import { SpringNum, Dial, StackBar } from "@/components/draw";
import { IdentitySquare } from "@/components/IdentitySquare";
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
  const workedWith = [...new Set(neighbours(handle).map((e) => other(e, handle)))].slice(0, 12);
  const introBricks = BRICKS.filter((b) => b.domain === "IT").slice(0, 3);

  return (
    <Shell title={isMe ? "Pantara Life" : `${m.name} · personal`} sub="Nothing here was checked by anybody" hue={hue} wide>
      <div style={{ display: "grid", gap: 28, paddingTop: 6 }}>

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ display: "grid", gap: 14, maxWidth: 600 }}>
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <IdentitySquare handle={handle} size={54} title />
                <div style={{ display: "grid", gap: 3 }}>
                  <h1 className="display" style={{ fontSize: "clamp(26px, 3.6vw, 44px)" }}>{m.name}</h1>
                  <span className="fig" style={{ fontSize: 13, color: "var(--room-ink-2)" }}>@{handle}</span>
                </div>
              </div>
              <p style={{ fontSize: 15.5, color: "var(--room-ink-2)", lineHeight: 1.5 }}>
                One member, two cards. The business card is assembled from the record and nobody can edit it. This one
                you write yourself — so every line on it carries a mark saying nobody checked it, and nothing here
                ever touches your standing.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Btn href={`/record/${handle}`} tone="ghost">The card you cannot write</Btn>
                {isMe && <Btn tone="brand">Edit this one</Btn>}
              </div>
            </div>
            <div style={{ display: "grid", gap: 10, justifyItems: "end" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 9, padding: "10px 16px", borderRadius: 99, background: "rgba(255,255,255,.6)", fontSize: 13, fontWeight: 650 }}>
                <span style={{ width: 9, height: 9, borderRadius: 99, background: hue.solid }} />
                Declared · nobody checked this
              </span>
              <span style={{ fontSize: 12.5, color: "var(--room-ink-2)", maxWidth: "28ch", textAlign: "right", lineHeight: 1.4 }}>
                A declared value never contributes to standing. That is what keeps the other card worth reading.
              </span>
            </div>
          </div>
        </Room>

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
            mutualCount={shared.length}
            clearing={ACTIVE.filter((x) => standingOf(x.handle).score >= m.personal!.bars.minStanding && standingOf(x.handle).delivered >= m.personal!.bars.minRungs).length}
          />
        ) : (
          <Panel>
            <Empty title={`${m.name} has not written one`} hue={hue}>
              This card is composed, never derived. An absent one is a choice, and closing it later removes the
              declared material and touches nothing the record holds.
            </Empty>
          </Panel>
        )}

        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} sub="An introduction is a work type with a consenting subject. The person being introduced sets the price, and the price attaches to the introduction rather than to whatever comes of it.">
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
                    The subject consented in a row written before the introduction existed.
                  </span>
                </div>
              </Link>
            ))}
            <Panel hue={hue}>
              <div style={{ display: "grid", gap: 9 }}>
                <Label tone={hue.deep}>Where an accepted introduction goes</Label>
                <span style={{ fontSize: 13.5, lineHeight: 1.5 }}>
                  Straight into a conversation, and then a call inside the terminal. An introduction that ends in an
                  email address is not an introduction.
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
