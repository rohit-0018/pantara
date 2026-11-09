// The raise fee (Capital Tab doc, 2026-10-26; design/calls/2026-10-26-kirill-money-docs.md §5): a flat £1,000 Pantara charges when a raise is
// posted, the same whatever the amount and never refunded on the outcome; House includes two free raises for life. A flat fee only: never a
// success fee, a share of the raise or a fee per investment, and investors' money never passes through Pantara (the raise holds nothing).
// Pure constants, read by client components too; the charge itself is acts/raise.ts.

export const RAISE_FEE = { minor: 100000n, currency: "GBP" } as const;
/** House raises free for life, per company (Capital Tab: "House includes two free raises for life"). */
export const HOUSE_FREE_RAISES = 2;
export const RAISE_FIELD = "CP";
