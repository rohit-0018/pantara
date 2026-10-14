import Link from "next/link";
import { StateMark, MemberName, DomainMark, Seal } from "./prim";
import { Deplete } from "./draw";
import { Avatar } from "./Picture";
import { DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { DOMAIN_BY_ID, NOW, DAY } from "@/lib/taxonomy";
import { totalGbp, money, ago, date } from "@/lib/fmt";
import { ASSET_LABEL } from "@/lib/types";
import { SOCIETIES, MEMBER_BY_HANDLE } from "@/lib/seed";

const MEMBER_NAME = (h: string) => MEMBER_BY_HANDLE[h]?.name ?? h;
import type { Brick, AssetKind } from "@/lib/types";

/* ⛔ NINE LENSES, NINE OBJECTS.

   `npm run walk` rule 11 named the fault before anybody had to argue about it:
   twelve routes shared one fingerprint, and eight of them were the Market's own
   lenses. They asked nine different questions and drew one grid nine times.

   His instruction covers exactly this: "some tabs like that can also be
   redesigned in the manner they work and show info" — the manner, not the skin.
   So each lens is now presented the way that lens is ABOUT, and the references
   come from products that solve that specific shape of problem.

   Closing soon  · Rise Calendar (refero screen 220cb346, image opened): day
     columns, hairline hour rules, coloured blocks sitting in their slot with a
     darker left edge, a red NOW line across the grid, and overdue collected in
     its own place. A deadline set belongs on a time axis, not in a card wall.
   Nobody has looked · a bar per job against the market's median attention, so
     the lens's own question — how ignored is this — is the thing drawn.
   Paid without cash / In your rooms · banded groups, because the grouping IS
     the answer to the question the lens asks.
   Came back · a ledger, because that is what a return is.
   Matched to you · a ranked deck carrying its reasons.
   ────────────────────────────────────────────────────────────────────────── */

const mfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

/* ── CLOSING SOON · the deadline grid ───────────────────────────────────── */
export function Deadlines({ bricks, overdue = [] }: { bricks: Brick[]; overdue?: Brick[] }) {
  const today = Math.floor(NOW / DAY);
  const cols = [
    { key: "over", label: "Overdue", sub: "past their date" },
    ...Array.from({ length: 7 }, (_, i) => {
      const d = today + i;
      return { key: String(d), label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : date((d + 0.5) * DAY), sub: "" };
    }),
    { key: "later", label: "After that", sub: "" },
  ];

  const bucket = (b: Brick) => {
    if (b.deadline < NOW) return "over";
    const d = Math.floor(b.deadline / DAY);
    return d - today <= 6 ? String(d) : "later";
  };
  const byCol: Record<string, Brick[]> = {};
  for (const b of [...bricks, ...overdue]) (byCol[bucket(b)] ??= []).push(b);
  if (!(byCol.later ?? []).length) cols.pop();
  for (const k of Object.keys(byCol)) byCol[k].sort((a, z) => a.deadline - z.deadline);
  const tallest = Math.max(1, ...Object.values(byCol).map((x) => x.length));

  return (
    <div className="noscroll" data-scroller style={{ overflowX: "auto", overscrollBehaviorX: "contain", paddingBottom: 4 }}>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols.length}, minmax(148px, 1fr))`, gap: 0, minWidth: 1160 }}>
        {cols.map((c, ci) => {
          const rows = byCol[c.key] ?? [];
          const over = c.key === "over";
          return (
            <div key={c.key} style={{
              borderRight: ci < cols.length - 1 ? "1px solid var(--color-line-2)" : undefined,
              background: over ? "var(--color-disputed-room)" : undefined,
              display: "grid", gridTemplateRows: "auto 1fr", minWidth: 0,
            }}>
              <div style={{
                padding: "10px 12px", borderBottom: `2px solid ${over ? "var(--color-disputed)" : "var(--color-line)"}`,
                display: "grid", gap: 2,
              }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: over ? "var(--color-disputed-deep)" : "var(--color-ink)" }}>{c.label}</span>
                <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{rows.length || "—"}</span>
              </div>
              <div style={{ display: "grid", gap: 6, padding: "10px 8px", alignContent: "start", minHeight: tallest * 64 + 20 }}>
                {rows.map((b, i) => {
                  const h = DOMAIN_HUE[b.domain];
                  const hrs = Math.round((b.deadline - NOW) / 36e5);
                  return (
                    <Link key={b.code} href={`/brick/${b.code}`} className="ln-slot" style={{
                      display: "block", background: h.room, color: h.deep,
                      borderLeft: `3px solid ${h.solid}`, borderRadius: "0 var(--r-xs) var(--r-xs) 0",
                      padding: "8px 10px", ["--delay" as string]: `${Math.min(300, (ci * 3 + i) * 18)}ms`,
                    }}>
                      <span style={{ display: "grid", gap: 3 }}>
                        <span style={{
                          fontSize: 13, fontWeight: 620, lineHeight: 1.25,
                          display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                        }}>{b.title}</span>
                        <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
                          <span className="fig" style={{ fontSize: 11.5, fontWeight: 750 }}>{mfig(totalGbp(b.consideration))}</span>
                          <span className="fig" style={{ fontSize: 10, color: "var(--room-ink-2)" }}>
                            {over ? `${Math.abs(Math.round(hrs / 24))}d over` : hrs < 48 ? `${hrs}h` : `${Math.round(hrs / 24)}d`}
                          </span>
                        </span>
                      </span>
                    </Link>
                  );
                })}
                {rows.length === 0 && (
                  <span style={{ fontSize: 11.5, color: over ? "var(--color-verified-deep)" : "var(--color-ink-3)", padding: "4px 2px", fontWeight: over ? 650 : 400 }}>
                    {over ? "none past its date" : "nothing"}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── NOBODY HAS LOOKED · attention, drawn ───────────────────────────────── */
export function Ignored({ bricks, median }: { bricks: Brick[]; median: number }) {
  const worst = Math.max(median, ...bricks.map((b) => b.opens), 1);
  const sorted = [...bricks].sort((a, z) => a.opens - z.opens);
  return (
    <div style={{ display: "grid", gap: 2 }}>
      <div className="ln-grid ln-head" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 190px 88px", gap: 16, padding: "0 4px 8px", alignItems: "end" }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>The job</span>
        <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
          Opens · the median is <span className="fig">{median}</span>
        </span>
        <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-ink-3)", textAlign: "right" }}>Price</span>
      </div>
      {sorted.map((b, i) => {
        const h = DOMAIN_HUE[b.domain];
        const pct = Math.max(2, (b.opens / worst) * 100);
        const medPct = (median / worst) * 100;
        return (
          <Link key={b.code} href={`/brick/${b.code}`} className="ln-row" style={{ display: "block" }}>
            <div className="ln-grid" style={{
              display: "grid", gridTemplateColumns: "minmax(0,1fr) 190px 88px", gap: 16, alignItems: "center",
              padding: "11px 4px", borderBottom: "1px solid var(--color-line-2)",
              ["--delay" as string]: `${Math.min(300, i * 22)}ms`,
            }}>
              <span style={{ display: "flex", gap: 10, alignItems: "center", minWidth: 0 }}>
                <span aria-hidden style={{ width: 4, height: 20, borderRadius: "var(--r-pill)", background: h.solid, flex: "0 0 auto" }} />
                <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
                  <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>
                    {b.code} · posted {ago(b.postedAt)}
                  </span>
                </span>
              </span>
              <span style={{ position: "relative", display: "block", height: 18 }}>
                <span aria-hidden style={{ position: "absolute", inset: "6px 0", borderRadius: "var(--r-pill)", background: "var(--color-sunk)" }} />
                <span aria-hidden className="grow-x" style={{
                  position: "absolute", left: 0, top: 6, bottom: 6, width: `${pct}%`,
                  borderRadius: "var(--r-pill)", background: h.solid, transformOrigin: "left center",
                }} />
                <span aria-hidden title={`median ${median}`} style={{
                  position: "absolute", left: `${medPct}%`, top: 0, bottom: 0, width: 2, background: "var(--color-ink)",
                }} />
                <span className="fig" style={{ position: "absolute", right: -2, top: 0, fontSize: 10, color: "var(--color-ink-3)", transform: "translateX(100%)", paddingLeft: 6 }}>
                  {b.opens}
                </span>
              </span>
              <span className="fig" style={{ fontSize: 13, fontWeight: 750, textAlign: "right", letterSpacing: "-0.02em" }}>{mfig(totalGbp(b.consideration))}</span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

/* ── BANDED GROUPS · paid without cash, and in your rooms ───────────────── */
export function Banded({
  bricks, by,
}: { bricks: Brick[]; by: "asset" | "room" }) {
  const groups: { id: string; name: string; note: string; hue: string; rows: Brick[] }[] = [];
  if (by === "asset") {
    for (const k of Object.keys(ASSET_LABEL) as AssetKind[]) {
      if (k === "cash") continue;
      const rows = bricks.filter((b) => b.consideration.some((p) => p.kind === k));
      if (rows.length) groups.push({
        id: k, name: ASSET_LABEL[k], hue: ASSET_HUE[k] ?? "var(--color-ink-3)", rows,
        note: `${rows.length} ${rows.length === 1 ? "job pays" : "jobs pay"} partly in ${ASSET_LABEL[k].toLowerCase()}`,
      });
    }
  } else {
    for (const s of SOCIETIES) {
      const rows = bricks.filter((b) => b.society === s.id);
      if (rows.length) groups.push({
        id: s.id, name: s.name, hue: "var(--color-brand)", rows,
        note: `posted inside ${s.name}, visible to you because you are in it`,
      });
    }
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {groups.map((g, gi) => (
        <section key={g.id} style={{ display: "grid", gap: 0, borderRadius: "var(--r-card)", overflow: "hidden", background: "var(--color-surface)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 14, alignItems: "baseline", padding: "14px 18px", background: "var(--color-sunk)" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              {/* §18 · `--r-2xs` is the rung below `--r-xs` that the grammar
                  was missing, so a 10px mark stops being a raw 3. */}
              <span aria-hidden style={{ width: 4, height: 15, borderRadius: "var(--r-2xs)", background: g.hue }} />
              <span className="display" style={{ fontSize: 20, letterSpacing: "-0.02em" }}>{g.name}</span>
            </span>
            <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{g.note}</span>
          </div>
          <div style={{ display: "grid" }}>
            {g.rows.slice(0, 8).map((b, i) => {
              const h = DOMAIN_HUE[b.domain];
              const share = b.consideration.filter((p) => p.kind !== "cash").reduce((t, p) => t + p.gbp, 0);
              const total = totalGbp(b.consideration);
              return (
                <Link key={b.code} href={`/brick/${b.code}`} className="ln-row" style={{ display: "block" }}>
                  <div className="ln-grid" style={{
                    display: "grid", gridTemplateColumns: "26px minmax(0,1fr) auto auto", gap: 14, alignItems: "center",
                    padding: "12px 18px", borderTop: i ? "1px solid var(--color-line-2)" : undefined,
                    ["--delay" as string]: `${Math.min(260, (gi * 4 + i) * 20)}ms`,
                  }}>
                    <DomainMark id={b.domain} size={26} />
                    <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                      <span style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
                      <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>{b.code} · {DOMAIN_BY_ID[b.domain].name}</span>
                    </span>
                    {by === "asset" && total > 0 && (
                      <span style={{ display: "grid", gap: 3, width: 96 }}>
                        <span style={{ display: "block", height: 6, borderRadius: "var(--r-pill)", background: "var(--color-sunk)", overflow: "hidden" }}>
                          <span className="grow-x" style={{ display: "block", height: "100%", width: `${Math.round((share / total) * 100)}%`, background: h.solid, transformOrigin: "left center" }} />
                        </span>
                        <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>{Math.round((share / total) * 100)}% not cash</span>
                      </span>
                    )}
                    <span className="fig" style={{ fontSize: 13, fontWeight: 750, letterSpacing: "-0.02em" }}>{mfig(total)}</span>
                  </div>
                </Link>
              );
            })}
            {g.rows.length > 8 && (
              <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", padding: "10px 18px", borderTop: "1px solid var(--color-line-2)" }}>
                and {g.rows.length - 8} more in this group
              </span>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}

/* ⛔ ROUND THREE §16 · DOMAIN HUES SPENT ON SOMETHING THAT IS NOT A FIELD.
   This mapped `equity → Front End violet`, `token → Amber`, `convertible →
   Azure` and four more — so on /market/barter the band headed **Equity** wore
   Front End's colour, and five pixels below it every row drew its bar in that
   BRICK'S OWN domain hue. The header and its own rows disagreed about what the
   colour meant inside one 96px column.

   SYSTEM-9 §② is one sentence: a hue means a FIELD. An asset kind is not a
   field — there are eight of them and twelve fields and no correspondence
   between the two — so it gets no hue. The band is named, ruled and counted
   like everything else in this product that is not a field, and the rows keep
   their own colour, which is now the only colour in the column and means what
   it means everywhere else. */
const ASSET_HUE: Partial<Record<AssetKind, string>> = {};

/* ── CAME BACK · a ledger, because that is what a return is ─────────────── */
export function Ledger({ bricks }: { bricks: Brick[] }) {
  return (
    <div style={{ display: "grid", gap: 0, borderRadius: "var(--r-card)", overflow: "hidden", background: "var(--color-surface)" }}>
      <div className="ln-grid ln-head" style={{
        display: "grid", gridTemplateColumns: "96px minmax(0,1.3fr) minmax(0,1fr) 128px 92px", gap: 14,
        padding: "11px 18px", background: "var(--color-ink)", color: "var(--color-paper)",
        fontSize: 11.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase",
      }}>
        <span>Row</span><span>What it was</span><span>Who held it</span><span>What happened</span><span style={{ textAlign: "right" }}>Price</span>
      </div>
      {bricks.map((b, i) => {
        const s = STATE_HUE[b.state];
        return (
          /* ⛔ ROUND 29 · N4 · THE ROW'S DOOR IS A COVER, NOT A WRAPPER. *An
             anchor around the whole row makes every person inside it
             unreachable, because an anchor inside an anchor is not HTML.*
             `globals.css`'s `.row-door` carries the idiom and its one cost. */
          <div key={b.code} className="ln-row card-link" style={{ display: "block" }}>
            <Link href={`/brick/${b.code}`} className="stretch" aria-label={`${b.code} — ${b.title}`} />
            <div className="ln-grid" style={{
              display: "grid", gridTemplateColumns: "96px minmax(0,1.3fr) minmax(0,1fr) 128px 92px", gap: 14, alignItems: "center",
              padding: "12px 18px", borderTop: i ? "1px solid var(--color-line-2)" : undefined,
              ["--delay" as string]: `${Math.min(280, i * 20)}ms`,
            }}>
              <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{b.code}</span>
              <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                <span style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
                <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>posted {date(b.postedAt)} · due {date(b.deadline)}</span>
              </span>
              {/* §AA4 · a 150px cell held names needing 202px, so "Callum
                  Fraser-Mackenzie" clipped mid-word and pushed the pill out of
                  its column. The cell shrinks and the name ellipsises inside it. */}
              {/* ⛔ ROUND 29 · N4 · THE PERSON IS A TARGET OF THEIR OWN, BESIDE
                  THE ROW'S. *`noLink` was correct for the markup — an anchor
                  inside an anchor is not HTML — and the markup was the problem:
                  58 of 58 faces on `/market` led nowhere.* **The row's own door
                  is now a cover (`.row-door-a`) and this cell sits above it,
                  which is refero `b64b8515`'s two-targets-by-position.** */}
              <span className="over" style={{ minWidth: 0, overflow: "hidden" }}>
                {b.holder
                  ? <span style={{ display: "block", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={MEMBER_NAME(b.holder)}>
                      <MemberName handle={b.holder} size={13} squareSize={20} />
                    </span>
                  : <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>nobody took it</span>}
              </span>
              <span style={{ fontSize: 11.5, fontWeight: 650, color: s.deep, background: s.room, borderRadius: "var(--r-pill)", padding: "4px 10px", justifySelf: "start", whiteSpace: "nowrap" }}>
                {b.state === "returned" ? "handed back" : "ran out of time"}
              </span>
              <span className="fig" style={{ fontSize: 13, fontWeight: 750, textAlign: "right", letterSpacing: "-0.02em" }}>{mfig(totalGbp(b.consideration))}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── MATCHED TO YOU · a ranked list carrying its own reasons ────────────── */
export function Ranked({
  matches, take, blockedBy,
}: {
  matches: { brick: Brick; score: number; reasons: { label: string; detail: string }[] }[];
  take?: boolean;
  /* §3 · the job standing between you and taking anything; see `BrickWall.tsx` */
  blockedBy?: string;
}) {
  const best = matches[0]?.score ?? 1;
  return (
    <div style={{ display: "grid", gap: 0, borderRadius: "var(--r-card)", overflow: "hidden", background: "var(--color-surface)" }}>
      {matches.map((m, i) => {
        const b = m.brick;
        const h = DOMAIN_HUE[b.domain];
        const pct = Math.round((m.score / Math.max(1, best)) * 100);
        const lead = i === 0;
        return (
          <Link key={b.code} href={`/brick/${b.code}`} className="ln-row" style={{ display: "block" }}>
            <div style={{
              display: "grid",
              gridTemplateColumns: "54px minmax(0,1fr) minmax(0,260px) 104px",
              gap: 18, alignItems: "center",
              padding: lead ? "22px 20px" : "15px 20px",
              borderTop: i ? "1px solid var(--color-line-2)" : undefined,
              background: lead ? h.room : undefined,
              ["--delay" as string]: `${Math.min(300, i * 24)}ms`,
            }}>
              {/* the rank, and how strong it is relative to the best one */}
              <span style={{ display: "grid", gap: 5, justifyItems: "start" }}>
                <span className="fig" style={{
                  fontSize: lead ? 32 : 20, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1,
                  color: lead ? h.deep : "var(--color-ink-3)",
                }}>{String(i + 1).padStart(2, "0")}</span>
                <span aria-hidden style={{ display: "block", width: 38, height: 4, borderRadius: "var(--r-pill)", background: lead ? "rgba(0,0,0,.12)" : "var(--color-sunk)", overflow: "hidden" }}>
                  <span className="grow-x" style={{ display: "block", height: "100%", width: `${pct}%`, background: h.solid, transformOrigin: "left center" }} />
                </span>
              </span>

              <span style={{ display: "grid", gap: 4, minWidth: 0 }}>
                <span style={{
                  fontSize: lead ? 20 : 15, fontWeight: lead ? 700 : 600, letterSpacing: "-0.02em", lineHeight: 1.22,
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: lead ? "normal" : "nowrap",
                }}>{b.title}</span>
                {/* ⛔ ROUND THREE · `--color-ink-4` USED AS TEXT, AND THE
                    PALETTE SAYS IN CAPITALS WHAT IT IS FOR: "MARKS, RULES AND
                    DISABLED. NEVER TEXT." Measured at 2.09:1 on the room, 11px,
                    on every non-lead row of the lens that recommends work —
                    the line carrying the job's code, its field and its deadline.
                    `--color-ink-3` is the quietest text this product has and it
                    is 5.5:1. */}
                <span className="fig" style={{ fontSize: 11.5, color: lead ? "var(--room-ink-2)" : "var(--color-ink-3)" }}>
                  {b.code} · {DOMAIN_BY_ID[b.domain].name} · closes {date(b.deadline)}
                </span>
              </span>

              <span style={{ display: "flex", gap: 5, flexWrap: "wrap", minWidth: 0 }}>
                {m.reasons.slice(0, lead ? 3 : 2).map((r, k) => (
                  <span key={k} title={r.detail} style={{
                    display: "inline-flex", alignItems: "center", gap: 5, height: 23, padding: "0 9px",
                    borderRadius: "var(--r-pill)", background: "var(--color-verified-room)", color: "var(--color-verified-deep)",
                    fontSize: 10, fontWeight: 650, whiteSpace: "nowrap", maxWidth: "100%", overflow: "hidden",
                  }}>
                    <span aria-hidden>✓</span>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{r.label}</span>
                  </span>
                ))}
              </span>

              <span style={{ display: "grid", gap: 4, justifyItems: "end" }}>
                <span className="fig" style={{ fontSize: lead ? 24 : 15, fontWeight: 800, letterSpacing: "-0.03em" }}>
                  {mfig(totalGbp(b.consideration))}
                </span>
                {(take || blockedBy) && (
                  <span className="bw-take" data-blocked={blockedBy ? "" : undefined} style={{
                    display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 32, padding: "0 12px",
                    textAlign: "center", lineHeight: 1.2,
                    borderRadius: "var(--r-xs)", fontSize: 13, fontWeight: 650,
                    background: blockedBy ? "var(--color-sunk)" : h.deep,
                    color: blockedBy ? "var(--color-ink-2)" : "#fff",
                  }}>{blockedBy ? `Clear ${blockedBy}` : "Take this"}</span>
                )}
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
