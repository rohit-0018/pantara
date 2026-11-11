// Why an open project step cannot be taken yet, said at the door where the button would be: what it waits on, each a link with where
// it stands, and which step of the project can be taken now. It replaced "See why it cannot be taken yet", a jump to one long sentence
// at the foot of the side column (J-CPAAAKE: step 9 of 9 behind three steps that were each waiting too).
import Link from "next/link";
import { STATE_LABEL } from "@/modules/jobs/schema";
import type { stepNote } from "../queries";

type Note = NonNullable<Awaited<ReturnType<typeof stepNote>>>;

export function StepWhy({ n }: { n: Note }) {
  const count = n.waitsOn.length + n.unseen;
  return (
    <div id="why" tabIndex={-1} className="grid gap-2.5 rounded-[14px] px-4 py-3.5 max-w-[62ch] scroll-mt-24" style={{ background: "light-dark(rgba(255,255,255,.6), rgba(255,255,255,.06))", boxShadow: "inset 3px 0 0 var(--color-delivered)" }}>
      <p className="text-[14px] font-semibold leading-[1.4]">Not takeable yet: this is step {n.step} of {n.of} in a project, and it waits on {count === 1 ? "an earlier step" : `${count} earlier steps`} that {count === 1 ? "is" : "are"} not confirmed.</p>
      <ul className="grid gap-1.5 text-[13px] leading-[1.4]" aria-label="What it waits on">
        {n.waitsOn.map((w) => (
          <li key={w.code} className="flex gap-2 items-baseline flex-wrap">
            <Link className="font-mono text-[12px] underline shrink-0" href={`/jobs/${w.code}`}>{w.code}</Link>
            <span className="min-w-0">{w.title}</span>
            <span className="text-[12px]" style={{ color: "var(--room-ink-2)" }}>· {STATE_LABEL[w.state] ?? w.state}{w.waiting ? ", itself waiting on an earlier step" : w.state === "open" ? ", nobody has taken it" : ""}</span>
          </li>
        ))}
        {n.unseen > 0 && <li style={{ color: "var(--room-ink-2)" }}>{n.unseen} step{n.unseen === 1 ? "" : "s"} you cannot see</li>}
      </ul>
      <p className="text-[13px] leading-[1.45]" style={{ color: "var(--room-ink-2)" }}>
        It can be taken once {count === 1 ? "that is" : "those are"} confirmed by both sides; save it to find it again.{" "}
        {n.startHere.length ? <>Where the project can start now: {n.startHere.map((s, i) => <span key={s.code}>{i ? ", " : ""}<Link className="underline" href={`/jobs/${s.code}`}>{s.code} {s.title}</Link></span>)}.</>
          : "No step of it you can see is open to take right now."}
      </p>
    </div>
  );
}
