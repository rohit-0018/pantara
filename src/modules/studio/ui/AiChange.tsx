"use client";
// "Request a change" (client feedback 2026-11-08): the change is sized and priced first, and only runs once the member confirms that price.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/ui/prim";
import { ChatBox } from "@/modules/agent/ui/ChatBox";
import { useFormCompany } from "@/ui/FormCompany";
import { sizeAiChangeAction, changeAiWorkAction } from "@/app/_actions/studio-ai";
import { send } from "./ai-send";

type Quote = { quoteId: string; size: "small" | "big" | "remake"; credits: number; why: string };
const SIZE_WORDS = { small: "Small tweak", big: "Bigger change", remake: "Full remake" } as const;

export function AiChange({ workId, prices }: { workId: string; prices: { small: number; big: number; remake: number } }) {
  const router = useRouter();
  const as = useFormCompany();
  const [ask, setAsk] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const size = () => start(async () => {
    setErr(null);
    const out = await send(sizeAiChangeAction, { workId, ask }, as);
    if (out.ok) setQuote(out.shows as Quote); else setErr(out.says);
  });
  const confirm = () => quote && start(async () => {
    const out = await send(changeAiWorkAction, { quoteId: quote.quoteId }, as);
    if (out.ok && out.href) router.push(out.href); else if (!out.ok) setErr(out.says);
  });

  return (
    <section aria-labelledby="change-h" className="grid gap-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="change-h" className="text-[15px] font-semibold text-ink">Request a change</h2>
        <p className="text-[12.5px] text-ink-3">{prices.small + prices.big + prices.remake ? "Priced before anything is spent. Renaming and recolouring are free." : "Free: your company's own model key pays for changes."}</p>
      </div>
      {/* the Studio's own box as the Studio draws it (user 2026-11-24: one chat box everywhere; 2026-11-26: on the page, not inside a card);
          sending asks for the price first */}
      {!quote && <ChatBox value={ask} onChange={(v) => { setAsk(v); setQuote(null); }} onSend={size} busy={pending} min={3} maxLength={1000} label="What should change?" sendLabel="See the price" rows={1}
        placeholder="What should change? Make the mark rounder, add a section on pricing…" left={prices.small + prices.big + prices.remake ? `Small tweak ${prices.small} · bigger change ${prices.big} · full remake ${prices.remake} credits` : undefined} />}
      <div aria-live="polite" className="grid gap-2">
        {quote ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[14px] text-ink"><b>{SIZE_WORDS[quote.size]} · {quote.credits ? `${quote.credits} credit${quote.credits === 1 ? "" : "s"}` : "free"}.</b> <span className="text-ink-2">{quote.why}</span></p>
            <Button type="button" size="sm" tone="dark" onClick={confirm} aria-disabled={pending || undefined} disabled={pending}>{pending ? "Starting…" : `Make the change · ${quote.credits ? `${quote.credits} credit${quote.credits === 1 ? "" : "s"}` : "free"}`}</Button>
            <Button type="button" size="sm" tone="quiet" onClick={() => setQuote(null)}>Not now</Button>
          </div>
        ) : null}
        {err && <p role="alert" className="text-[13px] text-disputed-deep">{err}</p>}
      </div>
    </section>
  );
}
