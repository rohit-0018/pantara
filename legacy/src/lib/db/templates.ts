/* ─── ROUND 24 · H2 · THE TEMPLATE LIBRARY, READ FROM THE TABLE ─────────────

   ⛔ **THE TABLE AND ONLY THE TABLE.** *His ruling: a template is a ROW. There
   is no fallback to `cut/starters.ts` — that module is an input to `db:seed`,
   and a runtime fallback to it would make a template a file with extra steps.*
   **With `templates` empty the library is empty and the cutter refuses**, which
   is a state `npm run cutter` drives rather than a state nobody has seen.

   ⚑ IT IS `db/jobs.ts`'s SHAPE, and the cache rule is `db/overlay.ts`'s: the
   version is shared across bundles, the applied promise is this module's own.
   *Round 23 §② is why, and it is not restated here.*                          */
import { sql } from "./pg";
import { overlay } from "./overlay";
import type { Template } from "../cut/types";
import type { DomainId } from "../types";

type Row = {
  label: string; title: string; domain: string; matches: string;
  rows: unknown; source: string; confidence: number;
};

/** ⛔ MODULE-LEVEL AND READ SYNCHRONOUSLY, like every other record in this
 *  product. `cutter.ts` is pure and 200 call sites' worth of habit says a
 *  record is an array you can read, not a promise you have to thread. */
export const TEMPLATES: Template[] = [];

async function load(): Promise<void> {
  const rows = await sql<Row>(
    `select label, title, domain, matches, rows, source, confidence from templates order by confidence desc, label`);
  TEMPLATES.length = 0;
  for (const r of rows) {
    /* PGlite returns `jsonb` already parsed; a driver that hands back text is
       the case this line exists for, and it is one `typeof`. */
    const parsed = typeof r.rows === "string" ? JSON.parse(r.rows) : r.rows;
    TEMPLATES.push({
      label: r.label, title: r.title, domain: r.domain as DomainId,
      matches: String(r.matches).toLowerCase().split(/\s+/).filter(Boolean),
      rows: parsed as Template["rows"],
      source: r.source, confidence: Number(r.confidence),
    });
  }
}

const O = overlay("templates", load);
export const hydrateTemplates = O.hydrate;
/** an operator writing one up, or `H3` turning a correction into one. */
export const refreshTemplates = O.refresh;
