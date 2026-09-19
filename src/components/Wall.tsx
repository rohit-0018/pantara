import Link from "next/link";
import { Label, Money, Panel, Seal, MemberName, Empty } from "./prim";
import { SpringNum } from "./draw";
import { MoreWall } from "./MoreWall";
import { BRICKS, APPROVALS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { DOMAIN_HUE } from "@/lib/palette";
import { totalGbp, date } from "@/lib/fmt";

/* The wall. Every line is work both parties ticked. The member cannot
   write a word of it — which is the whole point of the surface. */

/* ⛔ ROUND 10 · §AO1 · FORTY ROWS BECAME TWELVE AND A PRESS, and the reason is
   his complaint measured. *"Too much information on one page."* Driven on
   /record/ines at 1440: the page is 7.6 screens and **the wall is 2,643px of
   it — thirty-eight per cent of the whole record.** Forty rows of a
   hundred-and-forty-three, which is neither the summary a visitor wants nor
   the archive an owner does.

   Twelve, then the rest on a press. `components/MoreWall.tsx` is `BRIEF-14`'s
   own answer to exactly this on /market, where sixty job cards in one column
   were 9,331px — the same fault, the same fix, and the rest stays IN THE DOM
   so nothing is withheld and the control says how many. */
export function Wall({ handle, limit, sealed }: { handle: string; limit?: number; sealed?: boolean }) {
  const rows = BRICKS
    .filter((b) => b.holder === handle && (b.state === "verified" || b.state === "settled"))
    .sort((a, z) => (z.verifiedAt ?? 0) - (a.verifiedAt ?? 0));
  const FIRST = 12;
  const shown = limit ? rows.slice(0, limit) : rows.slice(0, 40);
  const press = !limit && rows.length > FIRST;

  if (!rows.length) {
    return (
      <Empty title="No record yet">
        {MEMBER_BY_HANDLE[handle]?.name} has no confirmed deliveries. An absent history is not a poor one.
      </Empty>
    );
  }

  const row = (b: typeof rows[number]) => {
        const h = DOMAIN_HUE[b.domain];
        const redact = sealed && b.visibility !== "public";
        const v = APPROVALS.find((x) => x.brick === b.code);
        const inner = (
          <div className="wall-row hoverable" style={{
            display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto auto",
            gap: 16, alignItems: "center", padding: "14px 18px",
            /* ⛔ ROUND 14 · S3 · A HUNDRED AND FORTY-THREE FILLED ROWS AND A
               TILE THAT SPELLS THE CODE BESIDE IT. Two separate repetitions on
               one row: the ground, which is on every row of a wall where every
               row is confirmed and therefore distinguishes none of them; and a
               32px domain tile reading "DS" eight pixels from a code reading
               "DS-0535" — the tile's two letters ARE the code's first two
               characters. The twelve hues are the product's signature and they
               are NOT lost: the colour moves onto the code, which is where the
               letters were going to be read anyway, and the confirmed rule
               stays at the left edge. */
            borderRadius: 0, background: "transparent",
            boxShadow: "inset 0 -1px 0 var(--color-line-2)",
            position: "relative", overflow: "hidden",
          }}>
            <span aria-hidden style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: "var(--color-verified)" }} />
            <span aria-hidden style={{ paddingLeft: 6, width: 10, height: 10, borderRadius: 3, background: h.solid, marginLeft: 6 }} />
            <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
              <span style={{ fontSize: 15, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontStyle: redact ? "italic" : undefined, color: redact ? "var(--color-ink-3)" : undefined }}>
                {redact ? `${DOMAIN_BY_ID[b.domain].name} engagement — subject withheld` : b.title}
              </span>
              <span style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                {!redact && <span className="fig" style={{ fontSize: 11.5, fontWeight: 650, color: h.deep }}>{b.code}</span>}
                {b.approvals.issuer && b.approvals.holder && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11.5, color: "var(--color-ink-3)" }}>
                    <Seal size={13} /> accepted by <MemberName handle={b.issuer} size={11.5} squareSize={16} noLink />
                  </span>
                )}
              </span>
            </span>
            <span className="hide-md" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{date(b.verifiedAt ?? b.deadline)}</span>
            {redact
              ? <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>band {bandOf(totalGbp(b.consideration))}</span>
              : <Money gbp={totalGbp(b.consideration)} size={15} />}
          </div>
        );
    return redact ? <div key={b.code}>{inner}</div> : <Link key={b.code} href={`/brick/${b.code}`}>{inner}</Link>;
  };

  const tail = rows.length - shown.length;
  const body = (
    <div style={{ display: "grid", gap: 10 }}>
      {(press ? shown.slice(0, FIRST) : shown).map(row)}
      {!press && tail > 0 && (
        <span style={{ fontSize: 13, color: "var(--color-ink-3)", padding: "0 4px" }}>
          {tail} more confirmed rows on this wall.
        </span>
      )}
    </div>
  );

  if (!press) return body;
  return (
    <MoreWall
      count={shown.length - FIRST}
      first={body}
      rest={
        <div style={{ display: "grid", gap: 10 }}>
          {shown.slice(FIRST).map(row)}
          {tail > 0 && (
            <span style={{ fontSize: 13, color: "var(--color-ink-3)", padding: "0 4px" }}>
              {tail} more confirmed rows on this wall.
            </span>
          )}
        </div>
      }
    />
  );
}

export function bandOf(gbp: number) {
  if (gbp < 5_000) return "A · under £5k";
  if (gbp < 20_000) return "B · £5k–£20k";
  if (gbp < 60_000) return "C · £20k–£60k";
  if (gbp < 200_000) return "D · £60k–£200k";
  return "E · over £200k";
}
