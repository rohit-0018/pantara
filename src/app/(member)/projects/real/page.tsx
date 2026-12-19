// Real plans (Checklist Part 5 item 73): finished projects whose owners let other founders start from them, each with what it really cost,
// how long it took and what it got. Starting from what actually worked beats a blank page.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { fmt } from "@/core/money";
import { copyablePlans } from "@/modules/projects/copy-queries";

export const metadata = { title: "Real plans" };

export default async function RealPlans() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/projects/real");
  const plans = await copyablePlans(actor);
  return (
    <div className="grid gap-5 pt-2 max-w-[960px]">
      <Link href="/projects" className="text-[13px] text-ink-2 hover:underline justify-self-start">← Projects</Link>
      <header className="grid gap-2.5">
        <h1 className="font-display font-[800] text-[28px] leading-[1.05] tracking-[-0.03em] text-ink">Real plans</h1>
        <p className="text-[13.5px] text-ink-2">Projects other businesses finished here and chose to share: what each job really cost, how long it took, what it got and who did it. Start from one and it becomes your own plan, priced from what really happened, with the same companies asked to join.</p>
      </header>
      {plans.length === 0 ? <p className="text-[13.5px] text-ink-2">No business has shared a finished project yet.</p> : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {plans.map((p) => (
            <li key={p.id} className="grid gap-2 rounded-[18px] border border-line bg-surface p-4">
              <Link href={`/projects/real/${p.code}`} className="text-[16px] font-semibold text-ink hover:underline [overflow-wrap:anywhere]">{p.title}</Link>
              <p className="text-[12.5px] text-ink-3">By <Link href={`/record/${p.company.handle}`} className="underline underline-offset-2">{p.company.name}</Link></p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[12.5px]">
                <dt className="text-ink-3">Done</dt><dd className="text-ink-2">{p.finished} of {p.all} jobs</dd>
                <dt className="text-ink-3">Really cost</dt><dd className="text-ink-2">{p.cost.length ? p.cost.map((c) => fmt(c.minor, c.currency)).join(" + ") : "Nothing paid on the Market"}</dd>
                <dt className="text-ink-3">Took</dt><dd className="text-ink-2">{p.days === null ? "Not measured" : `${p.days} day${p.days === 1 ? "" : "s"} from first post to last finish`}</dd>
                <dt className="text-ink-3">Results</dt><dd className="text-ink-2">{p.results ? `${p.results} measured before and after` : "None measured yet"}</dd>
                {p.copies > 0 && <><dt className="text-ink-3">Started from</dt><dd className="text-ink-2">{p.copies} time{p.copies === 1 ? "" : "s"}</dd></>}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
