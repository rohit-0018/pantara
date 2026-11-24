// "What this answer changes" beside the question (pantara1 onboarding): the readers of this step first, then every other step's, lit once answered.
import Link from "next/link";
import { READS, type StepId } from "@/modules/accounts/onboarding";

export function Lands({ steps, at, done }: { steps: readonly { id: StepId; title: string }[]; at: StepId; done: Set<StepId> }) {
  const others = steps.filter((s) => s.id !== at && s.id !== "done");
  return (
    <aside aria-labelledby="lands-h" className="grid gap-5 rounded-[28px] bg-sunk px-5 py-6 md:px-6">
      <div className="grid gap-2.5">
        <h2 id="lands-h" className="text-[17px] font-bold tracking-[-0.02em]">What this answer changes</h2>
        <ul className="grid gap-1.5">{READS[at].map((r) => <Land key={r.what} r={r} lit />)}</ul>
      </div>
      {others.length > 0 && (
        <div className="grid gap-2.5 border-t border-line pt-4">
          <h3 className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">Where the other answers go</h3>
          {others.map((s) => (
            <div key={s.id} className="grid gap-1">
              <span className="text-[13px] font-semibold">{s.title}{done.has(s.id) ? <span className="text-ink-3 font-normal"> · answered</span> : null}</span>
              <ul className="grid gap-1">{READS[s.id].map((r) => <Land key={r.what} r={r} lit={done.has(s.id)} />)}</ul>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}

function Land({ r, lit }: { r: { what: string; to?: string }; lit: boolean }) {
  const body = <><span aria-hidden className={`inline-block w-[3px] h-[11px] rounded-[2px] shrink-0 mt-[5px] ${lit ? "bg-brand" : "bg-ink-4"}`} /><span>{r.what}</span></>;
  const cls = `flex gap-2 text-[13.5px] leading-[1.45] ${lit ? "text-ink" : "text-ink-3"}`;
  return <li>{r.to ? <Link href={r.to} className={`${cls} hover:underline`}>{body}</Link> : <span className={cls}>{body}</span>}</li>;
}
