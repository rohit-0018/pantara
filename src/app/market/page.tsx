import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Room, Shelf } from "@/components/Room";
import { Doorway } from "@/components/Doorway";
import { Tape, type TapeRow } from "@/components/Tape";
import type { IconName } from "@/components/icons";
import { LENSES } from "@/lib/market";
import { canTakeWork } from "@/lib/escalation";
import { Label, Fig, Money, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, StateMark, DomainMark } from "@/components/prim";
import { BrickCard, Consideration } from "@/components/brick";
import { SpringNum, Area, Columns, StackBar, Dial, Reveal, Stagger, StaggerItem } from "@/components/draw";
import { Icon } from "@/components/icons";
import { BRICKS, ME, SOCIETIES, MEMBERSHIPS } from "@/lib/seed";
import { DOMAINS, DOMAIN_BY_ID, JURISDICTION_NAME, NOW } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE, SURFACE_HUE, STATE_MEANS } from "@/lib/palette";
import { demandSignal, priceReference, comparables, settledSeries } from "@/lib/consensus";
import { matchesFor } from "@/lib/match";
import { totalGbp, gbp, money } from "@/lib/fmt";
import { BRICK_STATES, ASSET_LABEL } from "@/lib/types";
import type { AssetKind, BrickState, DomainId } from "@/lib/types";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

export default async function Market({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const fDomain = one(sp, "d") as DomainId | undefined;
  const fState = (one(sp, "s") ?? "open") as BrickState | "all";
  const fAsset = one(sp, "a") as AssetKind | undefined;
  const fRoom = one(sp, "room");
  const sort = one(sp, "sort") ?? "opens";
  const lens = one(sp, "for");
  const autonomy = (one(sp, "auto") ?? "assisted") as "manual" | "assisted" | "automatic";

  const WEEK = 7 * 864e5;
  const block = canTakeWork(ME);
  const matches = matchesFor(ME, autonomy, 8);
  const myRooms = MEMBERSHIPS.filter((m) => m.handle === ME).map((m) => m.society);
  const visible = BRICKS.filter((b) =>
    b.visibility === "public" || (b.society && myRooms.includes(b.society)) || b.issuer === ME || b.holder === ME);
  const withheld = BRICKS.length - visible.length;

  let rows = visible.filter((b) =>
    (!fDomain || b.domain === fDomain) &&
    (fState === "all" || b.state === fState) &&
    (!fAsset || b.consideration.some((p) => p.kind === fAsset)) &&
    (!fRoom || b.society === fRoom));
  if (lens === "you") { const codes = new Set(matches.map((m) => m.brick.code)); rows = rows.filter((b) => codes.has(b.code)); }
  if (lens === "soon") rows = rows.filter((b) => b.state === "open" && b.deadline - NOW < WEEK && b.deadline > NOW);
  if (lens === "barter") rows = rows.filter((b) => b.consideration.some((c) => c.kind !== "cash"));
  rows = rows.sort((a, z) =>
    sort === "price" ? totalGbp(z.consideration) - totalGbp(a.consideration)
    : sort === "due" ? a.deadline - z.deadline
    : sort === "recent" ? z.postedAt - a.postedAt
    : z.opens - a.opens);

  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const cur = { d: fDomain, s: fState, a: fAsset, room: fRoom, sort, auto: autonomy, ...patch };
    for (const [k, v] of Object.entries(cur))
      if (v && !(k === "s" && v === "open") && !(k === "sort" && v === "opens") && !(k === "auto" && v === "assisted")) p.set(k, v);
    const s = p.toString();
    return s ? `/market?${s}` : "/market";
  };

  const hue = fDomain ? DOMAIN_HUE[fDomain] : SURFACE_HUE.market;
  const sig = fDomain ? demandSignal(fDomain) : null;
  const price = priceReference().find((p) => p.domain === fDomain);
  const comps = fDomain ? comparables(fDomain) : [];
  const series = settledSeries(fDomain ?? null, 20);
  const openAll = visible.filter((b) => b.state === "open");

  /* Every row on the tape is a real settlement, newest first, and opens onto the
     job it settled. `tapeLive` is the same record in a different order, so the
     arrivals at the head are never the row that just scrolled past. */
  const settledRows = visible.filter((b) => b.state === "settled")
    .sort((a, z) => (z.settledAt ?? 0) - (a.settledAt ?? 0));
  const row = (b: typeof settledRows[number]): TapeRow => {
    const total = totalGbp(b.consideration);
    const ref = priceReference().find((p) => p.domain === b.domain);
    const m = money(total);
    return {
      code: b.code, domain: b.domain, label: b.title, price: `£${m.figure}${m.unit}`,
      delta: ref && !ref.thin && ref.median ? (total - ref.median) / ref.median : null,
      who: b.holder ?? b.issuer, hue: DOMAIN_HUE[b.domain].solid,
    };
  };
  const tape = settledRows.slice(0, 22).map(row);
  const tapeLive = settledRows.slice(22, 60).map(row);
  const closingSoon = openAll.filter((b) => b.deadline - NOW < WEEK && b.deadline > NOW).length;
  const nonCash = openAll.filter((b) => b.consideration.some((c) => c.kind !== "cash")).length;

  const byDomain = DOMAINS.map((d) => ({
    d, n: visible.filter((b) => b.domain === d.id && (fState === "all" || b.state === fState)).length,
    open: openAll.filter((b) => b.domain === d.id).length,
  }));

  return (
    <Shell title="The Market" sub={fDomain ? DOMAIN_BY_ID[fDomain].name : undefined} hue={hue} wide>
      <div style={{ display: "grid", gap: 32, paddingTop: 6 }}>

        {/* ── The doorway: the Market asks what you came for ──────────────── */}
        <Doorway
          eyebrow="The Market"
          icon="market"
          hue={hue}
          job={fDomain ? DOMAIN_BY_ID[fDomain].name : "What are you looking for?"}
          fact={fDomain ? DOMAIN_BY_ID[fDomain].gloss : undefined}
          state={[
            { figure: String(rows.length), label: "matching now" },
            { figure: String(openAll.length), label: "open across the market" },
            { figure: (() => { const m = money(openAll.reduce((t, b) => t + totalGbp(b.consideration), 0)); return `£${m.figure}${m.unit}`; })(), label: "committed and unclaimed" },
          ]}
          actions={<>
            <Btn href="/analyst" tone="brand">Describe what you need</Btn>
            {fDomain && <Btn href="/market" tone="ghost">All fields</Btn>}
          </>}
          ways={LENSES.filter((l) => l.id !== "open" || true).slice(0, 5).map((l) => ({
            href: `/market/${l.id}`, name: l.name, icon: l.icon as IconName,
            figure: String(l.rows().length), label: l.id === "cut" ? "cut after nobody took them" : l.id === "fields" ? "fields open" : "listings",
            accent: l.accent,
          }))}
          aside={<div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            {LENSES.slice(5).map((l) => (
              <Link key={l.id} href={`/market/${l.id}`} className="way" style={{
                display: "inline-flex", alignItems: "center", gap: 8, height: 34, padding: "0 14px",
                borderRadius: 10, fontSize: 13, fontWeight: 600,
                background: `color-mix(in srgb, ${hue.solid} 11%, ${hue.room})`,
                ["--way-lit" as string]: `color-mix(in srgb, ${hue.solid} 19%, ${hue.room})`,
              }}>
                {l.name}
                <span className="fig" style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>{l.rows().length}</span>
              </Link>
            ))}
          </div>}
        />

        {/* O1 · the overdue block is stated on the Market, not discovered one
            job later. A rule you only meet at the moment it stops you is a rule
            the product kept to itself. */}
        {block.blocked && (
          <div style={{
            display: "flex", justifyContent: "space-between", gap: 14, alignItems: "center", flexWrap: "wrap",
            padding: "13px 17px", borderRadius: "var(--r-card)",
            background: "var(--color-delivered-room)", color: "var(--color-delivered)",
          }}>
            <span style={{ display: "grid", gap: 3 }}>
              <span style={{ fontSize: 13.5, fontWeight: 700 }}>
                You cannot take on more work yet
              </span>
              <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                {block.overdue.length} {block.overdue.length === 1 ? "job you hold is" : "jobs you hold are"} past{" "}
                {block.overdue.length === 1 ? "its" : "their"} date, the oldest by {block.worstDays} days. Browsing is fine; taking is not.
              </span>
            </span>
            <Btn href="/work" size="sm">Clear them</Btn>
          </div>
        )}

        {/* ── The tape: what just settled, moving. ───────────────────────── */}
        <Tape
          rows={tape}
          live={tapeLive}
        />

        {/* ── Filters as pills. No rail to read. ─────────────────────────── */}
        <div style={{ display: "grid", gap: 14 }}>
          <div id="fields" style={{ display: "grid", gap: 9, scrollMarginTop: 76 }}>
            <Label>Field</Label>
            <div className="noscroll" style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 2 }}>
              <Chip href={qs({ d: undefined })} active={!fDomain} count={rows.length ? undefined : undefined}>All fields</Chip>
              {byDomain.map(({ d, n }) => (
                <Chip key={d.id} href={qs({ d: d.id })} active={fDomain === d.id} count={n} hue={DOMAIN_HUE[d.id]}>
                  {d.name}
                </Chip>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", gap: 22, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>State</Label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Chip href={qs({ s: "all" })} active={fState === "all"}>Any</Chip>
                {BRICK_STATES.map((st) => {
                  const n = visible.filter((b) => b.state === st && (!fDomain || b.domain === fDomain)).length;
                  if (!n) return null;
                  return <Chip key={st} href={qs({ s: st })} active={fState === st} count={n} hue={STATE_HUE[st]} title={STATE_MEANS[st]}>{STATE_HUE[st].label}</Chip>;
                })}
              </div>
            </div>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>Paid in</Label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Chip href={qs({ a: undefined })} active={!fAsset}>Anything</Chip>
                {(Object.keys(ASSET_LABEL) as AssetKind[]).map((k) => {
                  const n = visible.filter((b) => b.consideration.some((p) => p.kind === k)).length;
                  if (!n) return null;
                  return <Chip key={k} href={qs({ a: k })} active={fAsset === k} count={n}>{ASSET_LABEL[k]}</Chip>;
                })}
              </div>
            </div>
            {myRooms.length > 0 && (
              <div style={{ display: "grid", gap: 9 }}>
                <Label>Your rooms</Label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <Chip href={qs({ room: undefined })} active={!fRoom}>Whole market</Chip>
                  {myRooms.map((id) => {
                    const s = SOCIETIES.find((x) => x.id === id)!;
                    return <Chip key={id} href={qs({ room: id })} active={fRoom === id} count={visible.filter((b) => b.society === id).length}>{s.name}</Chip>;
                  })}
                </div>
              </div>
            )}
            <div style={{ display: "grid", gap: 9, marginLeft: "auto", minWidth: 0 }}>
              <Label>Sort</Label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {[["opens", "Most looked at"], ["price", "Highest paid"], ["due", "Soonest"], ["recent", "Newest"]].map(([k, l]) => (
                  <Chip key={k} href={qs({ sort: k })} active={sort === k}>{l}</Chip>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── What you are told before you post ──────────────────────────── */}
        {fDomain && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
            {sig!.thin ? (
              <Panel><Refusal label="Too thin to read">
                {sig!.n} {sig!.n === 1 ? "brick" : "bricks"} in this field. Under three, a ratio is noise, so no figure is printed.
              </Refusal></Panel>
            ) : (
              <>
                <Panel hue={{ room: "var(--color-surface)" }}>
                  <div style={{ display: "grid", gap: 10 }}>
                    <Label>Open now · watching</Label>
                    <div style={{ display: "flex", gap: 22, alignItems: "baseline" }}>
                      <SpringNum value={sig!.open} size={34} weight={800} display tone={hue.solid} />
                      <SpringNum value={sig!.watching} size={22} weight={700} tone="var(--color-ink-3)" />
                    </div>
                    <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>{sig!.opensLast30} posted in the last 30 days</span>
                  </div>
                </Panel>
                <Panel>
                  <div style={{ display: "grid", gap: 10 }}>
                    <Label>Typical wait before somebody takes it</Label>
                    <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                      <SpringNum value={sig!.medianDaysToClaim} decimals={1} size={34} weight={800} display />
                      <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>days</span>
                    </div>
                    <span style={{ fontSize: 12.5, color: sig!.trend > 0 ? "var(--color-delivered)" : "var(--color-verified)" }}>
                      {sig!.trend > 0 ? `↑ getting slower by ${sig!.trend} days` : sig!.trend < 0 ? `↓ getting faster by ${Math.abs(sig!.trend)} days` : "holding steady"}
                    </span>
                  </div>
                </Panel>
                <Panel>
                  {price!.thin ? (
                    <Refusal label="Sample under three">Only {price!.n} settled here. A median over that is one opinion with a decimal point.</Refusal>
                  ) : (
                    <div style={{ display: "grid", gap: 12 }}>
                      <Label>What it settles for</Label>
                      <SpringNum value={price!.median} prefix="£" compact size={34} weight={800} display tone="var(--color-verified)" />
                      <Spread p25={price!.p25} median={price!.median} p75={price!.p75} low={price!.low} high={price!.high} hue={hue.solid} />
                    </div>
                  )}
                </Panel>
                <Panel>
                  <div style={{ display: "grid", gap: 10 }}>
                    <Label>Settled per week</Label>
                    <Area values={series.map((x) => x.value)} labels={series.map((x) => x.label)} height={58} hue={hue.solid} money name="settled that week" />
                  </div>
                </Panel>
              </>
            )}
          </div>
        )}

        {/* ── Matched to you ─────────────────────────────────────────────── */}
        {matches.length > 0 && (
          <Shelf title="Matched to you"             right={
              <div style={{ display: "flex", gap: 6 }}>
                {(["manual", "assisted", "automatic"] as const).map((a) => (
                  <Chip key={a} href={qs({ auto: a })} active={autonomy === a}>{a}</Chip>
                ))}
              </div>
            }>
            {matches.map((m) => (
              <div key={m.brick.code} style={{ width: 280, flex: "0 0 auto", scrollSnapAlign: "start", display: "grid", gap: 8 }}>
                <BrickCard b={m.brick} />
                <div style={{ display: "grid", gap: 5, padding: "10px 14px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                  {m.reasons.slice(0, 3).map((r, i) => (
                    <span key={i} style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.35 }}>
                      <span style={{ fontWeight: 650 }}>{r.label}</span> · {r.detail}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </Shelf>
        )}

        {/* ── The results ────────────────────────────────────────────────── */}
        <section style={{ display: "grid", gap: 16 }}>
          <H level={2} sub={withheld > 0 ? `${withheld} more sit inside rooms you are not in` : undefined}>
            {rows.length} {rows.length === 1 ? "job" : "jobs"}
          </H>
          {rows.length === 0 ? (
            <Panel><Empty title="Nothing matches those filters" hue={hue}>No rows match this combination.</Empty></Panel>
          ) : (
            <Stagger style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(268px, 1fr))", gap: 14 }} gap={0.02}>
              {rows.slice(0, 60).map((b) => (
                <StaggerItem key={b.code} style={{ height: "100%" }}><BrickCard b={b} /></StaggerItem>
              ))}
            </Stagger>
          )}
          {rows.length > 60 && (
            <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
              Showing 60 of {rows.length}. Narrow the field or the state to see the rest — nothing is being withheld by this page.
            </span>
          )}
        </section>
      </div>
    </Shell>
  );
}

function RoomFig({ v, l, prefix, compact, hue }: { v: number; l: string; prefix?: string; compact?: boolean; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} prefix={prefix} compact={compact} size={34} weight={800} display tone={hue} />
      <span style={{ fontSize: 12, color: "var(--room-ink-2)", maxWidth: "16ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}

function Spread({ p25, median, p75, low, high, hue }: { p25: number; median: number; p75: number; low: number; high: number; hue: string }) {
  const span = high - low || 1;
  const x = (v: number) => ((v - low) / span) * 100;
  return (
    <div style={{ display: "grid", gap: 7 }}>
      <div style={{ position: "relative", height: 14 }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 5, height: 4, borderRadius: 99, background: "var(--color-sunk)" }} />
        <div style={{ position: "absolute", left: `${x(p25)}%`, width: `${x(p75) - x(p25)}%`, top: 4, height: 6, borderRadius: 99, background: hue, opacity: 0.32 }} />
        <div style={{ position: "absolute", left: `calc(${x(median)}% - 2px)`, top: 0, bottom: 0, width: 4, borderRadius: 99, background: hue }} />
      </div>
      <div style={{ display: "grid", gap: 3 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "var(--color-ink-4)" }}>
          <span>{gbp(low)}</span><span>{gbp(high)}</span>
        </div>
        <span style={{ fontSize: 12, color: "var(--color-ink-2)" }}>
          Half land between <strong style={{ fontWeight: 650 }}>{gbp(p25)}</strong> and <strong style={{ fontWeight: 650 }}>{gbp(p75)}</strong>
        </span>
      </div>
    </div>
  );
}
