import * as React from "react";
import Link from "next/link";
import { Label, Fig, Money, StateMark, MemberName, Seal, Chip, DomainMark, cx } from "./prim";
import { Deplete, SpringNum } from "./draw";
import { DOMAIN_BY_ID, JURISDICTION_NAME, DAY, NOW } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { totalGbp, until, ago, date } from "@/lib/fmt";
import { ASSET_LABEL } from "@/lib/types";
import type { Brick, ConsiderationPart } from "@/lib/types";
import { MEMBER_BY_HANDLE } from "@/lib/seed";

/* ── Consideration. Drawn as a proportioned bar, not written as a list. ─── */
export function Consideration({ parts, compactMode = true }: { parts: ConsiderationPart[]; compactMode?: boolean }) {
  const total = totalGbp(parts);
  const KIND_HUE: Record<string, string> = {
    cash: "var(--color-verified)", equity: "var(--color-d-fe)", token: "var(--color-d-it)",
    convertible: "var(--color-d-rs)", "revenue-share": "var(--color-d-tk)",
    introduction: "var(--color-d-ds)", "shelf-space": "var(--color-d-gr)", guarantee: "var(--color-d-cm)",
  };
  if (compactMode) {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, whiteSpace: "nowrap" }}
        title={parts.map((p) => `${ASSET_LABEL[p.kind]} · ${p.note}`).join("\n")}>
        <Money gbp={total} size={15} />
        {parts.length > 1 && (
          <span style={{ display: "inline-flex", width: 38, height: 6, borderRadius: 99, overflow: "hidden", gap: 2 }}>
            {parts.map((p, i) => (
              <span key={i} style={{ flex: p.gbp / (total || 1), background: KIND_HUE[p.kind], borderRadius: 99 }} />
            ))}
          </span>
        )}
      </span>
    );
  }
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", gap: 3, height: 14, borderRadius: 99, overflow: "hidden" }}>
        {parts.map((p, i) => (
          <span key={i} title={`${ASSET_LABEL[p.kind]} · ${p.note}`}
            style={{ flex: p.gbp / (total || 1), background: KIND_HUE[p.kind], borderRadius: 99, opacity: p.released ? 1 : 0.45 }} />
        ))}
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        {parts.map((p, i) => (
          <div key={i} style={{
            display: "grid", gridTemplateColumns: "10px minmax(0,1fr) auto", gap: 12, alignItems: "start",
            padding: "12px 14px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)",
          }}>
            <span style={{ width: 3, height: 14, borderRadius: 2, background: KIND_HUE[p.kind], marginTop: 5 }} />
            <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
              <span style={{ fontSize: 13.5, fontWeight: 650 }}>{ASSET_LABEL[p.kind]}</span>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>{p.note}</span>
              {(p.vesting || p.milestone) && (
                <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>
                  {p.vesting && `${p.vesting.months}-month vest · ${p.vesting.cliffMonths}-month cliff`}
                  {p.vesting && p.milestone && " · "}
                  {p.milestone && `Releases on ${p.milestone}`}
                </span>
              )}
            </span>
            <span style={{ display: "grid", gap: 4, justifyItems: "end" }}>
              <Money gbp={p.gbp} size={15} />
              <span style={{
                fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 99,
                background: p.released ? "var(--color-verified-room)" : "var(--color-open-room)",
                color: p.released ? "var(--color-verified)" : "var(--color-open)",
              }}>{p.released ? "Released" : "Held"}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── The brick card. The unit of the Market, My Work, a venture wall. ───── */
export function BrickCard({
  b, counterparty, showDeadline = true, wide,
}: { b: Brick; counterparty?: string; showDeadline?: boolean; wide?: boolean }) {
  const h = DOMAIN_HUE[b.domain];
  const u = until(b.deadline);
  const who = counterparty ?? (b.holder && b.holder !== b.issuer ? b.holder : b.issuer);
  const live = b.state === "held" || b.state === "open";
  const confirmed = b.state === "verified" || b.state === "settled";
  const totalDays = Math.max(1, Math.round((b.deadline - b.postedAt) / DAY));
  return (
    <Link href={`/brick/${b.code}`} style={{ display: "block", height: "100%" }}>
      <div className="hoverable" style={{
        background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: 18,
        display: "grid", gap: 13, alignContent: "start", height: "100%",
        position: "relative", overflow: "hidden",
      }}>
        {/* THE CONFIRMATION STRIKE. A job somebody else confirmed carries the
            mark's own passage on its edge — persimmon into confirm green — and
            draws it from the top on arrival. That gradient appears nowhere else
            in the product. */}
        <span aria-hidden className={confirmed ? "strike" : undefined} style={{
          position: "absolute", left: 0, top: 0, bottom: 0, width: confirmed ? 5 : 4,
          background: confirmed ? "linear-gradient(180deg, var(--color-brand), var(--color-verified))" : h.solid,
          transformOrigin: "top center",
        }} />
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, paddingLeft: 6 }}>
          <DomainMark id={b.domain} size={28} />
          <StateMark state={b.state} size="sm" />
        </div>
        <div style={{ display: "grid", gap: 5, paddingLeft: 6 }}>
          <span style={{
            fontSize: 15, fontWeight: 650, letterSpacing: "-0.02em", lineHeight: 1.3,
            display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
          }}>{b.title}</span>
          <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{b.code}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, paddingLeft: 6 }}>
          <Consideration parts={b.consideration} />
          {b.verifier && <Seal size={17} title="Confirmed by a third party" />}
        </div>
        {showDeadline && live && (
          <div style={{ display: "grid", gap: 6, paddingLeft: 6 }}>
            <Deplete elapsed={totalDays - u.days} total={totalDays} overdue={u.overdue} />
            <span style={{ fontSize: 12, color: u.overdue ? "var(--color-disputed)" : "var(--color-ink-3)" }}>
              {u.overdue ? `${Math.abs(u.days)} days over` : `${u.days} days left`}
            </span>
          </div>
        )}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, paddingLeft: 6 }}>
          <MemberName handle={who} size={12.5} squareSize={20} noLink />
          <span style={{ fontSize: 11.5, color: "var(--color-ink-4)" }}>
            <span className="fig">{b.opens}</span> opens
          </span>
        </div>
      </div>
    </Link>
  );
}

/* A compact row for dense lists, still coloured and still not a table. */
export function BrickRow({ b, counterparty, dense }: { b: Brick; counterparty?: string; dense?: boolean }) {
  const h = DOMAIN_HUE[b.domain];
  const who = counterparty ?? (b.holder && b.holder !== b.issuer ? b.holder : b.issuer);
  const u = until(b.deadline);
  return (
    <Link href={`/brick/${b.code}`}>
      <div className="brick-row hoverable" style={{
        display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto auto auto",
        gap: 14, alignItems: "center", padding: "12px 16px", borderRadius: "var(--r-sm)",
        background: "var(--color-surface)",
      }}>
        <DomainMark id={b.domain} size={30} />
        <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
          <span style={{ fontSize: 14, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
          <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-4)" }}>{b.code}</span>
            <MemberName handle={who} size={11.5} squareSize={16} noLink />
          </span>
        </span>
        <StateMark state={b.state} size="sm" />
        <Consideration parts={b.consideration} />
        <span className="hide-md" style={{ fontSize: 12, color: u.overdue ? "var(--color-disputed)" : "var(--color-ink-3)", minWidth: 62, textAlign: "right" }}>
          {["verified", "settled", "returned"].includes(b.state) ? "—" : u.overdue ? `${Math.abs(u.days)}d over` : `${u.days}d`}
        </span>
      </div>
    </Link>
  );
}

export function BrickCompact({ b, note }: { b: Brick; note?: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <BrickCard b={b} />
      {note}
    </div>
  );
}

export function Deadline({ ms, state }: { ms: number; state: Brick["state"] }) {
  const u = until(ms);
  if (["verified", "settled", "returned"].includes(state))
    return <span style={{ fontSize: 12, color: "var(--color-ink-4)" }}>—</span>;
  return (
    <span style={{ fontSize: 13, fontWeight: 600, color: u.overdue ? "var(--color-disputed)" : "var(--color-ink-2)", whiteSpace: "nowrap" }}>
      {u.overdue ? `${Math.abs(u.days)}d over` : `${u.days}d left`}
    </span>
  );
}

export function DomainTag({ id }: { id: Brick["domain"] }) { return <DomainMark id={id} withName />; }
export const BRICK_COLS = "";
export function BrickHead() { return null; }
