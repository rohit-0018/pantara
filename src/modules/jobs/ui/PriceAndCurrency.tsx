"use client";
// Price and currency together, so the hint under the price names the currency chosen (clarity review, 2026-10-15).
import { useState } from "react";
import { Field, Input, Select } from "@/ui/prim";

const UNIT: Record<string, string> = { GBP: "pounds", EUR: "euros", USD: "dollars", USDC: "USDC" };

export function PriceAndCurrency({ price, currency, currencies }: { price?: string; currency?: string; currencies: readonly string[] }) {
  const [cur, setCur] = useState(currency ?? "GBP");
  return (
    <>
      <Field label="Price" hint={`In ${UNIT[cur] ?? cur}: 1250 or 1250.50.`}><Input name="price" defaultValue={price ?? ""} inputMode="decimal" required /></Field>
      <Field label="Currency"><Select name="currency" value={cur} onChange={(e) => setCur(e.target.value)}>{currencies.map((c) => <option key={c}>{c}</option>)}</Select></Field>
    </>
  );
}
