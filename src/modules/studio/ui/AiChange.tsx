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
    <section aria-labelledby="change-h" className="rounded-[20px] bg-surface p-5 grid gap-3">
      <h2 id="change-h" className="text-[15px] font-semibold text-ink">Request a change</h2>
      <p className="text-[12px] text-ink-2">{prices.small + prices.big + prices.remake ? <>You see the price before anything is spent: a small tweak is {prices.small} credits, a bigger change {prices.big}, a full remake {prices.remake}. Renaming and recolouring above are free.</> : "Changes are free: your company's own model key pays for them, and renaming and recolouring above are free too."}</p>
      {/* the Studio's own box, mic and all (user 2026-11-24: one chat box everywhere); sending asks for the price first */}
      {!quote && <ChatBox value={ask} onChange={(v) => { setAsk(v); setQuote(null); }} onSend={size} busy={pending} min={3} maxLength={1000} label="What should change?" sendLabel="See the price"
        placeholder="What should change? For example: make the mark rounder, or add a section on pricing." left="You see the price before anything is spent" />}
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
