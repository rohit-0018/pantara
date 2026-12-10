// SEO & GEO as one desk (Kirill's review, 2026-11-22): the slim head, the guided check, and the checks as compact cards that open
// their reports in place. The server writes the dates in the member's own format and counts every card and report from the scans,
// so the client parts only draw and press.
import { fmtDate, fmtDateTime, type Fmt } from "@/core/when";
import type { SeoBoard } from "../seo-queries";
import { cardOf, hostOf, inFlight, reportOf, tookWords, type CardView, type ReportData } from "../report";
import { Head } from "./Head";
import { NewCheck } from "./NewCheck";
import { Checks } from "./Checks";
import { WeeklySites } from "./WeeklySites";
import { SeoMotion } from "./bits";
import { withSample } from "../sample";

type Gate = { ok: true } | { ok: false; why: string };

export function SeoDesk({ b: board, plan, fmt, gate, site }: { b: SeoBoard; plan: { name: string; included: boolean }; fmt: Fmt; /** sayOnce: the reason is read once on the page */ gate: () => Gate; /** carried from a project's page */ site?: string }) {
  // a plan without SEO & GEO and no checks of its own sees one sample check (seo/sample.ts) rather than an empty page; nothing on it posts
  const sample = !plan.included && board.scans.length === 0;
  const b = sample ? withSample(board, new Date()) : board; // the sample check's times are set back from the moment the page is drawn
  const cards: CardView[] = b.scans.map((s) => {
    const c = cardOf(s);
    return { ...c, when: fmtDateTime(s.done_at ?? s.created_at, fmt), took: tookWords(c.tookMs), createdIso: new Date(s.created_at).toISOString() };
  });
  const reports: Record<string, ReportData> = Object.fromEntries(b.scans.filter((s) => s.state === "done" && s.findings).map((s) => [s.id, reportOf(s, fmtDateTime(s.done_at ?? s.created_at, fmt))]));
  const busy = b.scans.find((s) => inFlight(s.state));
  const checkGate = plan.included ? gate() : null; // the guided check reads the reason first; the fixes' forms then stay quiet
  const postGate: Gate = sample ? { ok: false, why: "This is a sample check, so its fixes cannot be added. Checks of your own site come with House." } : gate();
  // the head's counts and the sites checked before stay the company's own: the sample is drawn below them, never counted as theirs
  const recent = [...new Set(board.scans.map((s) => s.site).filter((x): x is string => !!x))].slice(0, 3);
  return (
    <div className="grid gap-6 md:gap-8 pt-2">
      <SeoMotion />
      <Head b={board} plan={plan} />
      <NewCheck included={plan.included} planName={plan.name} gate={checkGate ?? { ok: true }} busy={busy ? hostOf(busy.site) : null} recent={recent} hadScans={board.scans.length > 0} site={site} />
      {plan.included && <WeeklySites sites={board.weekly.map((w) => ({ ...w, when: w.next ? fmtDate(w.next, fmt) : null }))} gate={checkGate ?? { ok: true }} />}
      <Checks cards={cards} reports={reports} hues={b.hues} gate={postGate} canCheck={plan.included && !!checkGate?.ok} included={plan.included} sample={sample} />
    </div>
  );
}
