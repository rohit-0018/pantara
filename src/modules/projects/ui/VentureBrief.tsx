// The venture brief on the project page (design/39): the owner's own document of the venture, what Pantara AI proposes to change in it
// waiting for a yes, and which sections a company that takes one of the project's jobs is shown. Private to the project's company.
import { ActForm } from "@/ui/ActForm";
import { inputClass } from "@/ui/field-class";
import { editVentureBriefAction, decideVentureBriefAction, fillVentureBriefAction, setProjectInstructionsAction } from "@/app/_actions/projects";
import { LABEL, SECTIONS, SHAREABLE, INSTRUCTIONS_CHARS, type VentureBrief as Data } from "../venture";
import type { BriefProposal } from "../venture-queries";

type Gate = { ok: true } | { ok: false; why: string };
const label = "text-[12px] font-semibold text-ink-3";
const chip = "flex items-center rounded-full bg-sunk px-3 h-8 text-[13px] cursor-pointer has-[:checked]:bg-brand-soft has-[:checked]:ring-2 has-[:checked]:ring-brand focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink";

// the brand name is not shown or edited on the project's overview (call 2026-11-29, 16:40: "this is your profile"); a save that leaves it out keeps it, and Pantara AI still reads it
const FIELDS = [
  { name: "what", key: "what", rows: 3, hint: "What the venture is and does, in a few sentences." },
  { name: "audience", key: "audience", rows: 2, hint: "Who it is for." },
  { name: "positioning", key: "positioning", rows: 2, hint: "Why them and not the others." },
  { name: "voice", key: "voice", rows: 2, hint: "How it sounds: plain, warm, technical…" },
] as const;

const valueOf = (b: Data, key: (typeof FIELDS)[number]["key"]) => ({ what: b.what, audience: b.audience, positioning: b.positioning, brand_name: b.brandName, voice: b.voice })[key];

export function VentureBrief({ projectId, brief, proposals, objective, canEdit, gate, fill }: {
  projectId: string; brief: Data; proposals: BriefProposal[]; /** the project's objective, the first words of an empty brief */ objective: string | null; canEdit: boolean; gate: () => Gate;
  /** filling it from the project: its price in credits, and the pieces finished since it was last filled */ fill?: { price: number; unread: number };
}) {
  const written = FIELDS.filter((f) => valueOf(brief, f.key));
  return (
    <section id="venture-brief" aria-labelledby="vb-h" className="grid gap-4 scroll-mt-20">
      <div className="grid gap-1">
        <h3 id="vb-h" className="text-[15px] font-semibold text-ink">Venture brief</h3>
      </div>
      {proposals.length > 0 && (
        <div className="grid gap-2" aria-live="polite">
          <p className={label}>Waiting for your yes · {proposals.length}</p>
          <ul className="grid gap-2">
            {proposals.map((p) => (
              <li key={p.id} className="grid gap-2 rounded-[12px] bg-sunk px-3 py-2.5 text-[13px]">
                <span className="text-[12px] font-semibold text-ink-2">{LABEL[p.section]} · {p.source === "ai_work" ? "from a piece Pantara AI made" : "from the Studio"}</span>
                <p className="leading-[1.5] text-ink whitespace-pre-line">{p.body}</p>
                {p.why && <p className="text-[12px] text-ink-3">{p.why}</p>}
                {canEdit && (
                  <div className="flex flex-wrap gap-2">
                    <ActForm gate={gate()} action={decideVentureBriefAction} submit="Accept" tone="dark" follow={false} className="[&>div]:mt-0"><input type="hidden" name="proposalId" value={p.id} /><input type="hidden" name="accept" value="yes" /></ActForm>
                    <ActForm gate={gate()} action={decideVentureBriefAction} submit="Dismiss" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="proposalId" value={p.id} /><input type="hidden" name="accept" value="no" /></ActForm>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {written.length + brief.decisions.length > 0 ? (
        <dl className="grid gap-3 text-[13.5px] text-ink">
          {written.map((f) => <div key={f.key} className="grid gap-1"><dt className={label}>{LABEL[f.key]}</dt><dd className="leading-[1.55] whitespace-pre-line break-words">{valueOf(brief, f.key)}</dd></div>)}
          {brief.decisions.length > 0 && <div className="grid gap-1"><dt className={label}>{LABEL.decisions}</dt><dd><ul className="grid gap-1 list-disc pl-5">{brief.decisions.map((d) => <li key={d.text}>{d.text}</li>)}</ul></dd></div>}
        </dl>
      ) : canEdit ? null : <p className="text-[13px] text-ink-2">Nothing written yet.</p>}
      {brief.instructions && <div className="grid gap-1 text-[13.5px]"><span className={label}>Instructions for Pantara AI · only your company sees these</span><p className="leading-[1.55] whitespace-pre-line break-words text-ink">{brief.instructions}</p></div>}
      {canEdit && fill && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <ActForm gate={gate()} action={fillVentureBriefAction} submit={`Fill in from this project${fill.price ? ` · ${fill.price} credits` : ""}`} tone="line" follow={false} busy="Reading the project" className="[&>div]:mt-0"><input type="hidden" name="projectId" value={projectId} /></ActForm>
          {fill.unread > 0 && <span className="text-[12px] text-ink-3">{fill.unread} finished {fill.unread === 1 ? "piece" : "pieces"} not read yet</span>}
        </div>
      )}
      {canEdit && (
        // the form shows only on Edit: the brief once, not twice (client call 2026-12-07, 36:34)
        <details data-fold-action className="group grid gap-3">{/* closed even when empty: the form was ~500px of clutter (UX walk 2026-12-08) */}
        <summary className="tap-44 inline-flex w-fit items-center gap-1.5 h-8 px-3 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          <span className="group-open:hidden">{written.length + brief.decisions.length ? "Edit brief" : "Write the brief"}</span><span className="hidden group-open:inline">Close editing</span>
        </summary>
        <ActForm gate={gate()} action={editVentureBriefAction} submit="Save brief" tone="dark" follow={false} className="grid gap-3 rounded-[16px] border border-line p-4 mt-3">
          <input type="hidden" name="projectId" value={projectId} />
          {FIELDS.map((f) => (
            <label key={f.key} className="grid gap-1.5">
              <span className="text-[13px] font-semibold">{LABEL[f.key]}</span>
              <textarea name={f.name} rows={f.rows} maxLength={SECTIONS[f.key]} defaultValue={valueOf(brief, f.key) ?? (f.key === "what" ? objective ?? "" : "")} placeholder={f.hint} className={inputClass} />
            </label>
          ))}
          <label className="grid gap-1.5">
            <span className="text-[13px] font-semibold">{LABEL.decisions}</span>
            <textarea name="decisions" rows={3} defaultValue={brief.decisions.map((d) => d.text).join("\n")} placeholder="One per line: Launch in Manchester first. No paid ads before March." className={inputClass} />
          </label>
          <fieldset className="grid gap-2">
            <legend className="text-[13px] font-semibold mb-1.5">Companies you invite, and any that take a job, see</legend>
            <div className="flex flex-wrap gap-2">
              {SHAREABLE.filter((k) => k !== "brand_name").map((k) => <label key={k} className={chip}><input type="checkbox" name="shared" value={k} defaultChecked={brief.shared.includes(k)} className="sr-only" /><span>{LABEL[k]}</span></label>)}
              {brief.shared.includes("brand_name") && <input type="hidden" name="shared" value="brand_name" />}
            </div>
          </fieldset>
        </ActForm>
        {/* the project's standing instructions (0134): their own form and act, so the model never writes what it follows */}
        <ActForm gate={gate()} action={setProjectInstructionsAction} submit="Save instructions" tone="dark" follow={false} className="grid gap-3 rounded-[16px] border border-line p-4 mt-3">
          <input type="hidden" name="projectId" value={projectId} />
          <label className="grid gap-1.5">
            <span className="text-[13px] font-semibold">Instructions for Pantara AI</span>
            <span className="text-[12.5px] text-ink-2">Followed in this project&apos;s conversations and in every piece Pantara AI makes for it. Only your company sees them.</span>
            <textarea name="instructions" rows={4} maxLength={INSTRUCTIONS_CHARS} defaultValue={brief.instructions ?? ""} placeholder="Write in UK English. Never mention prices. Our colours are navy and mint." className={inputClass} />
          </label>
        </ActForm>
        </details>
      )}
    </section>
  );
}

/** The shared parts of the brief on a job page, for the company holding the job (the page passes it only to them). */
export function SharedBrief({ brief }: { brief: { project: string; sections: { key: (typeof SHAREABLE)[number]; text: string | string[] }[] } }) {
  return (
    <dl className="grid gap-3 text-[14px] text-ink">
      {brief.sections.map((s) => (
        <div key={s.key} className="grid gap-1">
          <dt className={label}>{LABEL[s.key]}</dt>
          <dd className="leading-[1.6] break-words whitespace-pre-line">
            {Array.isArray(s.text)
              ? <ul className="grid gap-1 list-disc pl-5">{s.text.map((t) => <li key={t}>{s.key === "links" ? <a href={t} target="_blank" rel="noopener noreferrer nofollow" className="text-brand-ink underline underline-offset-2 break-all">{t}</a> : t}</li>)}</ul>
              : s.text}
          </dd>
        </div>
      ))}
    </dl>
  );
}
