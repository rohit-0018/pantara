// Your cuts (legacy/src/app/make "Blocks you are running", components/CutPlan): one card per cut with its state as the left rule,
// the cut drawn small as its steps (one mark per job in its field's hue, stacked by when it can start), and what it comes to.
// A refused cut says why, plainly, and nothing else.
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmtDateTime } from "@/core/when";
import { Band, Label, Money, Empty } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { deletePlanAction } from "@/app/_actions/studio";
import { QUIET_HUE, type StudioDesk } from "../studio-queries";
import { CutMark } from "./CutMark";
import { cutHue, fromLine } from "./hue";

type Cut = StudioDesk["cuts"][number];

function Steps({ c, fields }: { c: Cut; fields: StudioDesk["fields"] }) {
  if (!c.rows.length) return null;
  return (
    <div className="flex items-end gap-1.5 flex-wrap" role="img" aria-label={`${c.rows.length} jobs over ${c.shape.depth} step${c.shape.depth === 1 ? "" : "s"}, at most ${c.shape.atOnce} at once`}>
      {c.shape.perStep.map((rows, i) => (
        <span key={i} className="grid gap-[3px]">
          {rows.map((r) => <span key={r.seq} title={`#${r.seq} · ${fields[r.fieldId]?.name ?? r.fieldId}`} className="block w-5 h-[7px] rounded-[2px]" style={{ background: (fields[r.fieldId]?.hue ?? QUIET_HUE).solid }} />)}
        </span>
      ))}
    </div>
  );
}

function CutCard({ c, d, actor }: { c: Cut; d: StudioDesk; actor: Actor }) {
  const canAct = allowed(actor, "company.act", null);
  const refused = c.state === "refused";
  const cost = Object.entries(c.estimate.cost ?? {});
  return (
    <article className="rounded-[20px] bg-surface p-5 grid gap-3 min-w-0 content-start" style={{ boxShadow: `inset 4px 0 0 ${cutHue(c.state).solid}` }}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="flex items-center gap-2 flex-wrap"><CutMark state={c.state} /><Label>{c.path === "template" ? "Written-up trade" : c.path ? "Written for this sentence" : "Plan"}</Label></span>
        <span className="text-[11.5px] text-ink-3">{fmtDateTime(c.updated_at, actor.settings)}</span>
      </div>
      <Link className="font-display font-[800] tracking-[-0.03em] leading-[1.1] text-[18px] hover:underline break-words" href={refused ? "#" : `/studio/${c.id}`}>{c.objective.slice(0, 120)}</Link>
      {refused ? (
        <p className="rounded-[14px] px-3.5 py-3 text-[13px]" style={{ background: cutHue("refused").room, color: cutHue("refused").deep }}>{c.refusal_reason}</p>
      ) : (
        <>
          <Steps c={c} fields={d.fields} />
          <div className="flex items-baseline gap-x-4 gap-y-1 flex-wrap text-[12.5px] text-ink-2">
            {cost.length ? cost.map(([cur, v]) => <Money key={cur} minor={v} currency={cur} size={17} />) : <span>no price yet</span>}
            <span><b className="text-ink">{c.rows.length}</b> jobs</span>
            <span><b className="text-ink">{c.shape.depth}</b> step{c.shape.depth === 1 ? "" : "s"} deep</span>
            <span><b className="text-ink">{c.shape.atOnce}</b> at once</span>
            {c.estimate.weeks != null && <span><b className="text-ink">{c.estimate.weeks}</b> wk</span>}
          </div>
          {c.from_label && <div className="text-[12.5px] text-ink-3">{fromLine(c.from_label)}</div>}
        </>
      )}
      {(c.project_code || c.state !== "posted") && (
        <div className="flex items-center gap-3 flex-wrap">
          {c.project_code && <Link className="inline-flex items-center rounded-full bg-sunk px-3 h-8 text-[12.5px] font-semibold hover:bg-line" href={`/projects/${c.project_code}`}>project {c.project_code} →</Link>}
          {c.state !== "posted" && <ActForm gate={canAct} action={deletePlanAction} submit="Discard" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="planId" value={c.id} /></ActForm>}
        </div>
      )}
    </article>
  );
}

export function CutList({ d, actor }: { d: StudioDesk; actor: Actor }) {
  // a new account sees where its cuts will go, not nothing at all (26 V-49)
  if (!d.cuts.length) return <Band title="Your cuts" count={0}><Empty title="No cuts yet">Describe the work above and the Studio cuts it into priced jobs. Each cut stays here as a draft you can change, until you post it as a project.</Empty></Band>;
  return (
    <Band title="Your cuts" count={d.cuts.length} sub="Newest first. A draft is yours to change; a posted one is a project.">
      <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3 items-start">
        {d.cuts.map((c) => <CutCard key={c.id} c={c} d={d} actor={actor} />)}
      </div>
    </Band>
  );
}
