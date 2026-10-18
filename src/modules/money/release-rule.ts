// "Released, not yet confirmed": both ticks are in (released or split) but the rail or an operator has not confirmed the transfer
// (rail_release_ref is null). Shown as "being confirmed", in the ledger's balance but not payable (design/22 E8). One rule (26 Q-25).
import { sql, type RawBuilder, type SqlBool } from "kysely";

export const RELEASED_STATES = ["released", "split"] as const;
/** SQL for a hold row aliased `h` (or another alias). */
export const releasePendingSql = (h = "h"): RawBuilder<SqlBool> => sql<SqlBool>`(${sql.ref(`${h}.state`)} in ('released', 'split') and ${sql.ref(`${h}.rail_release_ref`)} is null)`;
/** The same rule on a row already read. */
export const isReleasePending = (r: { state: string; rail_release_ref: string | null }) => (RELEASED_STATES as readonly string[]).includes(r.state) && !r.rail_release_ref;
