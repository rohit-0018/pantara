import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Micro, Fig, Money, H, Panel, PanelHead, Chip, Btn, Refusal, Empty, MemberName, Seal, StateMark } from "@/components/prim";
import { BrickHead, BrickRow, Consideration, DomainTag, BrickCompact } from "@/components/brick";
import { Bar, LineChart, Spark } from "@/components/charts";
import { StandingInline } from "@/components/Standing";
import { BRICKS, ME, SOCIETIES, MEMBERSHIPS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { DOMAINS, DOMAIN_BY_ID, REGISTRY, JURISDICTION_NAME, NOW, DAY } from "@/lib/taxonomy";
import { demandSignal, priceReference, comparables, settledSeries } from "@/lib/consensus";
import { matchesFor } from "@/lib/match";
import { standingOf } from "@/lib/standing";
import { totalGbp, gbp, ago, date, compact } from "@/lib/fmt";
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
  const fJuris = one(sp, "j");
  const sort = one(sp, "sort") ?? "recent";
  const autonomy = (one(sp, "auto") ?? "assisted") as "manual" | "assisted" | "automatic";

  const myRooms = MEMBERSHIPS.filter((m) => m.handle === ME).map((m) => m.society);

  /* Visibility scoping: the object and the record are the same either way, so a
     closed brick still accrues standing — it is simply not readable out here. */
  const visible = BRICKS.filter((b) => {
    if (b.visibility === "public") return true;
    if (b.society && myRooms.includes(b.society)) return true;
    return b.issuer === ME || b.holder === ME;
  });
  const withheld = BRICKS.length - visible.length;

  let rows = visible.filter((b) => {
    if (fDomain && b.domain !== fDomain) return false;
    if (fState !== "all" && b.state !== fState) return false;
    if (fAsset && !b.consideration.some((p) => p.kind === fAsset)) return false;
    if (fRoom && b.society !== fRoom) return false;
    if (fJuris && b.jurisdiction !== fJuris) return false;
    return true;
  });
  rows = rows.sort((a, z) =>
    sort === "price" ? totalGbp(z.consideration) - totalGbp(a.consideration)
    : sort === "due" ? a.deadline - z.deadline
    : sort === "opens" ? z.opens - a.opens
    : z.postedAt - a.postedAt,
  );

  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const cur = { d: fDomain, s: fState, a: fAsset, room: fRoom, j: fJuris, sort, auto: autonomy, ...patch };
    for (const [k, v] of Object.entries(cur)) if (v && !(k === "s" && v === "open") && !(k === "sort" && v === "recent") && !(k === "auto" && v === "assisted")) p.set(k, v);
    const s = p.toString();
    return s ? `/market?${s}` : "/market";
  };

  const sig = fDomain ? demandSignal(fDomain) : null;
  const price = priceReference().find((p) => p.domain === fDomain);
  const comps = fDomain ? comparables(fDomain) : [];
  const matches = matchesFor(ME, autonomy, 6);
  const series = settledSeries(fDomain ?? null, 20);
  const juris = [...new Set(visible.map((b) => b.jurisdiction))].sort();

  const openByDomain = DOMAINS.map((d) => ({
    d, n: visible.filter((b) => b.domain === d.id && b.state === "open").length,
    all: visible.filter((b) => b.domain === d.id).length,
  }));
  const maxOpen = Math.max(...openByDomain.map((x) => x.n), 1);

  return (
    <Shell title="The Market" sub={`${rows.length.toLocaleString("en-GB")} of ${visible.length.toLocaleString("en-GB")} readable`} wide flush>
      <div className="mkt" style={{ display: "grid", gridTemplateColumns: "212px minmax(0,1fr) 300px", minHeight: "calc(100dvh - var(--topbar))" }}>

        {/* ── Filter rail. Kraken Markets shell. ─────────────────────────── */}
        <aside className="mkt-rail" style={{ borderRight: "1px solid var(--color-rule)", background: "var(--color-panel)", padding: "12px 0 40px", display: "grid", gap: 18, alignContent: "start" }}>
          <FilterGroup label="Domain">
            <FilterLink href={qs({ d: undefined })} active={!fDomain} label="All domains" count={visible.filter((b) => fState === "all" || b.state === fState).length} />
            {openByDomain.map(({ d, n, all }) => (
              <FilterLink key={d.id} href={qs({ d: d.id })} active={fDomain === d.id}
                label={d.name} count={fState === "all" ? all : n} closed={!d.open}
                bar={<Bar value={n} max={maxOpen} width={28} />} />
            ))}
          </FilterGroup>

          <FilterGroup label="State">
            <FilterLink href={qs({ s: "all" })} active={fState === "all"} label="Any state" count={visible.length} />
            {BRICK_STATES.map((s) => (
              <FilterLink key={s} href={qs({ s })} active={fState === s}
                label={<StateMark state={s} />} count={visible.filter((b) => b.state === s && (!fDomain || b.domain === fDomain)).length} raw />
            ))}
          </FilterGroup>

          <FilterGroup label="Consideration">
            <FilterLink href={qs({ a: undefined })} active={!fAsset} label="Any structure" />
            {(Object.keys(ASSET_LABEL) as AssetKind[]).map((k) => {
              const n = visible.filter((b) => b.consideration.some((p) => p.kind === k)).length;
              if (!n) return null;
              return <FilterLink key={k} href={qs({ a: k })} active={fAsset === k} label={ASSET_LABEL[k]} count={n} />;
            })}
          </FilterGroup>

          <FilterGroup label="Society lens" note="Scopes the market to the bricks issued inside one of your rooms, under the same filters and sorting.">
            <FilterLink href={qs({ room: undefined })} active={!fRoom} label="The whole market" />
            {myRooms.map((id) => {
              const s = SOCIETIES.find((x) => x.id === id)!;
              return <FilterLink key={id} href={qs({ room: id })} active={fRoom === id} label={s.name}
                count={visible.filter((b) => b.society === id).length} />;
            })}
          </FilterGroup>

          <FilterGroup label="Jurisdiction">
            <FilterLink href={qs({ j: undefined })} active={!fJuris} label="Anywhere" />
            {juris.slice(0, 9).map((j) => (
              <FilterLink key={j} href={qs({ j })} active={fJuris === j} label={JURISDICTION_NAME[j] ?? j}
                count={visible.filter((b) => b.jurisdiction === j).length} />
            ))}
          </FilterGroup>
        </aside>

        {/* ── The table ──────────────────────────────────────────────────── */}
        <section style={{ minWidth: 0, borderRight: "1px solid var(--color-rule)", background: "var(--color-panel)" }}>
          <div style={{ padding: "14px 12px 12px", display: "grid", gap: 12, borderBottom: "1px solid var(--color-rule)" }}>
            <H level={2} sub={fDomain ? DOMAIN_BY_ID[fDomain].gloss : "A request and an offer are one kind of listing, compared field against field."}
              right={
                <span style={{ display: "flex", gap: 6 }}>
                  <Chip href={qs({ sort: "recent" })} active={sort === "recent"}>Recent</Chip>
                  <Chip href={qs({ sort: "price" })} active={sort === "price"}>Price</Chip>
                  <Chip href={qs({ sort: "due" })} active={sort === "due"}>Due</Chip>
                  <Chip href={qs({ sort: "opens" })} active={sort === "opens"}>Opens</Chip>
                </span>
              }>
              {fDomain ? DOMAIN_BY_ID[fDomain].name : "Everything on offer and everything wanted"}
            </H>

            {withheld > 0 && (
              <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                <span className="fig">{withheld}</span> bricks are not readable from here. A society may hide its deal flow; it may never hide a verified delivery.
              </span>
            )}
          </div>

          {rows.length === 0 ? (
            <Empty title="No brick matches these filters">
              Nothing here is hidden from you — this combination simply has no rows. Widen the state or clear the domain.
            </Empty>
          ) : (
            <>
              <BrickHead />
              {rows.slice(0, 120).map((b) => <BrickRow key={b.code} b={b} />)}
              {rows.length > 120 && (
                <div style={{ padding: "12px", borderBottom: "1px solid var(--color-rule-2)" }}>
                  <Micro style={{ color: "var(--color-ink-3)" }}>
                    Showing 120 of {rows.length}. The rest are on the record and readable by filtering further — nothing is being withheld by this page.
                  </Micro>
                </div>
              )}
            </>
          )}
        </section>

        {/* ── The flank: what you are told before you post ────────────────── */}
        <aside className="mkt-flank" style={{ background: "var(--color-canvas)", padding: "12px 12px 48px", display: "grid", gap: 14, alignContent: "start" }}>
          <Panel pad={false}>
            <PanelHead title="Demand signal" sub={fDomain ? DOMAIN_BY_ID[fDomain].name : "Pick a domain"} />
            {!fDomain ? (
              <div style={{ padding: 12 }}>
                <Micro style={{ color: "var(--color-ink-3)" }}>
                  Open counts, watch counts and fill velocity are published by category before anything is posted. Choose a domain on the left.
                </Micro>
              </div>
            ) : sig!.thin ? (
              <div style={{ padding: 12 }}>
                <Refusal label="Too thin to read">
                  {sig!.n} {sig!.n === 1 ? "brick" : "bricks"} in this domain. Under three, a ratio is noise. No figure is printed rather than a bad one.
                </Refusal>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderTop: "1px solid var(--color-rule-2)" }}>
                <Stat label="Open now" value={sig!.open} />
                <Stat label="Watching" value={sig!.watching} />
                <Stat label="Posted, 30d" value={sig!.opensLast30} />
                <Stat label="Days to claim" value={sig!.medianDaysToClaim} sub={sig!.trend > 0 ? `▲ ${sig!.trend} lengthening` : sig!.trend < 0 ? `▼ ${Math.abs(sig!.trend)} shortening` : "flat"} />
              </div>
            )}
          </Panel>

          <Panel pad={false}>
            <PanelHead title="Price reference" sub={price && !price.thin ? `${price.n} settled` : undefined} />
            <div style={{ padding: 12, display: "grid", gap: 12 }}>
              {!fDomain ? (
                <Micro style={{ color: "var(--color-ink-3)" }}>Comparables are drawn from settled bricks in the same category. Pick a domain.</Micro>
              ) : price!.thin ? (
                <Refusal label="Sample under three">
                  {price!.n} settled {price!.n === 1 ? "brick" : "bricks"} here. A median over that is a single opinion wearing a decimal point.
                </Refusal>
              ) : (
                <>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                    <Money gbp={price!.median} size={22} />
                    <Micro as="span">median settled</Micro>
                  </div>
                  <Spread p25={price!.p25} median={price!.median} p75={price!.p75} low={price!.low} high={price!.high} />
                  <LineChart values={series.map((s) => s.value)} labels={series.map((s) => s.label)}
                    declares="median settled consideration per week, this domain" height={44} />
                </>
              )}
            </div>
          </Panel>

          {comps.length > 0 && (
            <Panel pad={false}>
              <PanelHead title="Comparables" sub="settled, same category" />
              <div>
                {comps.map((c) => (
                  <Link key={c.brick} href={`/brick/${c.brick}`}>
                    <div className="row-hover" style={{ display: "grid", gridTemplateColumns: "62px minmax(0,1fr) auto", gap: 8, alignItems: "center", padding: "7px 12px", borderBottom: "1px solid var(--color-rule-2)" }}>
                      <Fig value={c.brick} size={10.5} />
                      <span style={{ fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--color-ink-2)" }}>{c.title}</span>
                      <Money gbp={c.gbp} size={11.5} />
                    </div>
                  </Link>
                ))}
              </div>
            </Panel>
          )}

          <Panel pad={false}>
            <PanelHead title="Matched to you" right={
              <span style={{ display: "flex", gap: 4 }}>
                {(["manual", "assisted", "automatic"] as const).map((a) => (
                  <Link key={a} href={qs({ auto: a })}>
                    <span className="micro" style={{
                      padding: "2px 5px", border: "1px solid",
                      borderColor: autonomy === a ? "var(--color-ink)" : "var(--color-rule)",
                      background: autonomy === a ? "var(--color-ink)" : "transparent",
                      color: autonomy === a ? "var(--color-panel)" : "var(--color-ink-3)",
                    }}>{a.slice(0, 4)}</span>
                  </Link>
                ))}
              </span>
            } />
            <div style={{ padding: 10, display: "grid", gap: 8 }}>
              <Micro style={{ color: "var(--color-ink-4)" }}>
                {autonomy === "manual" ? "Manual: everything open, ranked but unfiltered."
                : autonomy === "assisted" ? "Assisted: shortlisted where at least two reasons hold."
                : "Automatic: only where the match would execute without asking you."}
              </Micro>
              {matches.length === 0 ? (
                <Empty title="Nothing clears this autonomy setting">Loosen it, or widen the domains you declared.</Empty>
              ) : matches.map((m) => (
                <div key={m.brick.code} style={{ display: "grid", gap: 5 }}>
                  <BrickCompact b={m.brick} />
                  <div style={{ display: "grid", gap: 2, paddingLeft: 4 }}>
                    {m.reasons.map((r, i) => (
                      <div key={i} style={{ display: "flex", gap: 6, alignItems: "baseline" }}>
                        <Micro as="span" style={{ color: "var(--color-ink-4)", flex: "0 0 auto" }}>{r.label}</Micro>
                        <span style={{ fontSize: 11, color: "var(--color-ink-2)" }}>{r.detail}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel pad={false}>
            <PanelHead title="Post an ask" />
            <div style={{ padding: 12, display: "grid", gap: 10 }}>
              <span style={{ fontSize: 12.5, color: "var(--color-ink-2)" }}>
                You will be shown the demand signal and the settled spread for the category before the brick exists. Both are above.
              </span>
              <Btn href="/analyst" tone="solid" full>Decompose an objective instead</Btn>
              <Micro style={{ color: "var(--color-ink-4)" }}>
                New work types are admitted through a governed route, not at posting time. Where nothing fits, the Analyst writes a flagged gap row.
              </Micro>
            </div>
          </Panel>
        </aside>
      </div>

      <style>{`
        @media (max-width: 1240px) { .mkt { grid-template-columns: 200px minmax(0,1fr) !important; } .mkt-flank { display: none !important; } }
        @media (max-width: 900px)  { .mkt { grid-template-columns: minmax(0,1fr) !important; } .mkt-rail { display: none !important; } }
        @media (max-width: 1080px) { .hide-md { display: none !important; } }
        @media (max-width: 1080px) { .brick-row { grid-template-columns: 80px minmax(0,1fr) 100px 100px 56px !important; } }
        @media (max-width: 700px)  { .brick-row { grid-template-columns: 72px minmax(0,1fr) 92px 52px !important; } .brick-row > :nth-child(4) { display: none; } }
      `}</style>
    </Shell>
  );
}

function FilterGroup({ label, children, note }: { label: string; children: React.ReactNode; note?: string }) {
  return (
    <div style={{ display: "grid", gap: 1 }}>
      <Micro style={{ padding: "0 12px 5px", color: "var(--color-ink-4)" }}>{label}</Micro>
      {children}
      {note && <div style={{ padding: "6px 12px 0", fontSize: 10.5, lineHeight: 1.4, color: "var(--color-ink-4)" }}>{note}</div>}
    </div>
  );
}

function FilterLink({
  href, active, label, count, bar, closed, raw,
}: { href: string; active?: boolean; label: React.ReactNode; count?: number; bar?: React.ReactNode; closed?: boolean; raw?: boolean }) {
  return (
    <Link href={href} className="row-hover" style={{
      display: "grid", gridTemplateColumns: "minmax(0,1fr) auto auto", gap: 8, alignItems: "center",
      minHeight: 24, padding: "0 12px", fontSize: 12,
      background: active ? "var(--color-recess)" : undefined,
      fontWeight: active ? 560 : 450,
      color: closed ? "var(--color-ink-4)" : active ? "var(--color-ink)" : "var(--color-ink-2)",
      borderLeft: active ? "2px solid var(--color-ink)" : "2px solid transparent",
    }}>
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {label}{closed && <span className="micro" style={{ marginLeft: 6, color: "var(--color-ink-4)" }}>closed</span>}
      </span>
      {bar}
      {count !== undefined && <Fig value={count} size={10.5} dim />}
    </Link>
  );
}

function Stat({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <div style={{ padding: "10px 12px", borderRight: "1px solid var(--color-rule-2)", borderBottom: "1px solid var(--color-rule-2)", display: "grid", gap: 2 }}>
      <Fig value={value} size={17} weight={560} />
      <Micro>{label}</Micro>
      {sub && <Micro style={{ color: "var(--color-ink-3)", fontSize: 9.5 }}>{sub}</Micro>}
    </div>
  );
}

function Spread({ p25, median, p75, low, high }: { p25: number; median: number; p75: number; low: number; high: number }) {
  const span = high - low || 1;
  const x = (v: number) => ((v - low) / span) * 100;
  return (
    <div style={{ display: "grid", gap: 5 }}>
      <div style={{ position: "relative", height: 16 }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 7, height: 1, background: "var(--color-rule)" }} />
        <div style={{ position: "absolute", left: `${x(p25)}%`, width: `${x(p75) - x(p25)}%`, top: 3, height: 9, background: "var(--color-recess)", border: "1px solid var(--color-rule)" }} />
        <div style={{ position: "absolute", left: `${x(median)}%`, top: 0, bottom: 0, width: 2, background: "var(--color-ink)" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <Money gbp={low} size={10.5} weight={400} />
        <span className="micro">p25 {gbp(p25)} · p75 {gbp(p75)}</span>
        <Money gbp={high} size={10.5} weight={400} />
      </div>
    </div>
  );
}
