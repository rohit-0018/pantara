"use client";
// Step 4, who sees it and how it is paid (the user, 2026-12-01: a better form): each choice a card that says what it means, so the long
// hints under three selects are gone; the society to show it in appears only when one society is chosen, and a job can be offered to one
// company instead. Then how it is paid: when the money is held, as cards; the share up front with the common ones a press away; what it is
// paid in as pills. Plain radios and checkboxes named as they always were (visibility, societyId, inviteCompany, hold, upfrontPct,
// kinds), each laid over its card, so the form posts with no script and the keyboard and a test reach them. Post a job's own: a job cut
// from a conversation keeps its compact fields (../PaymentTermsFields).
import { useRef, useState } from "react";
import { Field, Input, Select } from "@/ui/prim";
import { Icon, type IconName } from "@/ui/icons";
import type { PaymentTerms } from "../../schema";
import { ROUTE_WAIT_HOURS } from "../../route";

const TICK = <svg aria-hidden viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-[11px]"><path d="m2.5 6.2 2.3 2.3 4.7-5" /></svg>;
const SEE: { v: string; icon: IconName; title: string; line: string }[] = [
  { v: "public", icon: "eye", title: "Everyone", line: "Anyone can find it on the market, signed in or not." },
  { v: "members", icon: "lock", title: "Members only", line: "Only signed-in members see it." },
  { v: "society", icon: "people", title: "One society", line: "Only the members of one of your societies see it." },
];
const HOLD: { v: PaymentTerms["hold"]; icon: IconName; title: string; line: string }[] = [
  { v: "on_accept", icon: "lock", title: "Held when it is taken", line: "You pay the price into a hold when somebody accepts. It goes to them when you both tick the job done." },
  { v: "on_post", icon: "money", title: "Held from posting", line: "You pay into the hold as soon as it is posted; its page says whether the money has arrived yet." },
  { v: "none", icon: "card", title: "Paid outside Pantara", line: "Nothing is held: you pay them yourself. Pantara's fee still applies, invoiced when someone takes it, due in 14 days." },
];

function Opt({ name, value, checked, disabled, icon, title, line, onPick }: { name: string; value: string; checked: boolean; disabled?: boolean; icon: IconName; title: string; line: string; onPick: (v: string) => void }) {
  return (
    <label className="post-opt" data-off={disabled || undefined}>
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={() => onPick(value)} />
      <span className="flex items-center gap-2.5 pr-7"><span aria-hidden className="post-opt-icon"><Icon name={icon} size={16} /></span><b className="text-[14px] text-ink">{title}</b></span>
      <span className="text-[12.5px] leading-[1.45] text-ink-2">{line}</span>
      <span aria-hidden className="post-opt-tick">{TICK}</span>
    </label>
  );
}

export function SeePay({ visibility, societyId, societies, offer, terms = {}, fiatLabel, crypto, onSet, routing }: {
  /** a new job: where it is offered first, and a supplier the owner already uses (Checklist 49-51, 55) */ routing?: { teamFirst: boolean; knownFirst: boolean; movesOn: boolean } | null;
  visibility?: string; societyId?: string | null; societies: { id: string; name: string }[];
  /** draw "Offer it to one company instead" (26 C-11; SPEC L149) */ offer: boolean;
  terms?: Partial<PaymentTerms>; /** the host's fiat rail in words (core/rail-words) */ fiatLabel: string; /** USDC only while the rail is on (26 Q-5) */ crypto: boolean;
  /** a value set from code (an up-front share): read the form again */ onSet: () => void;
}) {
  const [see, setSee] = useState(visibility ?? "public");
  const [hold, setHold] = useState<string>(terms.hold ?? "on_accept");
  const share = useRef<HTMLInputElement>(null);
  const setShare = (v: number) => { if (share.current) { share.current.value = String(v); onSet(); } };
  return (
    <div className="grid gap-7">
      <div className="grid gap-3">
        <fieldset className="grid gap-2.5 min-w-0">
          <legend className="mb-2.5 text-[13px] font-semibold text-ink-2">Who can see it</legend>
          <div className="grid sm:grid-cols-3 gap-2.5">
            {SEE.map((o) => <Opt key={o.v} name="visibility" value={o.v} checked={see === o.v} disabled={o.v === "society" && societies.length === 0} icon={o.icon} title={o.title} line={o.v === "society" && societies.length === 0 ? "Join a society first, then a job can be shown only inside it." : o.line} onPick={setSee} />)}
          </div>
        </fieldset>
        {see === "society" && societies.length > 0 && <div className="post-drop max-w-[360px]"><Field label="Which society"><Select name="societyId" defaultValue={societyId ?? societies[0]!.id}>{societies.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field></div>}
        {offer && (
          <div className="max-w-[460px]">
            <Field label="Offer it to one company instead (optional)" hint="Their handle, after the @ on their record.">
              <Input name="inviteCompany" placeholder="@handle" autoComplete="off" maxLength={80} />
            </Field>
          </div>
        )}
        {routing && <RouteFields routing={routing} />}
      </div>
      <div className="grid gap-4 pt-6 border-t border-line">
        <fieldset className="grid gap-2.5 min-w-0">
          <legend className="mb-2.5 text-[13px] font-semibold text-ink-2">When the money is held</legend>
          <div className="grid sm:grid-cols-3 gap-2.5">
            {HOLD.map((o) => <Opt key={o.v} name="hold" value={o.v} checked={hold === o.v} icon={o.icon} title={o.title} line={o.line} onPick={setHold} />)}
          </div>
        </fieldset>
        <div className="grid gap-2">
          <div className="max-w-[460px]">
            <Field label="Up front, as a % of the price" hint={hold === "none" ? "What you pay them when they accept; the rest when you both tick it." : undefined}>
              <Input ref={share} name="upfrontPct" type="number" min={0} max={100} defaultValue={String(terms.upfrontPct ?? 0)} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-2">{[0, 25, 50].map((v) => <button key={v} type="button" onClick={() => setShare(v)} className="post-idea">{v === 0 ? "None" : `${v}%`}</button>)}</div>
        </div>
        <fieldset className="grid gap-2 content-start">
          <legend className="mb-2.5 text-[13px] font-semibold text-ink-2">Paid in</legend>
          <div className="flex gap-2 flex-wrap">
            {(["fiat", "usdc", "other"] as const).filter((k) => k !== "usdc" || crypto).map((k) => (
              <label key={k} className="group/k relative inline-flex gap-2 items-center rounded-full bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] hover:shadow-[inset_0_0_0_1.5px_var(--color-ink-3)] has-[:checked]:shadow-none px-3.5 h-9 text-[13px] font-semibold cursor-pointer transition-colors motion-reduce:transition-none has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink has-[:focus-visible]:ring-offset-2">
                <input type="checkbox" name="kinds" value={k} defaultChecked={(terms.kinds ?? ["fiat"]).includes(k)} className="peer absolute inset-0 m-0 size-full appearance-none opacity-0 cursor-pointer" />
                <span aria-hidden className="grid place-items-center size-4 rounded-full border-[1.5px] border-current opacity-40 peer-checked:opacity-100 peer-checked:bg-oink peer-checked:border-oink peer-checked:text-brand-deep">
                  <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="hidden group-has-[:checked]/k:block"><path d="m2.5 6.2 2.3 2.3 4.7-5" /></svg>
                </span>
                {k === "fiat" ? fiatLabel.charAt(0).toUpperCase() + fiatLabel.slice(1) : k === "usdc" ? "USDC" : "Agreed otherwise"}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}

/** Where a new job is offered first (Checklist 49-50), as the company's switches say, changeable for this job; and a supplier the owner
 *  already uses, invited by email to do it here (Checklist 55). Named a company or a society above, it goes to them first instead. */
function RouteFields({ routing }: { routing: { teamFirst: boolean; knownFirst: boolean; movesOn: boolean } }) {
  const box = "flex items-start gap-2.5 text-[13px] leading-[1.45] text-ink-2";
  return (
    <div className="grid gap-3 rounded-[14px] border border-line p-3.5 max-w-[620px]">
      <input type="hidden" name="routeForm" value="1" />
      <p className="text-[13px] font-semibold text-ink-2">Who is offered it first</p>
      <label className={box}><input type="checkbox" name="routeTeam" defaultChecked={routing.teamFirst} className="mt-0.5" /><span><b className="text-ink font-semibold">My team</b>, if someone on it works in this field. No Pantara fee.</span></label>
      <label className={box}><input type="checkbox" name="routeKnown" defaultChecked={routing.knownFirst} className="mt-0.5" /><span><b className="text-ink font-semibold">People I already know</b> in this field, privately, before the Market.</span></label>
      <label className={box}><input type="checkbox" name="routeMovesOn" defaultChecked={routing.movesOn} className="mt-0.5" /><span>If nobody takes it in {ROUTE_WAIT_HOURS} hours, <b className="text-ink font-semibold">move it on by itself</b>. Off, it comes back to you.</span></label>
      <div className="grid gap-2 pt-2 border-t border-line">
        <p className="text-[13px] font-semibold text-ink">Already have a lawyer or designer you use? Invite them to do it here.</p>
        <div className="grid sm:grid-cols-2 gap-2">
          <Field label="Their email (optional)" hint="They join, take this job privately and get paid through Pantara."><Input name="supplierEmail" type="email" autoComplete="off" maxLength={254} /></Field>
          <Field label="Their name (optional)"><Input name="supplierName" autoComplete="off" maxLength={120} /></Field>
        </div>
      </div>
    </div>
  );
}
