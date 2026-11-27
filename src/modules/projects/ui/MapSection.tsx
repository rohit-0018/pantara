// The map with everything the server draws for it (Kirill, 2026-11-22): each brick's controls for its details (the steps list's own:
// what it waits on, take it out; posting a plan brick), the add-a-brick panel, and the steps list for List.
import Link from "next/link";
import type { Fmt } from "@/core/when";
import { WhyNot } from "@/ui/WhyNot";
import type { MapNode } from "../map";
import type { ProjectView } from "../project-queries";
import type { Workspace as Data } from "../workspace-queries";
import { ProjectMap } from "./ProjectMap";
import { Steps, LinkControls, AddJob } from "./Steps";
import { Workspace, BrickControls } from "./Workspace";
import { NewBrick } from "./NewBrick";

type Gate = { ok: true } | { ok: false; why: string };

export function MapSection({ p, nodes, ws, gate, listGate, canEdit, candidates, fields, tz, now, view }: {
  p: ProjectView; nodes: MapNode[]; ws: Data[]; /** the viewer's right to act, said in full in every details panel */ gate: Gate; /** the list's gate, said once on the page */ listGate: () => Gate;
  canEdit: boolean; candidates: { id: string; code: string; title: string }[]; /** open fields, for a new brick */ fields: { id: string; name: string }[]; tz: Fmt; now: number; view: "map" | "list";
}) {
  const slots: Record<string, React.ReactNode> = {};
  if (p.isOwner) {
    for (const j of p.jobs) slots[j.id] = <LinkControls j={j} p={p} gate={() => gate} />;
    if (canEdit) for (const w of ws) for (const b of w.market) if (!b.postedJobId) slots[`${b.planId}:${b.seq}`] = <BrickControls b={b} w={w} canEdit />;
  }
  const add = p.isOwner ? (
    <div className="grid gap-3">
      {!gate.ok ? <WhyNot why={gate.why} /> : <>
        {canEdit && fields.length > 0 && <NewBrick projectId={p.id} fields={fields} />}
        {candidates.length > 0 && <div className="grid gap-2 border-t border-line pt-3"><AddJob p={p} gate={gate} candidates={candidates} /></div>}
      </>}
      <Link href="/jobs/new" className="h-10 rounded-full border border-line text-[13.5px] font-semibold text-ink grid place-items-center hover:bg-sunk transition-colors">Post a job in full instead</Link>
    </div>
  ) : undefined;
  const list = (
    <>
      <Steps p={p} gate={listGate} tz={tz} candidates={candidates} now={now} />
      <Workspace ws={ws} p={p} canEdit={canEdit} tz={tz} />
    </>
  );
  return <ProjectMap nodes={nodes} slots={slots} addSlot={add} list={list} canRun={p.isOwner} canAdd={p.isOwner} initialView={view} unseen={p.unseen} />;
}
