// Bricks you sell (client call 2026-11-26, 40:14: "I run a plumbing company, I have a corporate profile and I sell plumbing bricks. You need
// to be able to overview all of that inside a project"): the project's bricks the reader's own company holds, each with what it pays and
// where it stands. In your own project it is the overview of what your company sells: the jobs you hold that you added (projects.addSold),
// what each pays and where its money is, and your customers.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { addSoldAction, removeSoldAction } from "@/app/_actions/projects";
import type { SoldOverview } from "../../sold-queries";
import { fmt } from "@/core/money";
import type { ProjectView } from "../../project-queries";
import { jobState } from "../brick/BrickCard";
import { card, cardHead, cardTitle } from "./card";

type Gate = { ok: true } | { ok: false; why: string };
const MONEY: Record<SoldOverview["bricks"][number]["money"], { word: string; ink: string }> = {
  paid: { word: "Paid to you", ink: "text-verified-deep" }, held: { word: "Held for you", ink: "text-ink" }, "to pay in": { word: "Customer to pay in", ink: "text-disputed-deep" }, refunded: { word: "Refunded", ink: "text-ink-3" }, "not funded": { word: "No money yet", ink: "text-ink-3" },
};

/** `sold`: the reader's own project, as the overview of what its company sells; else the bricks it sells into someone else's. */
export function Sells({ p, sold, gate }: { p: Pick<ProjectView, "jobs"> & { id?: string }; sold?: SoldOverview & { projectId: string }; gate?: () => Gate }) {
  if (sold && gate) return <Overview o={sold} gate={gate} />;
  const mine = p.jobs.filter((j) => j.mine);
  return (
    <section aria-labelledby="psell-h" className={card} style={{ "--delay": "210ms" } as React.CSSProperties}>
      <div className={cardHead}>
        <h2 id="psell-h" className={cardTitle}>Bricks you sell</h2>
        {mine.length > 0 && <span className="text-[12px] text-ink-3 tabular-nums">{mine.length}</span>}
      </div>
      {mine.length ? (
        <ul className="grid gap-2.5">
          {mine.map((j) => {
            const st = jobState(j);
            return (
              <li key={j.id} className="flex items-start gap-2.5 min-w-0 text-[13px]">
                <span aria-hidden className="mt-[5px] inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: j.hue_solid }} />
                <Link href={`/jobs/${j.code}`} title={j.title} className="min-w-0 flex-1 font-semibold text-ink leading-[1.35] line-clamp-2 break-words hover:underline">{j.title}</Link>
                <span className="shrink-0 grid justify-items-end gap-0.5">
                  <span className="font-semibold text-ink tabular-nums whitespace-nowrap">{fmt(j.price, j.currency)}</span>
                  <span className={`text-[11.5px] font-semibold whitespace-nowrap ${st.ink}`}>{st.word}</span>
                </span>
              </li>
            );
          })}
        </ul>
      ) : <p className="text-[12.5px] text-ink-3">Nothing you sell is in it yet.</p>}
    </section>
  );
}

function Overview({ o, gate }: { o: SoldOverview & { projectId: string }; gate: () => Gate }) {
  return (
    <section aria-labelledby="psell-h" className={card} style={{ "--delay": "210ms" } as React.CSSProperties}>
      <div className={cardHead}>
        <h2 id="psell-h" className={cardTitle}>Bricks you sell</h2>
        {o.bricks.length > 0 && <span className="text-[12px] text-ink-3 tabular-nums">{o.bricks.length}</span>}
      </div>
      {o.payments.length > 0 && (
        <dl aria-label="Payments" className="grid gap-1 text-[12.5px] text-ink-2 tabular-nums">
          {o.payments.map((m) => (
            <div key={m.currency} className="flex flex-wrap gap-x-4 gap-y-0.5">
              <span><dt className="inline">Paid to you </dt><dd className="inline font-semibold text-verified-deep">{fmt(m.paid, m.currency)}</dd></span>
              <span><dt className="inline">Held for you </dt><dd className="inline font-semibold text-ink">{fmt(m.held, m.currency)}</dd></span>
              <span><dt className="inline">Still to come in </dt><dd className="inline font-semibold text-disputed-deep">{fmt(m.toPayIn, m.currency)}</dd></span>
              {m.unfunded > 0n && <span><dt className="inline">Not funded yet </dt><dd className="inline font-semibold text-ink-2">{fmt(m.unfunded, m.currency)}</dd></span>}
            </div>
          ))}
        </dl>
      )}
      {o.bricks.length ? (
        <ul className="grid gap-2.5">
          {o.bricks.map((b) => (
            <li key={b.id} className="flex items-start gap-2.5 min-w-0 text-[13px]">
              <span className="min-w-0 flex-1 grid gap-0.5">
                <Link href={`/jobs/${b.code}`} title={b.title} className="font-semibold text-ink leading-[1.35] line-clamp-2 break-words hover:underline">{b.title}</Link>
                <span className="text-[11.5px] text-ink-3">for <Link href={`/record/${b.customer.handle}`} className="hover:underline">{b.customer.name}</Link></span>
              </span>
              <span className="shrink-0 grid justify-items-end gap-0.5">
                <span className="font-semibold text-ink tabular-nums whitespace-nowrap">{fmt(b.price, b.currency)}</span>
                <span className={`text-[11.5px] font-semibold whitespace-nowrap ${MONEY[b.money].ink}`}>{MONEY[b.money].word}</span>
              </span>
              <ActForm gate={gate()} action={removeSoldAction} submit="Take off" tone="quiet" follow={false} className="[&>div]:mt-0 shrink-0 text-[11.5px]">
                <input type="hidden" name="projectId" value={o.projectId} /><input type="hidden" name="jobId" value={b.id} />
              </ActForm>
            </li>
          ))}
        </ul>
      ) : <p className="text-[12.5px] text-ink-3">Add the jobs your company does for customers to see their money and your customers here.</p>}
      {o.customers.length > 0 && (
        <div className="grid gap-1">
          <h3 className="text-[12px] font-semibold text-ink-2">Your customers</h3>
          <ul className="grid gap-0.5 text-[12.5px] text-ink-2">
            {o.customers.slice(0, 6).map((c) => <li key={c.handle}><Link href={`/record/${c.handle}`} className="font-semibold text-ink hover:underline">{c.name}</Link> · {c.jobs} job{c.jobs === 1 ? "" : "s"} · {c.total.map((t) => fmt(t.amount, t.currency)).join(" + ")}</li>)}
          </ul>
        </div>
      )}
      {o.candidates.length > 0 ? (
        <ActForm gate={gate()} action={addSoldAction} submit="Add a brick you sell" tone="line" follow={false} className="grid gap-2 [&>div]:mt-0">
          <input type="hidden" name="projectId" value={o.projectId} />
          <label className="grid gap-1 text-[12px] font-semibold text-ink-2">A job your company holds
            <select name="jobId" required className="h-9 rounded-[10px] border border-line bg-paper px-2 text-[13px] text-ink">
              {o.candidates.map((c) => <option key={c.id} value={c.id}>{c.title} · {c.customer} · {c.code}</option>)}
            </select>
          </label>
        </ActForm>
      ) : <p className="text-[12px] text-ink-3">Jobs you take on the market can be added here once you hold them.</p>}
    </section>
  );
}
