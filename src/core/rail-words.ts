// How the host's fiat rail is paid, in words: card is named only where the card rail is on, so no screen promises a method it cannot take
// (design/22 E4). Server-only: reads the environment.
import { env } from "@/core/env";

export const cardOn = () => env().RAIL_FIAT === "stripe";
/** The payment kind "fiat" as a payer reads it. */
export const fiatWords = () => (cardOn() ? "bank, card or neobank" : "bank transfer, from any bank or neobank");
