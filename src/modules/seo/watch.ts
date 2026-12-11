// What a weekly site check says (client call 2026-12-07: monitoring that speaks when something changes). Pure: no database, no network.
import type { Finding } from "./analyse";

/** The most sites one company has checked every week: the same few a desk shows. */
export const MAX_WATCHED = 3;
export const WATCH_MS = 7 * 24 * 3600_000;

export type Change = { broke: Finding[]; fixed: Finding[] };
/** What fails now and did not before, and what came right. A site check the earlier scan did not have (one added since) counts as broken when
 *  it fails, or its first news would never be told; a market it did not have is the member's own change, not the site's. */
export function changeOf(before: Finding[], now: Finding[]): Change {
  const was = new Map(before.filter((f) => !f.note).map((f) => [f.key, f.ok]));
  const own = now.filter((f) => !f.note);
  return {
    broke: own.filter((f) => !f.ok && (was.get(f.key) ?? !f.market)),
    fixed: own.filter((f) => f.ok && was.get(f.key) === false),
  };
}

/** The notice for a change, or null when nothing moved: what broke first, then what came right, each in the check's own words. */
export function changeNotice(host: string, c: Change): { title: string; body: string } | null {
  if (!c.broke.length && !c.fixed.length) return null;
  const says = (fs: Finding[]) => fs.slice(0, 4).map((f) => f.says).join(" ") + (fs.length > 4 ? ` And ${fs.length - 4} more.` : "");
  return c.broke.length
    ? { title: `${c.broke.length} check${c.broke.length === 1 ? "" : "s"} on ${host} now fail${c.broke.length === 1 ? "s" : ""}`, body: `${says(c.broke)}${c.fixed.length ? ` Came right: ${says(c.fixed)}` : ""}` }
    : { title: `${host} improved`, body: says(c.fixed) };
}
