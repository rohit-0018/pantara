// One real plan to start from (Checklist Part 5 item 73): each plan and job of a finished project, with what it really cost, how long it
// took, its result and who did it; and Start from this plan, which makes it the founder's own project, the same companies asked to join.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt } from "@/core/money";
import { ActForm } from "@/ui/ActForm";
import { copyablePlan } from "@/modules/projects/copy-queries";
import { copyPlanAction } from "@/app/_actions/outcomes";

export const metadata: Metadata = { title: "Real plan" };

export default async function RealPlan({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/projects/real/${code}`);
  const p = await copyablePlan(code, actor);
  if (!p) notFound();
  const own = actor.companyId === null ? false : actor.companyHandle === p.company.handle;
  const gate = !actor.companyId ? { ok: false as const, why: "Pick a company first: the copy becomes one of its projects." } : own ? { ok: false as const, why: "It is your own project." } : allowed(actor, "job.post", null);
  const companies = [...new Map(p.plans.flatMap((x) => x.bricks).filter((b) => b.who.kind === "company" && b.who.handle).map((b) => [b.who.handle!, b.who])).values()];
  return (
    <div className="grid gap-5 pt-2 max-w-[960px]">
      <Link href="/projects/real" className="text-[13px] text-ink-2 hover:underline justify-self-start">← Real plans</Link>
      <header className="grid gap-1">
        <span className="text-[12px] font-semibold text-ink-3">A real plan · by <Link href={`/record/${p.company.handle}`} className="underline underline-offset-2">{p.company.name}</Link></span>
        <h1 className="font-display font-[800] text-[28px] leading-[1.05] tracking-[-0.03em] text-ink [overflow-wrap:anywhere]">{p.title}</h1>
        {p.objective && <p className="text-[13.5px] text-ink-2">{p.objective}</p>}
        <p className="text-[13px] text-ink-2">{p.finished} of {p.all} jobs done · really cost {p.cost.length ? p.cost.map((c) => fmt(c.minor, c.currency)).join(" + ") : "nothing on the Market"}{p.days !== null ? ` · took ${p.days} day${p.days === 1 ? "" : "s"}` : ""}</p>
      </header>
      {p.plans.map((pl) => (
        <section key={pl.id} aria-label={pl.goal} className="grid gap-2 min-w-0">
          <h2 className="text-[16px] font-semibold text-ink">{pl.goal}</h2>
          {pl.successMeasure && <p className="text-[12.5px] text-ink-3">Success measured as: {pl.successMeasure}</p>}
          <div className="overflow-x-auto rounded-[14px] border border-line">
            <table className="w-full text-[12.5px] min-w-[640px]">
              <thead className="bg-paper text-ink-3 text-left"><tr><th className="px-3 py-2 font-semibold">Job</th><th className="px-3 py-2 font-semibold">Who did it</th><th className="px-3 py-2 font-semibold">Really cost</th><th className="px-3 py-2 font-semibold">Took</th><th className="px-3 py-2 font-semibold">Result</th></tr></thead>
              <tbody>{pl.bricks.map((b) => (
                <tr key={b.seq} className="border-t border-line align-top">
                  <td className="px-3 py-2 font-semibold text-ink [overflow-wrap:anywhere]">{b.title}{b.fieldName && <span className="block text-[11.5px] font-normal text-ink-3">{b.fieldName}</span>}</td>
                  <td className="px-3 py-2 text-ink-2">{b.who.handle ? <Link href={`/record/${b.who.handle}`} className="underline underline-offset-2">{b.who.name}</Link> : b.who.name}</td>
                  <td className="px-3 py-2 text-ink-2">{b.cost ? fmt(b.cost.minor, b.cost.currency) : b.credits !== null ? `${b.credits} credits` : b.who.kind === "in_house" && b.finished ? "No charge" : "Not done yet"}</td>
                  <td className="px-3 py-2 text-ink-2">{b.days === null ? "·" : `${b.days} day${b.days === 1 ? "" : "s"}`}</td>
                  <td className="px-3 py-2 text-ink-2">{b.result ?? "·"}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      ))}
      <section aria-label="Start from this plan" className="grid gap-2 rounded-[18px] border border-line bg-surface p-4">
        <h2 className="text-[15px] font-semibold">Start from this plan</h2>
        <p className="text-[13px] text-ink-2">It becomes a project of your own: the same plans and jobs, each priced at what it really cost and timed by how long it took. Nothing is posted and nothing is paid until you choose.</p>
        <ActForm action={copyPlanAction} submit="Start from this plan" gate={gate} className="grid gap-2">
          <input type="hidden" name="code" value={p.code} />
          {companies.length > 0 && <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="invite" defaultChecked /> Ask the same companies to join: {companies.map((c) => c.name).join(", ")}</label>}
        </ActForm>
      </section>
    </div>
  );
}
