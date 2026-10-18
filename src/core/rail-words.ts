// How the host's fiat rail is paid, in words: card is named only where the card rail is on, so no screen promises a method it cannot take
// (design/22 E4). Server-only: reads the environment.
import { env } from "@/core/env";
import { CURRENCIES, type Currency } from "@/core/money";

export const cardOn = () => env().RAIL_FIAT === "stripe";
/** The payment kind "fiat" as a payer reads it. */
export const fiatWords = () => (cardOn() ? "bank, card or neobank" : "bank transfer, from any bank or neobank");

/** RAIL_CRYPTO=off takes USDC off every form, filter and new payout destination; holds already in USDC still settle (26 Q-5). */
export const cryptoOn = () => env().RAIL_CRYPTO !== "off";
export const currenciesOn = (): Currency[] => CURRENCIES.filter((c) => c !== "USDC" || cryptoOn());
/** The sentence that refuses a new USDC price or payment kind while the USDC rail is off, or null. */
export const cryptoOffSays = (currency: string, kinds: readonly string[] = []): string | null =>
  cryptoOn() || (currency !== "USDC" && !kinds.includes("usdc")) ? null : "USDC is not taken on Pantara right now. Price it in GBP, EUR or USD.";
