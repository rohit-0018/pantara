import Link from "next/link";
import { Label, Money, Panel, Seal, MemberName, Empty, DomainMark } from "./prim";
import { SpringNum } from "./draw";
import { BRICKS, VERIFICATIONS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { DOMAIN_HUE } from "@/lib/palette";
import { totalGbp, date } from "@/lib/fmt";

/* The wall. Every line is work somebody else confirmed. The member cannot
   write a word of it — which is the whole point of the surface. */

export function Wall({ handle, limit, sealed }: { handle: string; limit?: number; sealed?: boolean }) {
  const rows = BRICKS
    .filter((b) => b.holder === handle && (b.state === "verified" || b.state === "settled"))
    .sort((a, z) => (z.verifiedAt ?? 0) - (a.verifiedAt ?? 0));
  const shown = limit ? rows.slice(0, limit) : rows.slice(0, 40);

  if (!rows.length) {
    return (
      <Empty title="No record yet">
        {MEMBER_BY_HANDLE[handle]?.name} has no confirmed deliveries. That is an absent history, not a poor
        one — and this page will not blur the two.
      </Empty>
    );
  }

  return (
    <div style={{ display: "grid", gap: 10 }}>
      {shown.map((b) => {
        const h = DOMAIN_HUE[b.domain];
        const redact = sealed && b.visibility !== "public";
        const v = VERIFICATIONS.find((x) => x.brick === b.code);
        const inner = (
          <div className="wall-row hoverable" style={{
            display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto auto",
            gap: 16, alignItems: "center", padding: "14px 18px",
            borderRadius: "var(--r-sm)", background: "var(--color-surface)",
            position: "relative", overflow: "hidden",
          }}>
            <span aria-hidden style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: "var(--color-verified)" }} />
            <span style={{ paddingLeft: 6 }}><DomainMark id={b.domain} size={32} /></span>
            <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
              <span style={{ fontSize: 14.5, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontStyle: redact ? "italic" : undefined, color: redact ? "var(--color-ink-3)" : undefined }}>
                {redact ? `${DOMAIN_BY_ID[b.domain].name} engagement — subject withheld` : b.title}
              </span>
              <span style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                {!redact && <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-4)" }}>{b.code}</span>}
                {b.verifier && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--color-ink-3)" }}>
                    <Seal size={13} /> checked by <MemberName handle={b.verifier} size={12} squareSize={16} noLink />
                  </span>
                )}
              </span>
            </span>
            <span className="hide-md" style={{ fontSize: 12, color: "var(--color-ink-4)" }}>{date(b.verifiedAt ?? b.deadline)}</span>
            {redact
              ? <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>band {bandOf(totalGbp(b.consideration))}</span>
              : <Money gbp={totalGbp(b.consideration)} size={15} />}
          </div>
        );
        return redact ? <div key={b.code}>{inner}</div> : <Link key={b.code} href={`/brick/${b.code}`}>{inner}</Link>;
      })}
      {rows.length > shown.length && (
        <span style={{ fontSize: 13, color: "var(--color-ink-3)", padding: "0 4px" }}>
          {rows.length - shown.length} more confirmed rows on this wall.
        </span>
      )}
    </div>
  );
}

export function bandOf(gbp: number) {
  if (gbp < 5_000) return "A · under £5k";
  if (gbp < 20_000) return "B · £5k–£20k";
  if (gbp < 60_000) return "C · £20k–£60k";
  if (gbp < 200_000) return "D · £60k–£200k";
  return "E · over £200k";
}
