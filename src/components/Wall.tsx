import Link from "next/link";
import { Micro, Fig, Money, Panel, PanelHead, Seal, MemberName, Empty, Chip } from "./prim";
import { BRICKS, VERIFICATIONS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { totalGbp, date } from "@/lib/fmt";

/* The wall. Every line is a job the platform watched being finished and
   confirmed by somebody other than the person who did it, dated and signed by
   the party who checked it. It is derived from the record; nothing here is
   typed by the member, which is the whole point of the surface. */

export function Wall({ handle, limit, sealed }: { handle: string; limit?: number; sealed?: boolean }) {
  const rows = BRICKS
    .filter((b) => b.holder === handle && (b.state === "verified" || b.state === "settled"))
    .sort((a, z) => (z.verifiedAt ?? 0) - (a.verifiedAt ?? 0));
  const shown = limit ? rows.slice(0, limit) : rows;

  if (rows.length === 0) {
    return (
      <Empty title="No record yet">
        {MEMBER_BY_HANDLE[handle]?.name} has no verified deliveries. That is an absent history, not a poor one — the two
        are different facts and this surface will not blur them.
      </Empty>
    );
  }

  return (
    <div>
      <div className="wall-row" style={{
        display: "grid", gridTemplateColumns: "82px minmax(0,1fr) 96px 150px 74px",
        gap: 14, padding: "0 12px", height: 28, alignItems: "center",
        background: "var(--color-recess)", borderBottom: "1px solid var(--color-rule)",
      }}>
        <Micro>Code</Micro><Micro>Work</Micro><Micro>Price</Micro>
        <Micro>Checked by</Micro><Micro style={{ textAlign: "right" }}>Dated</Micro>
      </div>
      {shown.map((b, i) => {
        const v = VERIFICATIONS.find((x) => x.brick === b.code);
        /* The sealed record: a confidential engagement leaves a redacted line whose
           counterparty class, price band and verification survive. */
        const redact = sealed && b.visibility !== "public";
        return (
          <Link key={b.code} href={redact ? "#" : `/brick/${b.code}`}>
            <div className="wall-row row-hover" style={{
              display: "grid", gridTemplateColumns: "82px minmax(0,1fr) 96px 150px 74px",
              gap: 14, padding: "0 12px", height: 34, alignItems: "center",
              borderBottom: "1px solid var(--color-rule-2)",
              borderLeft: "2px solid var(--color-seal)",
            }}>
              {redact ? <Micro style={{ color: "var(--color-ink-4)" }}>sealed</Micro> : <Fig value={b.code} size={11.5} />}
              <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                <span className="fig" style={{ fontSize: 9.5, fontWeight: 600, padding: "1px 3px", background: "var(--color-recess)", color: "var(--color-ink-3)", flex: "0 0 auto" }}>{b.domain}</span>
                <span style={{ fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: redact ? "var(--color-ink-3)" : undefined, fontStyle: redact ? "italic" : undefined }}>
                  {redact ? `${DOMAIN_BY_ID[b.domain].name} engagement, subject withheld` : b.title}
                </span>
                <Seal size={11} />
              </span>
              {redact
                ? <Micro style={{ color: "var(--color-ink-3)" }}>band {bandOf(totalGbp(b.consideration))}</Micro>
                : <Money gbp={totalGbp(b.consideration)} size={12} />}
              <span style={{ minWidth: 0 }}>
                {b.verifier && <MemberName handle={b.verifier} size={11.5} squareSize={13} noLink />}
              </span>
              <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)", textAlign: "right" }}>{date(b.verifiedAt ?? b.deadline)}</span>
            </div>
          </Link>
        );
      })}
      {limit && rows.length > limit && (
        <div style={{ padding: "9px 12px" }}>
          <Micro style={{ color: "var(--color-ink-3)" }}>{rows.length - limit} more verified rows</Micro>
        </div>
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
