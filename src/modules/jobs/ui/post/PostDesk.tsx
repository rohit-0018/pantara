"use client";
// Post a job as five steps a person thinks in (what you need, what done means, price and deadline, who sees it and how it is paid, how
// its card looks), redrawn for the user's ask of 2026-12-01 ("redevelop the form in a better UI/UX way"): each step a card that says
// whether it is done, every box the house input and the field a choosing bar ("use consistent input bars"), the price drawn against what
// settled here, the choices as cards that say what they mean. Beside the steps, the card the job becomes, drawn live, and the
// steps as a list ticking as they fill; the Post button rides along the bottom so it is never a long scroll away. Inputs stay plain form
// fields with their old names; the card is read from the form itself on every change, so nothing here holds a second copy of the job.
import { useCallback, useRef, useState } from "react";
import { ActForm, type FormAction } from "@/ui/ActForm";
import { Field, Input, Textarea } from "@/ui/prim";
import { CURRENCIES, fmt, toDecimalString, toMinor } from "@/core/money";
import type { Hue } from "@/ui/proto";
import type { FormValues } from "../JobForm";
import type { TypicalRow } from "../../queries";
import { CARD_BGS } from "../card-bg";
import { FieldPicker } from "./FieldPicker";
import { Checks } from "./Checks";
import { PriceDeadline } from "./PriceDeadline";
import { SeePay } from "./SeePay";
import { CardPreview, type Live } from "./CardPreview";
import { CardBgPicker } from "./CardBgPicker";

type FieldOpt = { id: string; name: string; open: boolean; hue: Hue };
type TypeOpt = { code: string; field_id: string; name: string };
type State = "done" | "needed" | "optional";

const TICK = <svg aria-hidden viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-[13px]"><path d="m2.5 6.2 2.3 2.3 4.7-5" /></svg>;
const SAYS: Record<State, string> = { done: "Done", needed: "Needed", optional: "Optional" };
const SEE: Record<string, string> = { public: "Everyone", members: "Members only", society: "One society" };
const HOLD: Record<string, string> = { on_accept: "held when taken", on_post: "held from posting", none: "paid outside Pantara" };

/** A step: its number (a tick once done), its title and line, and whether it is done, still needed or optional, said in words. */
function Step({ n, title, sub, state, children }: { n: number; title: string; sub?: string; state: State; children: React.ReactNode }) {
  return (
    <section id={`step-${n}`} aria-labelledby={`step-${n}-h`} className="post-step scroll-mt-[96px] rounded-[22px] bg-surface p-5 md:p-7 grid gap-5 min-w-0" data-state={state} style={{ "--i": n } as React.CSSProperties}>
      <div className="flex items-start gap-3.5">
        <span key={`n-${state}`} aria-hidden className="post-step-n">{state === "done" ? TICK : n}</span>
        <div className="grid gap-1 min-w-0 flex-1">
          <h2 id={`step-${n}-h`} className="font-display font-[800] text-[21px] tracking-[-0.03em] leading-tight text-ink">{title}</h2>
          {sub && <p className="text-[13px] text-ink-2 max-w-[62ch]">{sub}</p>}
        </div>
        <span key={`s-${state}`} className="post-step-state">{SAYS[state]}</span>
      </div>
      {children}
    </section>
  );
}

// the price is read from the form, which holds this keystroke; the `price` state in the change handler's closure is the render
// before it (typing 1250 showed £125). Only a value set from code (the typical price) is passed in, before the box has it.
const readLive = (f: HTMLFormElement, price?: string): Live => {
  const d = new FormData(f);
  const s = (k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : "");
  return {
    title: s("title").trim(), fieldId: s("fieldId"), typeCode: s("jobTypeCode"), price: price ?? s("price"), currency: s("currency") || "GBP", deadline: s("deadline"),
    criteria: d.getAll("criteria").map(String).map((c) => c.trim()).filter(Boolean), visibility: s("visibility") || "public", hold: s("hold") || "on_accept",
    kinds: d.getAll("kinds").map(String), upfront: s("upfrontPct"), societyId: s("societyId"), invite: s("inviteCompany"), cardBg: s("cardBg"), competition: d.get("competition") === "on",
  };
};

/** Over 10,000 in its currency with under seven days to go: posting is allowed, but a $232k pool due tomorrow could not be taken (2026-10-23). */
export function rushed(price: string, deadline: string, now = Date.now()): boolean {
  const p = Number(price.replace(/[,\s]/g, "")); const d = deadline ? new Date(deadline).getTime() : NaN;
  return p > 10_000 && !Number.isNaN(d) && d - now < 7 * 86_400_000;
}

/** The price that settled for this type, else this field, in this currency; thin under three settled jobs. */
function typicalFor(rows: TypicalRow[], live: Live, fields: FieldOpt[], types: TypeOpt[]) {
  const field = fields.find((f) => f.id === live.fieldId);
  if (!field) return null;
  const type = live.typeCode ? rows.find((r) => r.fieldId === field.id && r.typeCode === live.typeCode && r.currency === live.currency) : undefined;
  if (type?.p50) return { row: type, of: types.find((t) => t.code === live.typeCode)?.name ?? field.name };
  const whole = rows.find((r) => r.fieldId === field.id && r.typeCode === null && r.currency === live.currency);
  return { row: whole ?? null, of: field.name };
}

export function PostDesk({ action, submit, values, fields, jobTypes, societies, hidden, secondary, typical, code, offer = false, fiatLabel = "bank transfer, from any bank or neobank", crypto = true, currencies = CURRENCIES, ownHandle }: {
  /** the poster's own handle: the card says so when the job is offered to it */ ownHandle?: string | null;
  /** draw "Offer it to one company instead": a handle there sends it to that company alone (26 C-11; SPEC L149) */ offer?: boolean;
  /** the host's fiat rail in words (core/rail-words): card only where it is taken */ fiatLabel?: string;
  /** RAIL_CRYPTO: USDC offered as a currency and a way to pay only while the rail is on (26 Q-5) */ crypto?: boolean; currencies?: readonly string[];
  action: FormAction; submit: string; values: FormValues; fields: FieldOpt[]; jobTypes: TypeOpt[]; societies: { id: string; name: string }[];
  hidden?: Record<string, string>; secondary?: React.ReactNode; typical: TypicalRow[]; code?: string;
}) {
  const terms = values.paymentTerms ?? {};
  const [price, setPrice] = useState(values.price ?? "");
  const [live, setLive] = useState<Live>({
    title: values.title ?? "", fieldId: values.fieldId ?? "", typeCode: values.jobTypeCode ?? "", price: values.price ?? "", currency: values.currency ?? "GBP",
    deadline: values.deadline ?? "", criteria: (values.criteria ?? []).map((c) => c.text).filter(Boolean), visibility: values.visibility ?? "public",
    hold: terms.hold ?? "on_accept", kinds: terms.kinds ?? ["fiat"], upfront: String(terms.upfrontPct ?? 0), societyId: values.societyId ?? "", cardBg: values.cardBg ?? "",
  });
  const wrap = useRef<HTMLDivElement>(null);
  const read = useCallback((p?: string) => { const f = wrap.current?.querySelector("form"); if (f) setLive(readLive(f, p)); }, []);
  const choose = (p: string) => { setPrice(p); read(p); };
  const t = typicalFor(typical, live, fields, jobTypes);
  const field = fields.find((f) => f.id === live.fieldId);
  const typeName = jobTypes.find((x) => x.code === live.typeCode)?.name;
  const minor = live.price ? toMinor(live.price.replace(/,/g, "")) : null;
  const society = societies.find((s) => s.id === (live.societyId || values.societyId || societies[0]?.id))?.name;
  const picture = live.cardBg ? CARD_BGS.find((b) => String(b.id) === live.cardBg)?.name ?? "A picture" : "Field colours";
  // the five steps, each with whether it is done and, once it is, what it says in a line
  const steps: { n: number; title: string; state: State; line: string }[] = [
    { n: 1, title: "What you need", state: live.title && field ? "done" : "needed", line: field ? [field.name, typeName].filter(Boolean).join(" · ") : "A title and a field" },
    { n: 2, title: "What done means", state: live.criteria.length ? "done" : "needed", line: live.criteria.length ? `${live.criteria.length} check${live.criteria.length === 1 ? "" : "s"}` : "At least one check" },
    { n: 3, title: "Price and deadline", state: minor !== null && minor > 0n ? "done" : "needed", line: minor !== null && minor > 0n ? fmt(minor, live.currency) : "A price" },
    { n: 4, title: "Who sees it and how it is paid", state: "done", line: `${live.invite?.trim() ? "One company" : live.visibility === "society" && society ? society : SEE[live.visibility] ?? live.visibility} · ${HOLD[live.hold] ?? live.hold}` },
    { n: 5, title: "How its card looks", state: "optional", line: picture },
  ];
  const left = steps.filter((s) => s.state === "needed").length;
  const preview = <CardPreview ownHandle={ownHandle} live={live} field={field} typeName={typeName} code={code} society={society} />;

  return (
    <div ref={wrap} onChange={() => read()} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px] items-start">
      {/* the button row (ActForm's last row) rides along the bottom of the window while the steps scroll */}
      <ActForm action={action} submit={submit} tone="brand" className="post-form grid gap-4 min-w-0" after={<>{secondary}<span className="post-left">{left ? `${left} step${left === 1 ? "" : "s"} still needed` : "Every step it needs is filled in"}</span></>}>
        {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <Step n={1} title="What you need" sub="Say it the way you would brief someone. The field decides who sees it first and what it is priced against." state={steps[0]!.state}>
          <Field label="Title"><Input name="title" defaultValue={values.title ?? ""} maxLength={160} required placeholder="Index the bridge events into a public dashboard" autoComplete="off" /></Field>
          <Field label="What it is" hint="In plain words: what is in, what is out, what it is built against."><Textarea name="description" defaultValue={values.description ?? ""} rows={4} maxLength={8000} /></Field>
          <FieldPicker fields={fields} jobTypes={jobTypes} fieldId={values.fieldId} jobTypeCode={values.jobTypeCode} onPick={() => read()} />
        </Step>
        <Step n={2} title="What done means" sub={`Checks you can both make at handover: a number, a document, a passing run.${code ? "" : " They are fixed once somebody accepts it."}`} state={steps[1]!.state}>
          <Checks initial={(values.criteria ?? []).map((c) => c.text)} onChange={() => read()} />
        </Step>
        <Step n={3} title="Price and deadline" sub="Priced the way you would quote it; what the same work settled at here is beside it." state={steps[2]!.state}>
          <PriceDeadline price={price} onPrice={(p) => setPrice(p)} currency={values.currency} currencies={currencies} typical={t} onUse={(m) => choose(toDecimalString(m))}
            deadline={values.deadline} code={code} rushed={rushed(live.price, live.deadline)} onSet={() => read()} />
        </Step>
        <Step n={4} title="Who sees it and how it is paid" state={steps[3]!.state}>
          <SeePay visibility={values.visibility} societyId={values.societyId} societies={societies} offer={offer} terms={terms} fiatLabel={fiatLabel} crypto={crypto} onSet={() => read()} />
        </Step>
        <Step n={5} title="How its card looks" sub="Optional, and part of House." state={steps[4]!.state}>
          <CardBgPicker value={values.cardBg ?? ""} hue={field?.hue} />
        </Step>
        <div className="lg:hidden">{preview}</div>
      </ActForm>
      {/* clears the sticky top bar (56px) with the 32px gap the settings side panels keep; taller than a short window, it scrolls in itself */}
      <aside className="post-side hidden lg:grid gap-5 sticky top-[88px] max-h-[calc(100svh-104px)] overflow-y-auto overscroll-contain [scrollbar-width:thin] pb-2" aria-label="The card it becomes">
        {preview}
        <nav aria-label="The steps" className="grid gap-1 rounded-[20px] bg-surface p-2">
          {steps.map((s) => (
            <a key={s.n} href={`#step-${s.n}`} className="post-jump" data-state={s.state}>
              <span key={s.state} aria-hidden className="post-step-n post-step-n-sm">{s.state === "done" ? TICK : s.n}</span>
              <span className="grid min-w-0"><span className="text-[13px] font-semibold text-ink truncate">{s.title}</span><span className="text-[12px] text-ink-3 truncate">{s.line}</span></span>
            </a>
          ))}
        </nav>
      </aside>
    </div>
  );
}
