"use client";
// "Request a change" (client feedback 2026-11-08): the change is sized and priced first, and only runs once the member confirms that price.
// The box is the Studio's own (call 2026-11-26, 19:10: "Why is this box different to the box in projects? Why is this box different to the
// box in Studio?"): agent/ui/ChatBox with its own paperclip in its own place, no sentence over it, no word of a price it does not charge
// (18:40: "Why is it free? It's not free"). Files do not go with a change yet (19:06: "we don't have the document upload"): a picked file
// shows under the box with the box's own chips, which say so (`attachNote`), and the price is asked for the words alone.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/ui/prim";
import { ChatBox } from "@/modules/agent/ui/ChatBox";
import { useFormCompany } from "@/ui/FormCompany";
import { sizeAiChangeAction, changeAiWorkAction } from "@/app/_actions/studio-ai";
import { send } from "./ai-send";

type Quote = { quoteId: string; size: "small" | "big" | "remake"; credits: number; why: string };
const SIZE_WORDS = { small: "Small tweak", big: "Bigger change", remake: "Full remake" } as const;
const credits = (n: number) => (n ? ` · ${n} credit${n === 1 ? "" : "s"}` : "");

/** What the box says under a picked file: a change takes words alone for now. */
export const FILES_NOTE = "Coming soon: files go with a change request";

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
  const priced = prices.small + prices.big + prices.remake > 0;

  return (
    <section id="change" aria-labelledby="change-h" className="grid gap-2.5 scroll-mt-24">
      <h2 id="change-h" className="text-[15px] font-semibold text-ink">Request a change</h2>
      {/* the Studio's own box (one chat box everywhere, design/11), paperclip and all; sending asks for the price of the words first */}
      {!quote && <ChatBox value={ask} onChange={(v) => { setAsk(v); setQuote(null); }} onSend={() => size()} busy={pending} min={3} maxLength={1000} label="What should change?" sendLabel="See the price" rows={1}
        placeholder="What should change? Make the mark rounder, add a section on pricing…" attach={{ cost: 0 }} attachNote={FILES_NOTE}
        left={priced ? <span className="truncate">Tweak {prices.small} · change {prices.big} · remake {prices.remake} credits</span> : undefined} />}
      <div aria-live="polite" className="grid gap-2">
        {quote ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[14px] text-ink"><b>{SIZE_WORDS[quote.size]}{credits(quote.credits)}.</b> <span className="text-ink-2">{quote.why}</span></p>
            <Button type="button" size="sm" tone="dark" onClick={confirm} aria-disabled={pending || undefined} disabled={pending}>{pending ? "Starting…" : `Make the change${credits(quote.credits)}`}</Button>
            <Button type="button" size="sm" tone="quiet" onClick={() => setQuote(null)}>Not now</Button>
          </div>
        ) : null}
        {err && <p role="alert" className="text-[13px] text-disputed-deep">{err}</p>}
      </div>
    </section>
  );
}
