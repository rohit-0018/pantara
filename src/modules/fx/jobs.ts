// fx.refresh: the ECB's reference rates for the currencies Pantara takes, once a day (Frankfurter, the ECB's daily figures, no key). A
// failed fetch keeps yesterday's rates; the figures beside prices say about, never exactly.
import { registerJob } from "@/core/jobs";
import { db } from "@/core/db/client";
import { CURRENCIES } from "@/core/money";

let fetchImpl: typeof fetch = fetch;
export function setFxFetchForTests(f: typeof fetch | null) { fetchImpl = f ?? fetch; }

export const FX_SOURCE = "https://api.frankfurter.dev/v1/latest?base=EUR";

registerJob("fx.refresh", async () => {
  const want = CURRENCIES.filter((c) => c !== "EUR" && c !== "USDC");
  const res = await fetchImpl(`${FX_SOURCE}&symbols=${want.join(",")}`, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`fx source answered ${res.status}`);
  const body = (await res.json()) as { date?: string; rates?: Record<string, number> };
  const day = body.date && /^\d{4}-\d{2}-\d{2}$/.test(body.date) ? body.date : new Date().toISOString().slice(0, 10);
  for (const c of want) {
    const v = body.rates?.[c];
    if (typeof v !== "number" || !(v > 0)) continue;
    await db().insertInto("fx_rates").values({ currency: c, per_eur: String(v), day, fetched_at: new Date() })
      .onConflict((oc) => oc.column("currency").doUpdateSet({ per_eur: String(v), day, fetched_at: new Date() })).execute();
  }
});
