"use client";
// Post a job as four steps a person thinks in (what you need → what done means → price and deadline → who sees it and how it is
// paid) with the card it becomes drawn live beside them. Inputs stay plain form fields with their old names; the card is read
// from the form itself on every change, so nothing here holds a second copy of the job.
import { Amount } from "@/ui/Approx";
import { useCallback, useRef, useState } from "react";
import { ActForm, type FormAction } from "@/ui/ActForm";
import { Field, Input, Textarea, Select } from "@/ui/prim";
import { CURRENCIES, fmt, toDecimalString } from "@/core/money";
import type { Hue } from "@/ui/proto";
import type { FormValues } from "../JobForm";
import type { TypicalRow } from "../../queries";
import { FieldAndType } from "../FieldAndType";
import { PriceAndCurrency } from "../PriceAndCurrency";
import { Criteria } from "./Criteria";
import { CardPreview, type Live } from "./CardPreview";

type FieldOpt = { id: string; name: string; open: boolean; hue: Hue };
type TypeOpt = { code: string; field_id: string; name: string };

const HOLD_SAYS: Record<string, string> = {
  on_accept: "You pay the price into a hold when somebody accepts. It goes to them when you both tick the job done.",
  on_post: "You pay into the hold as soon as it is posted. The job is on the market at once; its page says whether the money has arrived yet.",
  none: "Nothing is held here: you pay the holder yourself, outside Pantara.",
};
const SEE_SAYS: Record<string, string> = {
  public: "Anyone can find it on the market, signed in or not.",
  members: "Only signed-in members see it.",
  society: "Only the members of one society see it.",
};

function Step({ n, title, sub, children }: { n: number; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`step-${n}`} className="rounded-[20px] bg-surface p-5 md:p-6 grid gap-4 min-w-0">
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid place-items-center w-8 h-8 rounded-full bg-brand-deep text-oink font-mono text-[13px] font-bold shrink-0">{n}</span>
        <div className="grid gap-0.5 min-w-0 pt-0.5">
          <h2 id={`step-${n}`} className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-tight">{title}</h2>
          {sub && <p className="text-[13px] text-ink-2">{sub}</p>}
        </div>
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
    kinds: d.getAll("kinds").map(String), upfront: s("upfrontPct"), societyId: s("societyId"), invite: s("inviteCompany"),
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
    hold: terms.hold ?? "on_accept", kinds: terms.kinds ?? ["fiat"], upfront: String(terms.upfrontPct ?? 0), societyId: values.societyId ?? "",
  });
  const wrap = useRef<HTMLDivElement>(null);
  const read = useCallback((p?: string) => { const f = wrap.current?.querySelector("form"); if (f) setLive(readLive(f, p)); }, []);
  const choose = (p: string) => { setPrice(p); read(p); };
  const t = typicalFor(typical, live, fields, jobTypes);
  const field = fields.find((f) => f.id === live.fieldId);
  const unit = live.currency;
  const preview = <CardPreview ownHandle={ownHandle} live={live} field={field} typeName={jobTypes.find((x) => x.code === live.typeCode)?.name} code={code} society={societies.find((s) => s.id === (live.societyId || values.societyId || societies[0]?.id))?.name} />;

  return (
    <div ref={wrap} onChange={() => read()} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px] items-start">
      <ActForm action={action} submit={submit} tone="brand" className="grid gap-4 min-w-0" after={secondary}>
        {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <Step n={1} title="What you need" sub="A title someone could quote against, and the field it belongs to.">
          <Field label="Title"><Input name="title" defaultValue={values.title ?? ""} maxLength={160} required placeholder="Index the bridge events into a public dashboard" /></Field>
          <Field label="What it is" hint="In plain words: what is in, what is out, what it is built against."><Textarea name="description" defaultValue={values.description ?? ""} rows={4} maxLength={8000} /></Field>
          <div className="grid sm:grid-cols-2 gap-4"><FieldAndType fields={fields} jobTypes={jobTypes} fieldId={values.fieldId} jobTypeCode={values.jobTypeCode} /></div>
        </Step>
        <Step n={2} title="What done means" sub={`Checks you can both make at handover: a number, a document, a passing run.${code ? "" : " They are fixed once somebody accepts it."}`}>
          <Criteria initial={(values.criteria ?? []).map((c) => c.text)} onChange={() => read()} />
        </Step>
        <Step n={3} title="Price and deadline">
          <div className="grid sm:grid-cols-[minmax(0,1fr)_120px] xl:grid-cols-[minmax(0,1fr)_120px_minmax(0,1fr)] gap-4">
            <PriceAndCurrency price={price} onPrice={(p) => setPrice(p)} currency={values.currency} currencies={currencies} />
            <div className="sm:col-span-2 xl:col-span-1"><Field label="Deadline (optional)" hint="In your own timezone."><Input name="deadline" type="datetime-local" defaultValue={values.deadline ?? ""} /></Field></div>
          </div>
          {rushed(live.price, live.deadline) && <p role="status" className="rounded-[14px] bg-disputed-room text-disputed-deep px-4 py-3 text-[13px] font-semibold">Under a week for a job this size: nobody may be able to take it before it expires.</p>}
          {/* not a live region: the suggestion was read out alongside a refusal as if it were the error (25 X-4) */}
          <div className="rounded-[14px] bg-sunk px-4 py-3 text-[13px] text-ink-2 flex items-center justify-between gap-3 flex-wrap">
            {!t ? <span>Pick a field in step 1 and what that work settled at here shows up.</span>
              : t.row?.p50 ? <>
                <span><b className="text-ink">{t.of}</b> settles at <b className="text-ink"><Amount minor={t.row.p50} currency={unit} /></b> here; the middle half ran {fmt(t.row.p25!, unit)} to {fmt(t.row.p75!, unit)}, from {t.row.n} jobs.</span>
                <button type="button" onClick={() => choose(toDecimalString(t.row!.p50!))} className="rounded-full bg-surface px-3.5 h-8 text-[13px] font-semibold text-ink hover:bg-line">Use {fmt(t.row.p50, unit)}</button>
              </> : <span>Too few settled {t.of} jobs in {unit} to suggest a price ({t.row?.n ?? 0} so far). Price it as you would quote it.</span>}
          </div>
        </Step>
        <Step n={4} title="Who sees it and how it is paid">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="grid gap-4 content-start">
              <Field label="Who can see it" hint={SEE_SAYS[live.visibility]}><Select name="visibility" defaultValue={values.visibility ?? "public"}><option value="public">Everyone</option><option value="members">Members only</option><option value="society" disabled={societies.length === 0}>One society{societies.length === 0 ? " (join a room first)" : ""}</option></Select></Field>
              {offer && <Field label="Offer it to one company instead (optional)" hint="Their handle, after the @ on their record. Only they are invited and can take it; it is not put on the market."><Input name="inviteCompany" placeholder="@handle" autoComplete="off" maxLength={80} /></Field>}
              {societies.length > 0 && live.visibility === "society" && <Field label="Which society"><Select name="societyId" defaultValue={values.societyId ?? societies[0]!.id}>{societies.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>}
            </div>
            <Field label="Funds are held" hint={HOLD_SAYS[live.hold]}><Select name="hold" defaultValue={terms.hold ?? "on_accept"}><option value="on_accept">when somebody accepts</option><option value="on_post">from posting</option><option value="none">not held (pay outside)</option></Select></Field>
            <fieldset className="grid gap-2 content-start">
              <legend className="block text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 mb-1.5">Paid in</legend>
              <div className="flex gap-2 flex-wrap">
                {(["fiat", "usdc", "other"] as const).filter((k) => k !== "usdc" || crypto).map((k) => (
                  <label key={k} className="inline-flex gap-2 items-center rounded-full bg-sunk px-3.5 h-9 text-[13px] font-semibold cursor-pointer has-[:checked]:bg-brand-deep has-[:checked]:text-oink">
                    <input type="checkbox" name="kinds" value={k} defaultChecked={(terms.kinds ?? ["fiat"]).includes(k)} className="accent-brand" />{k === "fiat" ? fiatLabel.charAt(0).toUpperCase() + fiatLabel.slice(1) : k === "usdc" ? "USDC" : "Agreed otherwise"}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Up front, %" hint={live.hold === "none" ? "What you pay them when they accept; the rest when you both tick it." : "Recorded as the share you agree is theirs first. Pantara does not pay any of it early yet: it holds the whole price and releases it when you both tick it done."}><Input name="upfrontPct" type="number" min={0} max={100} defaultValue={String(terms.upfrontPct ?? 0)} /></Field>
          </div>
        </Step>
        <div className="lg:hidden">{preview}</div>
      </ActForm>
      <section className="hidden lg:block sticky top-4" aria-label="The card it becomes">{preview}</section>
    </div>
  );
}
