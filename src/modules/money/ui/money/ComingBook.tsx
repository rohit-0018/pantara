"use client";
// Coming to you, as one card that answers "when does it land" (Kirill, call of 2026-11-26) and can be asked (the owner 2026-12-07: "do
// overview the same way" as the invoice book): the bar that splits what is coming by how close it is, each stage under it as a press that
// keeps only its rows, and the rows themselves, each led by who pays it. Plain words in from the server (Coming.tsx); nothing is worked out here.
import Link from "next/link";
import { useState } from "react";
import { ButtonLink } from "@/ui/prim";
import { Reveal } from "@/ui/motion";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import { Faced } from "@/ui/FaceName";
import { CHIP, H2, initials } from "./tones";
import "./money-depth.css";

export type ComingStage = { key: string; name: string; color: string; ink: string; /** its sum in the lead currency, in words */ amount: string; /** its share of the bar, 0 to 1 */ share: number };
export type ComingLine = {
  key: string; stage: string; title: string; href: string | null; who: { name: string; face: string | null } | null; when: string;
  /** the next move is this company's */ mine: boolean; amount: string | null;
  /** what leads the row: Pantara's mark (the balance), a bank (a payout), the payer's letters, or a job */ tile: "mark" | "bank" | "name" | "job";
};

const tint = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, var(--color-surface))`;
const PRESS = "inline-flex items-center gap-2 h-8 px-3 rounded-full text-[12.5px] font-semibold whitespace-nowrap cursor-pointer transition-[background-color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

function Tile({ r }: { r: ComingLine }) {
  if (r.tile === "mark") return <Mark size={40} />;
  const box = "grid place-items-center size-10 shrink-0 rounded-[12px] bg-sunk text-ink text-[12.5px] font-bold";
  if (r.tile === "name" && r.who) return <span aria-hidden className={box}>{initials(r.who.name)}</span>;
  return <span aria-hidden className={`${box} text-ink-2`}><Icon name={r.tile === "bank" ? "building" : "work"} size={17} /></span>;
}

export function ComingBook({ stages, rows, said, more }: { stages: ComingStage[]; rows: ComingLine[]; /** the bar, read aloud */ said: string; more: { href: string; n: number } | null }) {
  const [at, setAt] = useState<string | null>(null);
  const shown = at ? rows.filter((r) => r.stage === at) : rows;
  const stageOf = (key: string) => stages.find((x) => x.key === key);
  return (
    <section id="coming" aria-labelledby="coming-h" className="grid gap-3.5 scroll-mt-20 min-w-0 max-xl:order-3">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h2 id="coming-h" className={H2}>Coming to you</h2>
        {more && <ButtonLink href={more.href} tone="line" size="sm">See all {more.n}</ButtonLink>}
      </div>
      {rows.length === 0 ? (
        <div className="rounded-[18px] bg-surface px-5 py-4 flex items-center justify-between gap-3 flex-wrap shadow-[inset_0_0_0_1px_var(--color-line)]">
          <span className="text-[14px] text-ink-2">Nothing is on its way to you.</span>
          <ButtonLink href="/market" tone="line" size="sm">Find work</ButtonLink>
        </div>
      ) : (
        <div className="rounded-[18px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] overflow-hidden min-w-0">
          {stages.length > 0 && (
            <div className="grid gap-3 px-4 md:px-5 py-4 border-b border-line">
              {/* the stages grow in turn from the left once the card is seen (ui/motion Reveal); each names itself under the pointer */}
              <Reveal role="img" aria-label={said} className="flex gap-[3px] h-2.5 w-full">
                {stages.map((x, i) => (
                  <span key={x.key} title={`${x.name} · ${x.amount}`} className="grow-x h-full min-w-[6px] first:rounded-l-full last:rounded-r-full transition-opacity" style={{ flex: `${x.share} 1 0`, background: x.color, opacity: at && at !== x.key ? 0.25 : 1, "--i": i } as React.CSSProperties} />
                ))}
              </Reveal>
              <div role="group" aria-label="When it lands" className="flex gap-1.5 flex-wrap">
                <button type="button" aria-pressed={at === null} onClick={() => setAt(null)} className={`${PRESS} ${at === null ? "bg-surface text-ink shadow-[inset_0_0_0_1.5px_var(--color-ink)]" : "bg-sunk text-ink-2 hover:text-ink"}`}>All</button>
                {stages.map((x) => (
                  <button key={x.key} type="button" aria-pressed={at === x.key} onClick={() => setAt(at === x.key ? null : x.key)} className={PRESS}
                    style={{ background: tint(x.color, at === x.key ? 24 : 14), color: x.ink, boxShadow: at === x.key ? `inset 0 0 0 1.5px ${x.color}` : undefined }}>
                    {x.name}<b className="font-[800] text-ink tabular-nums">{x.amount}</b>
                  </button>
                ))}
              </div>
            </div>
          )}
          <ul className="grid">
            {shown.map((r) => {
              const st = stageOf(r.stage);
              const body = (
                <>
                  <Tile r={r} />
                  <span className="grid gap-0.5 min-w-0">
                    <span className="text-[14.5px] font-semibold text-ink sm:truncate">{r.title}</span>
                    <span className="text-[12.5px] text-ink-2 sm:truncate"><span className={r.mine ? "font-semibold text-brand-ink" : ""}>{r.when}</span>{r.who && <> · from <Faced face={r.who.face}>{r.who.name}</Faced></>}</span>
                  </span>
                  <span className="grid justify-items-end gap-1 shrink-0">
                    {r.amount !== null ? <b className="font-display font-[800] text-[17px] tracking-[-0.03em] tabular-nums whitespace-nowrap text-ink">{r.amount}</b> : <span className="text-[12.5px] text-ink-3">Not paid in</span>}
                    {/* a phone has no room beside it, and the line under the title says the same */}
                    {st && <span aria-hidden className={`${CHIP} max-sm:hidden`} style={{ background: tint(st.color, 16), color: st.ink }}>{st.name}</span>}
                  </span>
                </>
              );
              const row = "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3.5 px-4 md:px-5 py-3.5 min-w-0 transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none";
              return (
                <li key={r.key} className="min-w-0 border-b border-line last:border-0">
                  {r.href ? <Link href={r.href} className={row}>{body}</Link> : <div className={row}>{body}</div>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
