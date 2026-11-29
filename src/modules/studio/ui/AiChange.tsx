"use client";
// "Request a change" (client feedback 2026-11-08): the change is sized and priced first, and only runs once the member confirms that price.
// The box is the Studio's own (call 2026-11-26, 19:10: "Why is this box different to the box in projects? Why is this box different to the
// box in Studio?"): agent/ui/ChatBox with its own paperclip in its own place, no sentence over it, no word of a price it does not charge
// (18:40: "Why is it free? It's not free"). Files go with the change (19:06: "Include request to change. Again, we don't have the document
// upload"): a picked file is priced with the words, kept sealed with the change, and read by Pantara AI when it makes it.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/ui/prim";
import { ChatBox } from "@/modules/agent/ui/ChatBox";
import { useFormCompany } from "@/ui/FormCompany";
import { sizeAiChangeAction, changeAiWorkAction } from "@/app/_actions/studio-ai";
import { send } from "./ai-send";
import type { Picked } from "@/modules/agent/ui/Attach";

type Quote = { quoteId: string; size: "small" | "big" | "remake"; credits: number; why: string };
const SIZE_WORDS = { small: "Small tweak", big: "Bigger change", remake: "Full remake" } as const;
const credits = (n: number) => (n ? ` · ${n} credit${n === 1 ? "" : "s"}` : "");

/** What the box says under a picked file. */
export const FILES_NOTE = "Goes with this change: Pantara AI uses it when it makes the next version. Kept only with the change, shown to nobody.";

export function AiChange({ workId, prices, inPanel = false, initial }: { workId: string; prices: { small: number; big: number; remake: number }; /** in the side panel, which names it already */ inPanel?: boolean; /** an ask put back in the box ("Try this change again") */ initial?: string }) {
  const router = useRouter();
  const as = useFormCompany();
  const [ask, setAsk] = useState(initial ?? "");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [sent, setSent] = useState<string[]>([]); // the files priced with this change, named beside its price
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const size = (files: Picked[]) => start(async () => {
    setErr(null);
    const out = await send(sizeAiChangeAction, { workId, ask, ...(files.length ? { files: JSON.stringify(files.map((f) => ({ name: f.name, data: f.data }))) } : {}) }, as);
    if (out.ok) { setQuote(out.shows as Quote); setSent(files.map((f) => f.name)); } else setErr(out.says);
  });
  const confirm = () => quote && start(async () => {
    const out = await send(changeAiWorkAction, { quoteId: quote.quoteId }, as);
    if (out.ok && out.href) router.push(out.href);
    else if (!out.ok) { setErr(out.says); if (out.code === "stale" || out.code === "not-found") setQuote(null); } // a stale price is asked again, not pressed again (design/38 #28)
  });
  const priced = prices.small + prices.big + prices.remake > 0;

  return (
    <section id="change" aria-labelledby="change-h" className="grid gap-2.5 scroll-mt-24">
      <h2 id="change-h" className={inPanel ? "sr-only" : "text-[15px] font-semibold text-ink"}>Request a change</h2>
      {/* the Studio's own box (one chat box everywhere, design/11), paperclip and all; sending asks for the price of the words first */}
      {!quote && <ChatBox value={ask} onChange={(v) => { setAsk(v); setQuote(null); }} onSend={(files) => size(files)} busy={pending} min={3} maxLength={1000} label="What should change?" sendLabel="See the price" rows={1}
        placeholder="What should change? Make the mark rounder, add a section on pricing…" attach={{ cost: 0 }} attachNote={FILES_NOTE}
        left={priced && !inPanel ? <span className="truncate">Tweak {prices.small} · change {prices.big} · remake {prices.remake} credits</span> : undefined} />}
      {/* a narrow panel says the prices on their own line, never under the box's buttons */}
      {!quote && priced && inPanel && <p className="text-[12px] text-ink-3 tabular-nums">Tweak {prices.small} · change {prices.big} · remake {prices.remake} credits</p>}
      <div aria-live="polite" className="grid gap-2">
        {quote ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[14px] text-ink"><b>{SIZE_WORDS[quote.size]}{credits(quote.credits)}.</b> <span className="text-ink-2">{quote.why}</span>{sent.length > 0 && <span className="text-ink-2"> With {sent.join(", ")}.</span>}</p>
            <Button type="button" size="sm" tone="dark" onClick={confirm} aria-disabled={pending || undefined} disabled={pending}>{pending ? "Starting…" : `Make the change${credits(quote.credits)}`}</Button>
            <Button type="button" size="sm" tone="quiet" onClick={() => setQuote(null)}>Not now</Button>
          </div>
        ) : null}
        {err && <p role="alert" className="text-[13px] text-disputed-deep">{err}</p>}
      </div>
    </section>
  );
}
