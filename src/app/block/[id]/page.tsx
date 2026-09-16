import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, MemberName, Empty, DomainMark } from "@/components/prim";
import { BrickRow } from "@/components/brick";
import { BlockHead, DepGraph, PayTiming } from "@/components/block";
import { Reveal, Stagger, StaggerItem, SpringNum } from "@/components/draw";
import { blockRoll, readiness, isClosed, paySplit } from "@/lib/blocks";
import { BLOCKS, VENTURES, SOCIETIES, ME } from "@/lib/seed";
import { DOMAIN_HUE } from "@/lib/palette";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { gbp, date } from "@/lib/fmt";
import { BLOCK_STATE_LABEL } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateStaticParams() { return BLOCKS.map((b) => ({ id: b.id })); }

export default async function BlockPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const roll = blockRoll(decodeURIComponent(id));
  if (!roll) notFound();
  const { block, bricks } = roll;
  const hue = DOMAIN_HUE[block.domain];
  const venture = block.venture ? VENTURES.find((v) => v.id === block.venture) : null;
  const society = block.society ? SOCIETIES.find((s) => s.id === block.society) : null;
  const allParts = bricks.flatMap((b) => b.consideration);
  const split = paySplit(allParts);
  const mine = bricks.filter((b) => b.holder === ME);

  return (
    <Shell title={block.id} sub={block.name} hue={hue} wide>
      <div style={{ display: "grid", gap: 26, paddingTop: 6 }}>

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 26 }}>
            <BlockHead block={block} roll={roll} />
            {/* The four figures a person holding a project actually asks for:
                what can start now, what is stuck, what it is worth, and how
                much of that is money before the work rather than after it. */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 2, borderRadius: "var(--r-card)", overflow: "hidden" }}>
              {[
                { k: "Ready now", v: roll.ready.length, note: roll.ready.length ? "can be taken today" : "nothing free to start" },
                { k: "Waiting", v: roll.waiting.length, note: "on something else" },
                { k: "Closed", v: roll.done, note: `of ${roll.total}` },
                { k: "In hand", v: roll.held.length, note: "being worked on" },
              ].map((x) => (
                <div key={x.k} style={{ background: "var(--color-surface)", padding: "18px 20px", display: "grid", gap: 4 }}>
                  <Label>{x.k}</Label>
                  <SpringNum value={x.v} size={30} display />
                  <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>{x.note}</span>
                </div>
              ))}
            </div>
          </div>
        </Room>

        {/* §AD2 · THE ORDER, DRAWN. Every edge is a real dependency and it is
            whole at rest — the draw is an arrival, never a gate. */}
        <Panel>
          <div style={{ display: "grid", gap: 18 }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
              <H level={2}>The order</H>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
                Solid lines are dependencies already satisfied. Dashed ones are still waiting.
                The chain is <span className="fig" style={{ fontWeight: 650 }}>{roll.critical}</span> deep, so nothing closes this block faster than {roll.critical} jobs in sequence.
              </span>
            </div>
            <DepGraph id={block.id} />
          </div>
        </Panel>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.5fr) minmax(0,1fr)", gap: 20 }} className="block-split">
          <Panel>
            <div style={{ display: "grid", gap: 16 }}>
              <H level={2}>Every brick in it</H>
              <Stagger gap={0.03} style={{ display: "grid", gap: 8 }}>
                {bricks.map((b) => (
                  <StaggerItem key={b.code}>
                    <div style={{ display: "grid", gap: 5 }}>
                      <BrickRow b={b} hideBlock />
                      {readiness(b).state === "waiting" && (
                        <span style={{ fontSize: 12, color: "var(--color-ink-3)", paddingLeft: 16 }}>
                          Cannot be taken until {b.dependsOn.join(" and ")} {b.dependsOn.length > 1 ? "close" : "closes"}.
                        </span>
                      )}
                    </div>
                  </StaggerItem>
                ))}
              </Stagger>
            </div>
          </Panel>

          <div style={{ display: "grid", gap: 20, alignContent: "start" }}>
            <Panel>
              <div style={{ display: "grid", gap: 16 }}>
                <H level={3}>When the money arrives</H>
                <PayTiming parts={allParts} notes={false} />
                <p style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5, margin: 0 }}>
                  {split.upfront
                    ? `${gbp(split.upfront)} of ${gbp(split.total)} is paid when a brick is taken, before any of it is delivered.`
                    : `Every part of ${gbp(split.total)} is paid after the work, not before it.`}
                </p>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 14 }}>
                <H level={3}>Where it belongs</H>
                <div style={{ display: "grid", gap: 11 }}>
                  <Row k="Held by"><MemberName handle={block.owner} size={13} squareSize={20} /></Row>
                  {venture && <Row k="Venture"><Link href={`/venture/${venture.id}`} className="hoverable" style={{ fontWeight: 600, fontSize: 13 }}>{venture.name}</Link></Row>}
                  {society && <Row k="Room"><Link href={`/society/${society.id}`} className="hoverable" style={{ fontWeight: 600, fontSize: 13 }}>{society.name}</Link></Row>}
                  <Row k="Fields">
                    <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {block.domains.map((d) => <Chip key={d} href={`/market?d=${d}`} hue={DOMAIN_HUE[d]}>{DOMAIN_BY_ID[d].name}</Chip>)}
                    </span>
                  </Row>
                  <Row k="Opened"><span className="fig" style={{ fontSize: 13 }}>{date(block.openedAt)}</span></Row>
                  <Row k="Target"><span className="fig" style={{ fontSize: 13 }}>{date(block.targetAt)}</span></Row>
                  <Row k="State"><span style={{ fontSize: 13, fontWeight: 600 }}>{BLOCK_STATE_LABEL[roll.state]}</span></Row>
                </div>
                {block.fromAsk && (
                  <div style={{ padding: "14px 16px", background: "var(--color-sunk)", borderRadius: "var(--r-sm)" }}>
                    <Label>Decomposed from</Label>
                    <p style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.5, margin: "6px 0 0" }}>“{block.fromAsk}”</p>
                  </div>
                )}
              </div>
            </Panel>

            {mine.length > 0 && (
              <Panel>
                <div style={{ display: "grid", gap: 12 }}>
                  <H level={3}>Your part in it</H>
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
                    You hold <span className="fig" style={{ fontWeight: 650 }}>{mine.length}</span> of these.
                  </span>
                  {mine.map((b) => <BrickRow key={b.code} b={b} hideBlock />)}
                </div>
              </Panel>
            )}
          </div>
        </div>
      </div>
      <style>{`
        @media (max-width: 1000px) { .block-split { grid-template-columns: minmax(0,1fr) !important; } }
      `}</style>
    </Shell>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "88px minmax(0,1fr)", gap: 12, alignItems: "center" }}>
      <Label>{k}</Label>
      <span style={{ minWidth: 0 }}>{children}</span>
    </div>
  );
}
