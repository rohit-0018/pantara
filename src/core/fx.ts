// About what a figure is in the member's own currency (Settings, "Currency"): the day's ECB reference rates, per euro, kept in fx_rates by
// the fx.refresh job. Pure conversion here; nothing held, sent or charged is ever converted, only said beside its own figure.
import { cache } from "react";
import { db } from "@/core/db/client";
import { convertMinor, type Rates } from "./fx-pure";
import { fmt } from "./money";
export { convertMinor, type Rates } from "./fx-pure";

/** The kept rates, once a request. Empty when none were fetched yet: then no figure says another currency. */
export const fxRates = cache(async (): Promise<Rates> => {
  const rows = await db().selectFrom("fx_rates").select(["currency", "per_eur"]).execute();
  if (!rows.length) return {};
  const r: Rates = { EUR: 1 };
  for (const x of rows) r[x.currency] = Number(x.per_eur);
  if (r.USD) r.USDC = r.USD;
  return r;
});


/** " (about $1,240)" in the member's currency when a figure is in another one, for sentences; "" when it is theirs or no rate is kept. */
export async function aboutIn(minor: bigint | number | string, from: string, to: string | undefined): Promise<string> {
  if (!to || to === from) return "";
  const v = convertMinor(minor, from, to, await fxRates());
  return v === null ? "" : ` (about ${fmt(v, to)})`;
}
