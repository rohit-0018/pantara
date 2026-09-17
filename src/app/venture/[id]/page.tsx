import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { KeyLine } from "@/components/Follow";
import { keyInfoVenture } from "@/lib/social";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, MemberName, Seal, Money, StateMark, DomainMark, Refusal } from "@/components/prim";
import { BrickCard } from "@/components/brick";
import { SpringNum, StackBar, Columns, Deplete } from "@/components/draw";
import { Avatar } from "@/components/Picture";
import { VENTURES, BRICKS, ME, MEMBER_BY_HANDLE } from "@/lib/seed";
import { THREADS } from "@/lib/content";
import { DOMAIN_BY_ID, JURISDICTION_NAME } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE, SURFACE_HUE } from "@/lib/palette";
import { totalGbp, date, until } from "@/lib/fmt";
import type { BrickState } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Venture({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = VENTURES.find((x) => x.id === id);
  if (!v) notFound();
  const hue = SURFACE_HUE.market;

  const jobs = BRICKS.filter((b) => b.venture === id).sort((a, z) => a.postedAt - z.postedAt);
  const done = jobs.filter((b) => ["verified", "settled"].includes(b.state));
  const value = jobs.reduce((t, b) => t + totalGbp(b.consideration), 0);
  const holders = [...new Set(jobs.map((b) => b.holder).filter(Boolean))] as string[];
  const thread = THREADS.find((t) => t.venture === id);
  const blocking = jobs.filter((b) => {
    if (["verified", "settled"].includes(b.state)) return false;
    const deps = b.dependsOn.map((c) => jobs.find((x) => x.code === c)).filter(Boolean);
    return b.state === "open" || b.state === "expired" || b.state === "disputed"
      || deps.some((d) => !["verified", "settled"].includes(d!.state));
  });

  const byState = (["open", "held", "delivered", "verified", "settled", "disputed"] as BrickState[])
    .map((st) => ({ label: STATE_HUE[st].label, value: jobs.filter((b) => b.state === st).length, hue: STATE_HUE[st].solid }))
    .filter((x) => x.value > 0);

  return (
    <Shell title={v.name} hue={hue} wide>
      <div style={{ display: "grid", gap: 28, paddingTop: 6 }}>
        <Room tone="dark" lit style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 26 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-end" }}>
              <div style={{ display: "grid", gap: 14, maxWidth: 620 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <Chip tone="brand">Venture</Chip>
                  <Chip>{JURISDICTION_NAME[v.jurisdiction] ?? v.jurisdiction}</Chip>
                  <Chip>Started {date(v.startedAt)}</Chip>
                </div>
                <h1 className="display" style={{ fontSize: "clamp(30px, 5vw, 62px)" }}>{v.name}</h1>
                <p style={{ fontSize: 16, color: "var(--color-oink-2)", lineHeight: 1.5 }}>{v.blurb}</p>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <Label tone="var(--color-oink-3)">Run by</Label>
                  {/* ⛔ ROUND THREE R3-5 · 1.05:1, AND IT IS THE WORST
                      CONTRAST VALUE IN THE PRODUCT. `--color-ink` #1b1420 on
                      `--color-brand-deep` #160c27 — the owner's name was a dark
                      smear on a dark ground in the hero of all fourteen venture
                      routes. `prim.tsx` documents this exact hazard in its own
                      comment and the caller walked into it; round two named it
                      and wrote the one-word fix; the shared contrast commit
                      opened this file and stopped sixty-five lines short of it;
                      and walk rule 17 is scoped to the shared chrome, so the
                      product's one contrast gate cannot see it. The word is
                      `onDark`. */}
                  <MemberName handle={v.owner} size={14} squareSize={24} onDark />
                </div>
              </div>
              <div style={{ display: "grid", gap: 18, justifyItems: "end" }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: 24 }}>
                  <Fig v={done.length} l={`of ${jobs.length} confirmed`} hue="var(--color-verified)" />
                  <Fig v={value} l="committed across the venture" prefix="£" compact hue="var(--color-brand)" />
                  <Fig v={holders.length} l="people holding work" hue="var(--color-d-it)" />
                </div>
                <div style={{ width: "min(420px, 70vw)", display: "grid", gap: 8 }}>
                  <StackBar height={16} parts={byState} total={jobs.length} />
                  <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                    {byState.map((b) => (
                      <span key={b.label} style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: 11.5, color: "var(--color-oink-2)" }}>
                        <span style={{ width: 3, height: 12, borderRadius: 2, background: b.hue }} />{b.label} {b.value}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Room>

        <section style={{ display: "grid", gap: 10 }}>
          <KeyLine figures={keyInfoVenture(id)} />
        </section>


        {blocking.length > 0 && (
          <section style={{ display: "grid", gap: 14 }}>
            <H level={2} >
              {blocking.length} {blocking.length === 1 ? "job is" : "jobs are"} holding it up
            </H>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(268px, 1fr))", gap: 14 }}>
              {blocking.slice(0, 6).map((b) => <BrickCard key={b.code} b={b} />)}
            </div>
          </section>
        )}

        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} >The wall</H>
          <div style={{ display: "grid", gap: 10 }}>
            {jobs.map((b, i) => {
              const h = DOMAIN_HUE[b.domain];
              const confirmed = ["verified", "settled"].includes(b.state);
              return (
                <Link key={b.code} href={`/brick/${b.code}`}>
                  <div className="hoverable v-row" style={{
                    display: "grid", gridTemplateColumns: "34px auto minmax(0,1fr) auto auto",
                    gap: 14, alignItems: "center", padding: "14px 18px", borderRadius: "var(--r-sm)",
                    background: "var(--color-surface)",
                  }}>
                    <span style={{
                      width: 26, height: 26, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center",
                      background: confirmed ? "var(--color-verified)" : "var(--color-sunk)",
                    }}>
                      {confirmed
                        ? <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden><path d="M3 6.6l2.5 2.5 4.7-5.3" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        : <span className="fig" style={{ fontSize: 11, fontWeight: 700, color: "var(--color-ink-3)" }}>{i + 1}</span>}
                    </span>
                    <DomainMark id={b.domain} size={30} />
                    <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
                      <span style={{ fontSize: 14, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
                      <span style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                        <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)" }}>{b.code}</span>
                        {b.dependsOn.length > 0 && <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>after {b.dependsOn.join(", ")}</span>}
                        {b.holder && <MemberName handle={b.holder} size={11.5} squareSize={16} noLink />}
                      </span>
                    </span>
                    <StateMark state={b.state} size="sm" />
                    <Money gbp={totalGbp(b.consideration)} size={14} />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {thread && (
          <Panel>
            <div style={{ display: "grid", gap: 12 }}>
              <Label>The room that built itself</Label>
              <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                {holders.length} people hold jobs cut from this venture, so a conversation exists between them.
                Nobody set it up and its membership is not stored — it is computed from who holds the work.
              </span>
              <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                {holders.slice(0, 10).map((h) => <Avatar key={h} handle={h} size={24} />)}
              </div>
              <Btn size="sm" href={`/inbox`}>Open the room</Btn>
            </div>
          </Panel>
        )}
      </div>
      <style>{`@media (max-width: 760px) { .v-row { grid-template-columns: 30px auto minmax(0,1fr) auto !important; } .v-row > :nth-child(5) { display: none; } }`}</style>
    </Shell>
  );
}

function Fig({ v, l, prefix, compact, hue }: { v: number; l: string; prefix?: string; compact?: boolean; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} prefix={prefix} compact={compact} size={30} weight={800} display tone={hue} />
      <span style={{ fontSize: 12, color: "var(--color-oink-2)", maxWidth: "15ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}
