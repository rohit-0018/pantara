import * as React from "react";
import Link from "next/link";
import { IdentitySquare } from "./IdentitySquare";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { standingOf, earnedFace } from "@/lib/standing";
import { money } from "@/lib/fmt";
import type { BrickState } from "@/lib/types";

export const cx = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

/* ── Micro-label. The primary labelling device. mono + GT Planar role. ───── */
export function Micro({
  children, className, as: As = "div", style,
}: { children: React.ReactNode; className?: string; as?: React.ElementType; style?: React.CSSProperties }) {
  return <As className={cx("micro", className)} style={style}>{children}</As>;
}

/* ── Figure. Every number is monospace, tabular, and split from its unit. ── */
export function Fig({
  value, unit, size = 13, weight = 500, dim, className, prefix,
}: { value: string | number; unit?: string; size?: number; weight?: number; dim?: boolean; className?: string; prefix?: string }) {
  return (
    <span className={cx("fig", className)} style={{ fontSize: size, fontWeight: weight, color: dim ? "var(--color-ink-3)" : undefined, whiteSpace: "nowrap" }}>
      {prefix && <span style={{ color: "var(--color-ink-3)", fontSize: size * 0.82 }}>{prefix}</span>}
      {value}
      {unit && <span style={{ fontSize: size * 0.72, color: "var(--color-ink-3)", marginLeft: 1 }}>{unit}</span>}
    </span>
  );
}

export function Money({ gbp, size = 13, weight = 500 }: { gbp: number; size?: number; weight?: number }) {
  const { figure, unit } = money(gbp);
  return <Fig value={figure} unit={unit} size={size} weight={weight} prefix="£" />;
}

/* ── State grammar. One across all seventeen surfaces. ────────────────────
   A state is a micro-label plus a left rule. Only `verified` carries hue,
   because verification is the only thing in this product that a colour means. */

export const STATE_META: Record<BrickState, { label: string; rule: string; ink: string; weight: number }> = {
  open:      { label: "Open",      rule: "var(--color-ink-4)",  ink: "var(--color-ink-2)", weight: 2 },
  held:      { label: "Held",      rule: "var(--color-ink-2)",  ink: "var(--color-ink)",   weight: 2 },
  delivered: { label: "Delivered", rule: "var(--color-ink)",    ink: "var(--color-ink)",   weight: 3 },
  verified:  { label: "Verified",  rule: "var(--color-seal)",   ink: "var(--color-seal)",  weight: 3 },
  settled:   { label: "Settled",   rule: "var(--color-seal)",   ink: "var(--color-ink-2)", weight: 2 },
  disputed:  { label: "Disputed",  rule: "var(--color-ink)",    ink: "var(--color-ink)",   weight: 4 },
  expired:   { label: "Expired",   rule: "var(--color-rule)",   ink: "var(--color-ink-3)", weight: 2 },
  returned:  { label: "Returned",  rule: "var(--color-rule)",   ink: "var(--color-ink-3)", weight: 2 },
};

export function StateMark({ state, showRule = true }: { state: BrickState; showRule?: boolean }) {
  const m = STATE_META[state];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}>
      {showRule && (
        <span style={{
          width: m.weight, height: 11, background: m.rule, flex: "0 0 auto",
          ...(state === "settled" ? { opacity: 0.5 } : {}),
        }} />
      )}
      <span className="micro" style={{ color: m.ink, letterSpacing: "0.085em" }}>{m.label}</span>
    </span>
  );
}

/* ── The seal. Verification, and nothing else. ───────────────────────────── */
export function Seal({ size = 13, struck = false, title }: { size?: number; struck?: boolean; title?: string }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 16 16"
      style={{ display: "block", flex: "0 0 auto", ...(struck ? { animation: "seal-in 320ms cubic-bezier(0.2,0,0,1) both" } : {}) }}
      role={title ? "img" : undefined} aria-hidden={!title}
    >
      {title && <title>{title}</title>}
      <circle cx="8" cy="8" r="7" fill="none" stroke="var(--color-seal)" strokeWidth="1.5" />
      <path d="M4.6 8.3l2.3 2.3 4.5-4.9" fill="none" stroke="var(--color-seal)" strokeWidth="1.8" strokeLinecap="square" />
    </svg>
  );
}

/* ── Member name. Carries the identity square and any earned ink. ────────── */
export function MemberName({
  handle, size = 13, showHandle, square = true, squareSize = 16, bold, noLink,
}: { handle: string; size?: number; showHandle?: boolean; square?: boolean; squareSize?: number; bold?: boolean; noLink?: boolean }) {
  const m = MEMBER_BY_HANDLE[handle];
  if (!m) return <span className="fig" style={{ fontSize: size }}>@{handle}</span>;
  const s = standingOf(handle);
  const face = earnedFace(s.delivered);
  const house = handle === "pantara";
  const inner = (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0 }}>
      {square && <IdentitySquare handle={handle} size={squareSize} />}
      <span style={{
        fontSize: size, fontWeight: bold ? 560 : 500,
        color: house ? "var(--color-house)" : face ? face.ink : "var(--color-ink)",
        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        textDecoration: m.removed ? "line-through" : undefined,
      }}>{m.name}</span>
      {showHandle && <span className="fig" style={{ fontSize: size * 0.88, color: "var(--color-ink-3)" }}>@{handle}</span>}
    </span>
  );
  if (noLink) return inner;
  return <Link href={`/record/${handle}`} style={{ minWidth: 0 }} className="hover:opacity-70 transition-opacity">{inner}</Link>;
}

/* ── Chip. The one place radius is 9999px. Linear Changelog role. ────────── */
export function Chip({
  children, active, onClick, count, href, tone = "quiet", title,
}: {
  children: React.ReactNode; active?: boolean; onClick?: () => void; count?: number;
  href?: string; tone?: "quiet" | "solid" | "seal" | "house"; title?: string;
}) {
  const style: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", gap: 6, height: 24, padding: "0 10px",
    borderRadius: "var(--r-chip)", fontSize: 12, fontWeight: 500, whiteSpace: "nowrap",
    border: "1px solid",
    transition: "background-color var(--d-fast) var(--ease-out), border-color var(--d-fast) var(--ease-out), color var(--d-fast) var(--ease-out)",
    ...(tone === "solid" || active
      ? { background: "var(--color-ink)", color: "var(--color-panel)", borderColor: "var(--color-ink)" }
      : tone === "seal"
      ? { background: "var(--color-seal-dim)", color: "var(--color-seal)", borderColor: "transparent" }
      : tone === "house"
      ? { background: "var(--color-house-dim)", color: "var(--color-house)", borderColor: "transparent" }
      : { background: "transparent", color: "var(--color-ink-2)", borderColor: "var(--color-rule)" }),
  };
  const inner = (
    <>
      {children}
      {count !== undefined && (
        <span className="fig" style={{ fontSize: 11, opacity: active || tone === "solid" ? 0.7 : 1, color: active || tone === "solid" ? "inherit" : "var(--color-ink-3)" }}>{count}</span>
      )}
    </>
  );
  if (href) return <Link href={href} style={style} title={title}>{inner}</Link>;
  return <button type="button" onClick={onClick} style={style} title={title}>{inner}</button>;
}

/* ── Button. Flat, square, no shadow. mono's ghost treatment. ────────────── */
export function Btn({
  children, onClick, tone = "ghost", size = "md", href, disabled, title, full, type,
}: {
  children: React.ReactNode; onClick?: () => void; tone?: "ghost" | "solid" | "quiet" | "danger";
  size?: "sm" | "md"; href?: string; disabled?: boolean; title?: string; full?: boolean;
  type?: "button" | "submit";
}) {
  const h = size === "sm" ? 26 : 32;
  const style: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
    height: h, padding: size === "sm" ? "0 10px" : "0 14px", borderRadius: 0,
    fontSize: size === "sm" ? 12 : 13, fontWeight: 500, whiteSpace: "nowrap",
    width: full ? "100%" : undefined,
    border: "1px solid",
    opacity: disabled ? 0.4 : 1, cursor: disabled ? "not-allowed" : "pointer",
    transition: "background-color var(--d-fast) var(--ease-out), color var(--d-fast) var(--ease-out), border-color var(--d-fast) var(--ease-out)",
    ...(tone === "solid"
      ? { background: "var(--color-ink)", color: "var(--color-panel)", borderColor: "var(--color-ink)" }
      : tone === "quiet"
      ? { background: "transparent", color: "var(--color-ink-2)", borderColor: "transparent" }
      : tone === "danger"
      ? { background: "transparent", color: "var(--color-ink)", borderColor: "var(--color-ink)" }
      : { background: "var(--color-panel)", color: "var(--color-ink)", borderColor: "var(--color-rule)" }),
  };
  if (href && !disabled) return <Link href={href} style={style} title={title}>{children}</Link>;
  return <button type={type ?? "button"} onClick={onClick} disabled={disabled} style={style} title={title}>{children}</button>;
}

/* ── Panel. 2px radius, hairline border, never a shadow. ─────────────────── */
export function Panel({
  children, className, pad = true, style,
}: { children: React.ReactNode; className?: string; pad?: boolean; style?: React.CSSProperties }) {
  return (
    <div
      className={className}
      style={{
        background: "var(--color-panel)", border: "1px solid var(--color-rule)",
        borderRadius: "var(--r-panel)", padding: pad ? "var(--pad)" : 0, ...style,
      }}
    >{children}</div>
  );
}

export function PanelHead({
  title, right, sub,
}: { title: React.ReactNode; right?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
      padding: "0 12px", height: 34, borderBottom: "1px solid var(--color-rule)",
      background: "var(--color-recess)",
    }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, minWidth: 0 }}>
        <Micro as="span" style={{ color: "var(--color-ink-2)" }}>{title}</Micro>
        {sub && <span style={{ fontSize: 11, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</span>}
      </div>
      {right}
    </div>
  );
}

/* ── Section heading. Authority from size and tracking, never from weight. ─ */
export function H({
  level = 2, children, sub, right,
}: { level?: 1 | 2 | 3; children: React.ReactNode; sub?: React.ReactNode; right?: React.ReactNode }) {
  const sizes = { 1: "var(--t-h1)", 2: "var(--t-h2)", 3: "var(--t-h3)" } as const;
  const lh = { 1: "var(--lh-h1)", 2: "var(--lh-h2)", 3: "var(--lh-h3)" } as const;
  const tr = { 1: "-0.022em", 2: "-0.018em", 3: "-0.012em" } as const;
  const Tag = (`h${level}` as unknown) as React.ElementType;
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
      <div style={{ minWidth: 0 }}>
        <Tag style={{ fontSize: sizes[level], lineHeight: lh[level], letterSpacing: tr[level], fontWeight: 520, margin: 0 }}>
          {children}
        </Tag>
        {sub && <div style={{ fontSize: 12.5, color: "var(--color-ink-2)", marginTop: 5, maxWidth: "72ch" }}>{sub}</div>}
      </div>
      {right}
    </div>
  );
}

/* ── The refusal. Printed, never hidden. Used wherever the record is silent. */
export function Refusal({ children, label = "The record does not hold this" }: { children: React.ReactNode; label?: string }) {
  return (
    <div style={{
      borderLeft: "2px solid var(--color-ink)", background: "var(--color-recess)",
      padding: "10px 12px", display: "grid", gap: 4,
    }}>
      <Micro style={{ color: "var(--color-ink)" }}>{label}</Micro>
      <div style={{ fontSize: 12.5, color: "var(--color-ink-2)", maxWidth: "76ch" }}>{children}</div>
    </div>
  );
}

/* ── An empty case that reads as empty, not as a low score. ──────────────── */
export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div style={{ padding: "36px 16px", textAlign: "center", display: "grid", gap: 6, justifyItems: "center" }}>
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
        <rect x="1" y="1" width="20" height="20" fill="none" stroke="var(--color-rule)" strokeDasharray="2 3" />
      </svg>
      <Micro style={{ color: "var(--color-ink-2)", marginTop: 4 }}>{title}</Micro>
      {children && <div style={{ fontSize: 12.5, color: "var(--color-ink-3)", maxWidth: "52ch" }}>{children}</div>}
    </div>
  );
}

/* A chevron that is a shape, not a rotated border. */
export function Chev({ open, size = 8 }: { open?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 8 8" aria-hidden
      style={{ display: "block", flex: "0 0 auto", transform: open ? "rotate(90deg)" : "none", transition: "transform var(--d-fast) var(--ease-out)" }}>
      <path d="M2.5 1L6 4L2.5 7" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="square" />
    </svg>
  );
}
