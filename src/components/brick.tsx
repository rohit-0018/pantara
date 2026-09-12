import * as React from "react";
import Link from "next/link";
import { Micro, Fig, Money, StateMark, MemberName, Seal, Chip, cx } from "./prim";
import { DOMAIN_BY_ID, JURISDICTION_NAME } from "@/lib/taxonomy";
import { totalGbp, until, ago, date } from "@/lib/fmt";
import { ASSET_LABEL } from "@/lib/types";
import type { Brick, ConsiderationPart } from "@/lib/types";

/* ── Consideration. Each component typed separately and settled independently,
      so the price is never flattened into one number without saying so. ──── */
export function Consideration({ parts, compactMode = true }: { parts: ConsiderationPart[]; compactMode?: boolean }) {
  const total = totalGbp(parts);
  const mixed = parts.length > 1 || parts[0]?.kind !== "cash";
  if (compactMode) {
    return (
      <span style={{ display: "inline-flex", alignItems: "baseline", gap: 6, whiteSpace: "nowrap" }} title={parts.map((p) => `${ASSET_LABEL[p.kind]} · ${p.note}`).join("\n")}>
        <Money gbp={total} size={12.5} />
        {mixed && (
          <span style={{ display: "inline-flex", gap: 2, alignItems: "center" }}>
            {parts.map((p, i) => (
              <span key={i} className="micro" style={{
                fontSize: 9, padding: "0 3px", height: 13, lineHeight: "13px",
                border: "1px solid var(--color-rule)", color: "var(--color-ink-3)",
                background: p.released ? "var(--color-recess)" : "transparent",
              }}>{p.kind === "revenue-share" ? "rev" : p.kind.slice(0, 3)}</span>
            ))}
          </span>
        )}
      </span>
    );
  }
  return (
    <div style={{ display: "grid", gap: 0, border: "1px solid var(--color-rule)" }}>
      {parts.map((p, i) => (
        <div key={i} style={{
          display: "grid", gridTemplateColumns: "84px minmax(0,1fr) auto", gap: 10, alignItems: "baseline",
          padding: "8px 10px", borderBottom: i < parts.length - 1 ? "1px solid var(--color-rule-2)" : undefined,
        }}>
          <Micro>{ASSET_LABEL[p.kind]}</Micro>
          <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
            <span style={{ fontSize: 12.5 }}>{p.note}</span>
            {(p.vesting || p.milestone) && (
              <span style={{ fontSize: 11, color: "var(--color-ink-3)" }}>
                {p.vesting && `${p.vesting.months}-month vest, ${p.vesting.cliffMonths}-month cliff`}
                {p.vesting && p.milestone && " · "}
                {p.milestone && `Releases on: ${p.milestone}`}
              </span>
            )}
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Money gbp={p.gbp} size={12.5} />
            <Micro as="span" style={{ color: p.released ? "var(--color-seal)" : "var(--color-ink-4)" }}>
              {p.released ? "Released" : "Held"}
            </Micro>
          </span>
        </div>
      ))}
    </div>
  );
}

export function Deadline({ ms, state }: { ms: number; state: Brick["state"] }) {
  const u = until(ms);
  const done = ["verified", "settled", "returned"].includes(state);
  if (done) return <Micro as="span" style={{ color: "var(--color-ink-4)" }}>—</Micro>;
  return (
    <span style={{ display: "inline-flex", alignItems: "baseline", gap: 5, whiteSpace: "nowrap" }}>
      <Fig value={u.overdue ? Math.abs(u.days) : u.days} size={12.5} weight={u.overdue ? 560 : 450} />
      <span className="micro" style={{ color: u.overdue ? "var(--color-ink)" : "var(--color-ink-3)" }}>
        {u.overdue ? "d over" : "d"}
      </span>
    </span>
  );
}

/* ── The brick, in small form. Wire objective 11. ────────────────────────── */
export function BrickCompact({ b, note }: { b: Brick; note?: React.ReactNode }) {
  return (
    <Link href={`/brick/${b.code}`} style={{ display: "block" }}>
      <div style={{
        border: "1px solid var(--color-rule)", background: "var(--color-panel)",
        display: "grid", gridTemplateColumns: "3px minmax(0,1fr)",
      }} className="row-hover">
        <span style={{ background: b.state === "verified" || b.state === "settled" ? "var(--color-seal)" : "var(--color-ink-4)", opacity: b.state === "settled" ? 0.5 : 1 }} />
        <div style={{ padding: "9px 11px", display: "grid", gap: 6, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "space-between" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
              <Fig value={b.code} size={11.5} weight={560} />
              <Micro as="span" style={{ color: "var(--color-ink-4)" }}>{DOMAIN_BY_ID[b.domain].name}</Micro>
            </span>
            <StateMark state={b.state} showRule={false} />
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 500, lineHeight: 1.35, overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
            {b.title}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "space-between" }}>
            <Consideration parts={b.consideration} />
            <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
              {b.verifier && <Seal size={11} />}
              <Micro as="span" style={{ color: "var(--color-ink-4)" }}>
                <span className="fig" style={{ letterSpacing: 0 }}>{b.opens}</span> opens
              </Micro>
            </span>
          </div>
          {note}
        </div>
      </div>
    </Link>
  );
}

/* ── The table row. The atom of the Market, My Work and every list. ─────── */
export const BRICK_COLS = "88px minmax(0,1fr) 108px 104px 118px 62px";

export function BrickHead({ extra }: { extra?: React.ReactNode }) {
  return (
    <div className="brick-row" style={{
      display: "grid", gridTemplateColumns: BRICK_COLS, gap: 14, alignItems: "center",
      height: 28, padding: "0 12px", background: "var(--color-recess)",
      borderBottom: "1px solid var(--color-rule)", position: "sticky", top: "var(--topbar)", zIndex: 5,
    }}>
      <Micro>Code</Micro>
      <Micro>Work</Micro>
      <Micro>State</Micro>
      <Micro>Consideration</Micro>
      <Micro className="hide-md">Counterparty</Micro>
      <Micro style={{ textAlign: "right" }}>Due</Micro>
      {extra}
    </div>
  );
}

export function BrickRow({
  b, counterparty, dense,
}: { b: Brick; counterparty?: string; dense?: boolean }) {
  const who = counterparty ?? (b.holder && b.holder !== b.issuer ? b.holder : b.issuer);
  return (
    <Link href={`/brick/${b.code}`}>
      <div className="brick-row row-hover" style={{
        display: "grid", gridTemplateColumns: BRICK_COLS, gap: 14, alignItems: "center",
        height: dense ? 30 : 34, padding: "0 12px",
        borderBottom: "1px solid var(--color-rule-2)",
      }}>
        <Fig value={b.code} size={11.5} weight={500} />
        <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span className="fig" title={DOMAIN_BY_ID[b.domain].name}
            style={{ fontSize: 9.5, fontWeight: 600, padding: "1px 3px", background: "var(--color-recess)", color: "var(--color-ink-3)", flex: "0 0 auto" }}>
            {b.domain}
          </span>
          <span style={{ fontSize: 12.5, fontWeight: 450, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
          {b.society && <Micro as="span" style={{ color: "var(--color-ink-4)", flex: "0 0 auto" }}>room</Micro>}
          {b.splitWith && <Micro as="span" style={{ color: "var(--color-ink-4)", flex: "0 0 auto" }}>split</Micro>}
        </span>
        <StateMark state={b.state} />
        <Consideration parts={b.consideration} />
        <span className="hide-md" style={{ minWidth: 0 }}>
          <MemberName handle={who} size={12} squareSize={14} noLink />
        </span>
        <span style={{ textAlign: "right" }}><Deadline ms={b.deadline} state={b.state} /></span>
      </div>
    </Link>
  );
}

export function DomainTag({ id }: { id: Brick["domain"] }) {
  const d = DOMAIN_BY_ID[id];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }} title={d.gloss}>
      <span className="fig" style={{ fontSize: 10, fontWeight: 600, padding: "1px 3px", background: "var(--color-ink)", color: "var(--color-panel)" }}>{d.id}</span>
      <Micro as="span">{d.name}</Micro>
    </span>
  );
}
