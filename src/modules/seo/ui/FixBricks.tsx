"use client";
// The proposed fixes as bricks (Kirill's review: "proposed solutions become relevant brick-based work inside the project"): each a card
// in its field's colour with its criteria, ticked by default, one price for each, posted by the real seo.postProposed
// (postProposedAction). More than one becomes a project, "Visibility of <host>", and the act opens it.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Proposed } from "../analyse";
import type { SeoBoard } from "../seo-queries";
import { ActForm } from "@/ui/ActForm";
import { Field, Input } from "@/ui/prim";
import { FieldMark } from "@/ui/proto";
import { postProposedAction } from "@/app/_actions/seo";
import { groupBricks, picksLine } from "../report";

const QUIET = { solid: "var(--color-mute)", room: "var(--color-mute-room)", deep: "var(--color-mute-deep)" };
export function FixBricks({ scanId, host, proposed, hues, gate, lit }: {
  scanId: string; host: string; proposed: Proposed[]; hues: SeoBoard["hues"]; gate: { ok: true } | { ok: false; why: string };
  /** the bricks the picked market asks for, ringed so the map and the bricks read together */ lit: number[];
}) {
  const probe = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(proposed.length);
  const [price, setPrice] = useState("");
  // read from the form itself: ActForm puts the last values back after a refusal with native events, which React's onChange misses
  useEffect(() => {
    const form = probe.current?.closest("form");
    if (!form) return;
    const read = () => {
      setN(form.querySelectorAll<HTMLInputElement>('input[name="seqs"]:checked').length);
      setPrice(form.querySelector<HTMLInputElement>('input[name="price"]')?.value ?? "");
    };
    form.addEventListener("change", read); form.addEventListener("input", read);
    return () => { form.removeEventListener("change", read); form.removeEventListener("input", read); };
  }, []);

  return (
    <div className="grid gap-3 content-start min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <h4 className="text-[15px] font-semibold text-ink">Fixes as bricks</h4>
        <span className="text-[12.5px] text-ink-3 tabular-nums">{proposed.length} proposed</span>
      </div>
      {proposed.length === 0 ? <p className="text-[13px] text-ink-2 rounded-[14px] bg-sunk p-4">Nothing to fix, so no brick is proposed.</p> : (
        <ActForm gate={gate} action={postProposedAction} submit="Add as bricks" tone="brand" className="grid gap-3">
          <span ref={probe} hidden />
          <input type="hidden" name="scanId" value={scanId} />
          {groupBricks(proposed).map((g) => (
            <div key={g.label} role="group" aria-label={g.label} className="grid gap-2">
              <p className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 flex items-center gap-2">{g.label}<span className="font-mono normal-case tracking-normal">{g.bricks.length}</span></p>
              <ul className="grid gap-2">
                {g.bricks.map((p) => {
                  const id = p.field ?? p.fieldId ?? "";
                  const fh = hues[id];
                  const hue = fh?.hue ?? QUIET;
                  const on = lit.includes(p.seq);
                  return (
                    <li key={p.seq} className="mk-cardwrap" style={{ "--row-hue": hue.solid } as CSSProperties}>
                      <div className="mk-card rounded-[14px] p-3.5 grid gap-2"
                        style={{ background: `color-mix(in srgb, ${hue.solid} 10%, var(--color-surface))`, ...(on ? { boxShadow: "0 0 0 2px var(--color-brand)" } : {}) }}>
                        {/* the label holds the head only, so opening the criteria never ticks the box; the checkbox is wrapped because
                            globals.css makes a label whose direct child is a checkbox inline-flex */}
                        <label className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 cursor-pointer">
                          <span className="pt-0.5"><input type="checkbox" name="seqs" value={p.seq} defaultChecked className="block size-4 cursor-pointer accent-[var(--color-brand)]" /></span>
                          <span className="grid gap-1.5 min-w-0">
                            <span className="flex items-center gap-2 flex-wrap">
                              {id && <FieldMark id={id} name={fh?.name} hue={hue} size={20} withName />}
                              {p.typeCode && <span className="font-mono text-[10.5px] text-ink-3">{p.typeCode}</span>}
                            </span>
                            <b className="font-display font-[800] text-[15px] tracking-[-0.015em] leading-[1.2] text-ink">{p.title}</b>
                          </span>
                        </label>
                        {p.criteria.length > 0 && (
                          <details className="group pl-7">
                            <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink-2 hover:text-ink">
                              {p.criteria.length} criteri{p.criteria.length === 1 ? "on" : "a"}
                              <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="transition-transform duration-200 group-open:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
                            </summary>
                            <ul className="grid gap-0.5 mt-1.5 text-[12.5px] text-ink-2">
                              {p.criteria.map((c) => <li key={c} className="flex gap-2"><span aria-hidden className="mt-[7px] w-1 h-1 rounded-[1px] shrink-0" style={{ background: hue.solid }} />{c}</li>)}
                            </ul>
                          </details>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <Field label="Price for each brick" hint="In GBP. Yours to set; a check never suggests one.">
            <Input name="price" inputMode="decimal" required placeholder="0.00" className="font-mono" />
          </Field>
          <p aria-live="polite" className="text-[13px] font-semibold text-ink-2">{picksLine(n, price, host)}</p>
        </ActForm>
      )}
    </div>
  );
}
