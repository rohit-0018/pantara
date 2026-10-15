// Small text helpers shared by queries.

/** A member's search term as a literal inside an ILIKE pattern: its own %, _ and \ no longer act as wildcards. */
export const likeTerm = (s: string | null | undefined) => (s ?? "").replace(/[\\%_]/g, (c) => `\\${c}`);
