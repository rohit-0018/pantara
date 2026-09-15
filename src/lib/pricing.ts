/* ⛔ ONE PRICE, IN ONE PLACE.

   An agent found Operator and House priced twice, product-wide and 41% and 78%
   apart: /premium said £34 and £180, while the switcher and both House gates
   said £48 and £320. A product that quotes two prices for the same thing is not
   making a mistake about a number, it is making a mistake about what it is.

   Every surface that names a price reads it from here. */
export const PRICE_OF = {
  standard: { amount: 0, label: "Free, and whole", per: "and whole", short: "Free" },
  operator: { amount: 48, label: "£48 a month", per: "a month", short: "£48" },
  house: { amount: 320, label: "£320 a month", per: "a month", short: "£320" },
} as const;

export type PaidTier = keyof typeof PRICE_OF;
