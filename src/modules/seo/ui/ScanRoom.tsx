// One scan (legacy/src/app/seo "Every market" and the drafted jobs): the site and its state, the score as a dial, what passes
// against what needs a fix as one bar, every finding with its fix and the field that would do it, and the proposed jobs as the
// form that posts the chosen ones. A failed scan says why and draws nothing in place of a score.
import type { Actor } from "@/core/session";
import { fmtDateTime } from "@/core/when";
import { stateWord } from "@/ui/labels";
import { Label, Dial, StackBar, FieldMark, H } from "@/ui/proto";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { postProposedAction } from "@/app/_actions/seo";
import type { SeoBoard } from "../seo-queries";
import { SEO_HUE, scanHue } from "./hue";

const QUIET = { solid: "var(--color-mute)", room: "var(--color-mute-room)", deep: "var(--color-mute-deep)" };
type Found = NonNullable<SeoBoard["scans"][number]["findings"]>["findings"][number];

function Finding({ f, hues }: { f: Found; hues: SeoBoard["hues"] }) {
  const fh = f.field ? hues[f.field] : undefined;
  return (
    <li className="rounded-[14px] bg-sunk px-3.5 py-3 grid gap-1 text-[13px]" style={{ boxShadow: `inset 3px 0 0 ${f.ok ? SEO_HUE.solid : "var(--color-disputed)"}` }}>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="rounded-full px-2 h-5 inline-flex items-center text-[11px] font-semibold" style={f.ok ? { background: SEO_HUE.room, color: SEO_HUE.deep } : { background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" }}>{f.ok ? "passes" : "needs a fix"}</span>
        <span>{f.says}</span>
      </div>
      {f.fix && <div className="flex items-center gap-2 text-ink-2">{fh && f.field && <FieldMark id={f.field} hue={fh.hue} size={20} />}<span>→ {f.fix}</span></div>}
    </li>
  );
}

export function ScanRoom({ s, hues, actor, gate }: { s: SeoBoard["scans"][number]; hues: SeoBoard["hues"]; actor: Actor; gate: { ok: true } | { ok: false; why: string } }) {
  const h = scanHue(s.state);
  const fs = s.findings?.findings ?? [];
  const failing = fs.filter((f) => !f.ok);
  const passing = fs.filter((f) => f.ok);
  return (
    <section className="rounded-[40px] bg-surface px-6 py-7 md:px-10 md:py-9 grid gap-6 min-w-0" style={{ boxShadow: `inset 0 4px 0 ${h.solid}` }}>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="grid gap-2 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 rounded-full h-6 px-2.5 text-[11.5px] font-semibold" style={{ background: h.room, color: h.deep }}><span aria-hidden className="w-[3px] h-[10px] rounded-[2px]" style={{ background: h.solid }} />{stateWord("scan", s.state)}</span>
            <span className="text-[12.5px] text-ink-3">{fmtDateTime(s.created_at, actor.settings)}{s.findings && <> · score {s.findings.score}/100</>}</span>
          </div>
          <h2 className="font-display font-[800] tracking-[-0.035em] text-[22px] md:text-[28px] leading-[1] break-all">{s.site}</h2>
          {s.markets.length > 0 && <div className="flex gap-1.5 flex-wrap">{s.markets.map((m) => <span key={m} className="rounded-full bg-sunk px-2.5 h-6 inline-flex items-center text-[11.5px] font-semibold text-ink-2">{m}</span>)}</div>}
        </div>
        {s.findings && <Dial value={s.findings.score} max={100} size={104} hue={SEO_HUE.solid} label="of 100" />}
      </div>
      {s.state === "failed" && <p className="text-[13.5px] text-disputed-deep">The scan failed: {s.error}. Nothing was guessed in its place.</p>}
      {(s.state === "queued" || s.state === "running") && <p className="text-[13.5px] text-ink-2">Findings and proposed jobs land here when the scan has run.</p>}
      {s.findings && (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] items-start">
          <div className="grid gap-3 min-w-0">
            <H level={3} sub={`${failing.length} of ${fs.length} checks need a fix.`}>Findings</H>
            <StackBar parts={[{ label: "Needs a fix", value: failing.length, hue: "var(--color-disputed)" }, { label: "Passes", value: passing.length, hue: SEO_HUE.solid }]} />
            {failing.length > 0 && <ul className="grid gap-2">{failing.map((f) => <Finding key={f.key} f={f} hues={hues} />)}</ul>}
            {passing.length > 0 && (
              <details className="text-[13px]">
                <summary className="cursor-pointer text-ink-2 w-fit">{passing.length} check{passing.length === 1 ? "" : "s"} pass{passing.length === 1 ? "es" : ""}</summary>
                <ul className="grid gap-2 mt-2">{passing.map((f) => <Finding key={f.key} f={f} hues={hues} />)}</ul>
              </details>
            )}
          </div>
          <div className="grid gap-3 min-w-0">
            <H level={3} sub="The fixes, grouped by the field that does them.">Proposed jobs · {s.proposed.length}</H>
            {s.proposed.length === 0 ? <p className="text-[13px] text-ink-3">Nothing to fix: no job is proposed.</p> : (
              <ActForm gate={gate} action={postProposedAction} submit="Post the chosen ones" tone="dark" className="grid gap-2">
                <input type="hidden" name="scanId" value={s.id} />
                {s.proposed.map((p) => { const id = p.field ?? p.fieldId ?? ""; const fh = hues[id]; return (
                  <label key={p.seq} className="rounded-[20px] bg-surface p-4 grid grid-cols-[auto_1fr] gap-3 text-[13px] cursor-pointer" style={{ boxShadow: `inset 4px 0 0 ${(fh?.hue ?? QUIET).solid}, inset 0 0 0 1px var(--color-line)` }}>
                    <input type="checkbox" name="seqs" value={p.seq} defaultChecked className="mt-1" />
                    <span className="grid gap-1.5 min-w-0">
                      <span className="flex items-center gap-2 flex-wrap">{id && <FieldMark id={id} name={fh?.name} hue={fh?.hue ?? QUIET} size={22} withName />}</span>
                      <b className="font-display font-[800] text-[16px] tracking-[-0.02em] leading-[1.15]">{p.title}</b>
                      <ul className="list-disc pl-5 text-ink-2 grid gap-0.5">{p.criteria.map((c) => <li key={c}>{c}</li>)}</ul>
                    </span>
                  </label>
                ); })}
                <Field label="Price for each job" hint="Yours to set; a scan never suggests one."><Input name="price" inputMode="decimal" required className="font-mono" /></Field>
              </ActForm>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
