"use client";
import * as React from "react";

/* ─── ROUND 15 · §M8 · THE EXPORT PRODUCES A FILE ────────────────────────────

   The Network's objective 22, and the manifest's own admission: *"The export
   control is present and states what it would produce. No file is generated."*
   A control that describes a file it will not write is the same shape as the
   three rules this round found sitting unread in the types — the product says
   the thing and does not do the thing.

   ⛔ THE FILE IS BUILT IN THE BROWSER FROM DATA THE PAGE ALREADY HAS, which is
   the only honest way to do it here and also the better way: there is no
   server, so an export that round-tripped would be a lie about where the data
   lives. The page already holds every edge; this serialises what is on screen.

   ⛔ AND IT IS CSV, NOT JSON, for a reason the objective states itself —
   *"exported as data you own, consistent with the portable credential"*. A
   credential is something you hand to somebody who is not a developer. CSV
   opens in the thing they already have.

   ⚑ EVERY ROW NAMES THE JOB BEHIND IT. That is the product's whole claim about
   its own graph — an edge exists only where both parties ticked a job — and an
   export that dropped the job code would be a contact list, which is precisely
   what this graph is not. */

export type EdgeRow = {
  with: string;
  name: string;
  brick: string;
  field: string;
  at: string;
  gbp: number;
  role: "you delivered" | "they delivered";
};

function csv(rows: EdgeRow[]) {
  /* ⛔ QUOTED AND ESCAPED, because a member's name can hold a comma — "Vector &
     Vale, Ltd" would otherwise silently shift every column after it and the
     file would be wrong in a way nobody notices until it matters. */
  const cell = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ["handle", "name", "job", "field", "confirmed", "gbp", "direction"];
  return [head.join(","), ...rows.map((r) =>
    [r.with, r.name, r.brick, r.field, r.at, r.gbp, r.role].map(cell).join(","))].join("\n");
}

export function ExportSubgraph({ rows, who }: { rows: EdgeRow[]; who: string }) {
  const [done, setDone] = React.useState<number | null>(null);

  const save = () => {
    const blob = new Blob([csv(rows)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pantara-${who}-subgraph.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    /* revoke on the next task: revoking synchronously races the download in
       Safari and the file arrives empty */
    setTimeout(() => URL.revokeObjectURL(url), 0);
    setDone(rows.length);
  };

  return (
    <div style={{ display: "grid", gap: 9 }}>
      <button type="button" className="xp-go" onClick={save} disabled={!rows.length}>
        Export {rows.length} {rows.length === 1 ? "relationship" : "relationships"} as CSV
      </button>
      {done !== null && (
        <span className="xp-said">
          <b>{done} rows written</b> to <span className="fig">pantara-{who}-subgraph.csv</span>. Every row names the
          job the edge came from, so the file says why each relationship exists rather than only that it does.
        </span>
      )}
    </div>
  );
}
