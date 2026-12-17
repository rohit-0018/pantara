// "Ready to work" on the job page (Checklist 52-53, design/53): everything the worker needs in one place, so they never spend an hour working
// out the business: the brief, Pantara AI's draft, the access, what done means and how success is measured, the price and its money, the
// deadline, and the terms the owner confirmed. The owner reads the same panel with what is missing and fixes it here.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { setAccessAction } from "@/app/_actions/jobs";
import { addNoteAction } from "@/app/_actions/project-page";
import type { ReadyPanel } from "../../ready-queries";
import type { ReadyItem, ReadyKey } from "@/core/readiness";
import { Card } from "./parts";

const DOT: Record<ReadyItem["state"], { bg: string; fg: string; sign: string; word: string }> = {
  ok: { bg: "var(--color-verified-room)", fg: "var(--color-verified-deep)", sign: "✓", word: "Ready" },
  not_needed: { bg: "var(--color-sunk)", fg: "var(--color-ink-3)", sign: "–", word: "Not needed" },
  waiting: { bg: "var(--color-delivered-room)", fg: "var(--color-delivered-deep)", sign: "…", word: "On its way" },
  missing: { bg: "var(--color-disputed-room)", fg: "var(--color-disputed-deep)", sign: "!", word: "Missing" },
};
const field = "w-full min-h-11 px-3 rounded-[10px] border border-line bg-sunk text-[14px] text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";
const Lines = ({ head, xs }: { head: string; xs: string[] }) => xs.length ? <div className="grid gap-1"><span className="text-[12px] font-semibold text-ink-3">{head}</span><ul className="grid gap-1">{xs.map((x, i) => <li key={i} className="text-[14px] text-ink-2 leading-[1.5]">{x}</li>)}</ul></div> : null;

function Row({ i, owner, children }: { i: ReadyItem; owner: boolean; children?: React.ReactNode }) {
  const s = DOT[i.state];
  return (
    <li className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 py-3.5 border-t border-line first:border-t-0">
      <span aria-hidden className="grid place-items-center size-7 rounded-full text-[13px] font-bold" style={{ background: s.bg, color: s.fg }}>{s.sign}</span>
      <div className="grid gap-2 min-w-0">
        <div className="flex items-baseline justify-between gap-3 flex-wrap"><b className="text-[14.5px] text-ink">{i.label}</b><span className="text-[12px] font-semibold" style={{ color: s.fg }}>{s.word}</span></div>
        <p className="text-[13.5px] text-ink-2 leading-[1.5]">{i.says}</p>
        {children}
        {owner && i.state === "missing" && i.fix && <p className="text-[13px] font-semibold" style={{ color: s.fg }}>{i.fix}</p>}
      </div>
    </li>
  );
}

export function ReadyToWork({ p, gate, tz }: { p: ReadyPanel; gate: { ok: true } | { ok: false; why: string }; tz: Fmt | string }) {
  const owner = p.side === "owner";
  const item = (k: ReadyKey) => p.readiness.items.find((i) => i.key === k)!;
  const b = p.facts.brief, d = p.facts.draft;
  const head = owner
    ? p.readiness.ready ? "Ready to reach a person: everything below goes to whoever you approve." : `Not ready yet: ${p.readiness.missing.length} ${p.readiness.missing.length === 1 ? "thing holds" : "things hold"} it with you until it is fixed.`
    : "Everything you need for this job, in one place. Start here.";
  return (
    <Card id="ready" tabIndex={-1} className="grid gap-1 scroll-mt-24">
      <div className="grid gap-1 pb-2">
        <h2 className="font-display text-[19px] font-[800] tracking-[-0.02em] text-ink">Ready to work</h2>
        <p role="status" className="text-[13.5px] text-ink-2">{head}</p>
      </div>
      <ul className="grid">
        <Row i={item("brief")} owner={owner}>
          {(b.about.length > 0 || b.tone.length > 0 || b.keep.length > 0) && <div className="grid gap-2.5 rounded-[12px] bg-sunk px-3.5 py-3">
            <Lines head={`What ${b.business} does`} xs={b.about} /><Lines head="How it sounds" xs={b.tone} /><Lines head="Keep to" xs={b.keep} />
          </div>}
          {owner && item("brief").state === "missing" && <div className="grid sm:grid-cols-2 gap-2.5">
            {!b.about.length && <ActForm gate={gate} action={addNoteAction} submit="Add to memory" tone="line" follow={false} className="grid gap-1.5"><input type="hidden" name="kind" value="fact" />
              <label className="grid gap-1 text-[12px] font-semibold text-ink-3">What your business does<input name="body" required minLength={3} maxLength={300} placeholder="A family café in Leeds, open 7 to 4" className={field} /></label></ActForm>}
            {!b.tone.length && <ActForm gate={gate} action={addNoteAction} submit="Add to memory" tone="line" follow={false} className="grid gap-1.5"><input type="hidden" name="kind" value="brand" />
              <label className="grid gap-1 text-[12px] font-semibold text-ink-3">How it sounds<input name="body" required minLength={3} maxLength={300} placeholder="Warm and plain, never salesy" className={field} /></label></ActForm>}
          </div>}
          {owner && p.projectCode && <Link href={`/projects/${p.projectCode}#memory`} className="text-[13px] font-semibold underline underline-offset-2 text-ink-2 hover:text-ink w-fit">Open the business memory</Link>}
        </Row>
        <Row i={item("draft")} owner={owner}>
          {d.state === "done" && <div className="grid gap-2 rounded-[12px] bg-sunk px-3.5 py-3">
            {d.title && <b className="text-[14px] text-ink">{d.title}</b>}
            {d.excerpt && <p className="text-[13.5px] text-ink-2 leading-[1.55] whitespace-pre-line line-clamp-6">{d.excerpt}</p>}
            {p.draftHref && <a href={p.draftHref} className="text-[13.5px] font-semibold underline underline-offset-2 text-ink w-fit">Download the draft</a>}
          </div>}
          {owner && item("draft").state === "missing" && p.projectCode && <Link href={`/projects/${p.projectCode}#run`} className="text-[13px] font-semibold underline underline-offset-2 text-ink-2 hover:text-ink w-fit">Start it from the plan</Link>}
        </Row>
        <Row i={item("access")} owner={owner}>
          {p.access.length > 0 && !owner && <ul className="grid gap-1">{p.access.map((a, i) => <li key={i} className="text-[13.5px] text-ink-2">{a.given || a.live ? "✓" : "○"} {a.what}{a.live && !a.given ? " · through Pantara's connection" : ""}</li>)}</ul>}
          {owner && <ActForm gate={gate} action={setAccessAction} submit="Save access" tone="line" follow={false} className="grid gap-2">
            <input type="hidden" name="jobId" value={p.jobId} />
            {p.access.map((a, i) => (
              <label key={i} className="flex items-center gap-2.5 text-[13.5px] text-ink min-h-11">
                <input type="hidden" name="what" value={a.what} /><input type="hidden" name="connector" value={a.connector ?? ""} />
                <input type="checkbox" name="given" value={String(i)} defaultChecked={a.given || a.live} className="size-5" />
                <span>{a.what}{a.live ? " · connected on Pantara" : ""}</span>
              </label>
            ))}
            <label className="grid gap-1 text-[12px] font-semibold text-ink-3">Something else they need<input name="add" maxLength={120} placeholder="Your booking system's login" className={field} /></label>
            <label className="flex items-center gap-2.5 text-[13.5px] text-ink min-h-11"><input type="checkbox" name="addGiven" className="size-5" />Given already</label>
            <label className="flex items-center gap-2.5 text-[13.5px] text-ink-2 min-h-11"><input type="checkbox" name="none" className="size-5" />They need no access</label>
          </ActForm>}
        </Row>
        <Row i={item("done")} owner={owner}>
          <ol className="grid gap-1 list-decimal pl-5">{p.criteria.map((c, i) => <li key={i} className="text-[13.5px] text-ink-2">{c}</li>)}</ol>
          {p.measures.length > 0 && <Lines head="How success is measured" xs={p.measures} />}
          <Link href="#done" className="text-[13px] font-semibold underline underline-offset-2 text-ink-2 hover:text-ink w-fit">Tick them as the work goes</Link>
        </Row>
        <Row i={item("price")} owner={owner} />
        <Row i={item("deadline")} owner={owner} />
      </ul>
      <p className="text-[12.5px] text-ink-3 pt-2 border-t border-line">
        {p.terms ? `${owner ? "You" : p.terms.byName ?? "The owner"} confirmed these terms on ${fmtDate(p.terms.at, tz)}${p.terms.viaId ? ", when the Rule that posted it was switched on" : ""} (version ${p.terms.version.slice(0, 8)}). Any dispute is judged on what is written here.`
          : "Any dispute is judged on the checklist and the description as posted."}
      </p>
    </Card>
  );
}
