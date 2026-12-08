"use client";
// Price and currency together, so the hint under the price names the currency chosen (clarity review, 2026-10-15). The price is
// held by the form around it, which can fill it from the typical price.
import { useState } from "react";
import { Field, Input, Select } from "@/ui/prim";
import { toMinor, takeRateSays } from "@/core/money";

export function PriceAndCurrency({ price, onPrice, currency, currencies }: { price: string; onPrice: (p: string) => void; currency?: string; currencies: readonly string[] }) {
  const [cur, setCur] = useState(currency ?? "GBP");
  // what the buyer pays on top, as it is typed (Take-Rate §3 display); a USDC job is held by the escrow under the old fee until its rail changes
  const minor = cur === "USDC" ? null : toMinor(price.replace(/,/g, "").trim());
  const says = minor !== null && minor > 0n ? takeRateSays(minor, cur) : null;
  return (
    <>
      <Field label="Price" hint={says ? `${says}.` : undefined}><Input name="price" value={price} onChange={(e) => onPrice(e.target.value)} inputMode="decimal" required className="font-mono text-[16px]" /></Field>
      <Field label="Currency"><Select name="currency" value={cur} onChange={(e) => setCur(e.target.value)}>{currencies.map((c) => <option key={c}>{c}</option>)}</Select></Field>
    </>
  );
}
