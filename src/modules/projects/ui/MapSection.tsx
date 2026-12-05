// The map with everything the server draws for it (Kirill, 2026-11-22): each brick's controls for its details (the steps list's own:
// what it waits on, take it out; posting a plan brick), the add-a-brick panel, and the steps list for List. Each brick also carries its
// card look, checks and tags (brick/extras, client call 2026-11-26), and the owner who may change the project moves the bricks by hand
// (map/arrange, 14:08).
import type { CSSProperties } from "react";
import Link from "next/link";
import type { Fmt } from "@/core/when";
import { WhyNot } from "@/ui/WhyNot";
import type { MapNode } from "../map";
import type { ProjectView } from "../project-queries";
import type { Workspace as Data } from "../workspace-queries";
import { ProjectMap } from "./ProjectMap";
import { Steps, LinkControls, AddJob } from "./Steps";
import { Workspace, BrickControls } from "./Workspace";
import { brickExtras, type Check } from "./brick/extras";
import { arrangeOf } from "./map/arrange";
import { NewBrick } from "./NewBrick";
import { StandardPieces } from "./StandardPieces";

type Gate = { ok: true } | { ok: false; why: string };

export function MapSection({ p, nodes, ws, gate, listGate, canEdit, candidates, fields, tz, now, view, looks = {}, checks = {}, covered = [] }: {
  p: ProjectView; nodes: MapNode[]; ws: Data[]; /** the viewer's right to act, said in full in every details panel */ gate: Gate; /** the list's gate, said once on the page */ listGate: () => Gate;
  canEdit: boolean; candidates: { id: string; code: string; title: string }[]; /** open fields, for a new brick */ fields: { id: string; name: string }[]; tz: Fmt; now: number; view: "map" | "list";
  /** each brick's card still, by its map id (the page reads the jobs' pictures) */ looks?: Record<string, CSSProperties>; /** each job's checks, by its id */ checks?: Record<string, Check[]>;
  /** standard pieces the business checks already show */ covered?: string[];
}) {
  const slots: Record<string, React.ReactNode> = {};
  if (p.isOwner) {
    for (const j of p.jobs) slots[j.id] = <LinkControls j={j} p={p} gate={() => gate} />;
    if (canEdit) for (const w of ws) for (const b of w.market) if (!b.postedJobId) slots[`${b.planId}:${b.seq}`] = <BrickControls b={b} w={w} canEdit />;
  }
  const extras = brickExtras(p, ws, looks, checks);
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
      <Steps p={p} gate={listGate} tz={tz} candidates={candidates} now={now} extras={extras} />
      <Workspace ws={ws} p={p} canEdit={canEdit} tz={tz} extras={extras} />
    </>
  );
  return (
    <>
      <ProjectMap nodes={nodes} slots={slots} addSlot={add} list={list} canRun={p.isOwner} canAdd={p.isOwner} initialView={view} unseen={p.unseen} lookCode={p.isOwner ? null : p.code}
        extras={extras} arrange={p.isOwner && canEdit && gate.ok ? arrangeOf(p, ws) : null} />
      {/* the standard pieces it lacks, greyed with Add (client call 2026-11-24, 01:22:35) */}
      {p.isOwner && canEdit && gate.ok && <StandardPieces projectId={p.id} titles={nodes.map((n) => n.title)} omit={covered} />}
    </>
  );
}
