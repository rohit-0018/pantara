"use client";
// The project's Studio column is the Studio itself (design/34 cycle 2): StudioChat drawn as a column, so the project gets every one of the
// Studio's powers (Stop, Edit, Retry and versions, the typeahead and "/", answers queued while a reply comes, the template card, a turn that
// outlives the tab) instead of a copy that fell behind (AskStudio had none of them). No sides here: the project's page is the context.
import { StudioChat } from "./StudioChat";
import type { ChatTurn } from "./TurnParts";
import type { CardState } from "./ProposalCard";
import type { ModelChoice } from "@/core/engine/models";
import type { ContextMeter } from "../context";

/** What an empty project column says first (call 2026-12-07); a template's project opens on its seeded turn instead. */
export const COLUMN_LEAD = "Ask about this project, or ask for more work in it.";
type Gate = { ok: true } | { ok: false; why: string };
export type ColumnProps = {
  projectId: string; title: string; /** the project's own moves, said from where it stands */ suggestions?: string[];
  thread: { id: string | null; turns: ChatTurn[]; proposals: Record<string, CardState> }; /** a turn of it still answering, from a tab since closed */ running?: boolean;
  models?: { choices: ModelChoice[]; picked: string }; /** the next turn's context as the server assembles it */ meter?: ContextMeter | null; cost?: { turn: number; doc: number; cut?: number; balance?: number }; gate?: Gate;
};

export function StudioColumn({ projectId, title, suggestions = [], thread, running, models, meter, cost, gate = { ok: true } }: ColumnProps) {
  return (
    <StudioChat key={thread.id ?? `p-${projectId}`} column={{ projectId, title, suggestions, lead: COLUMN_LEAD }}
      threads={[]} threadId={thread.id} turns={thread.turns} proposals={thread.proposals} running={running}
      starters={[]} cost={{ turn: cost?.turn ?? 0, cut: cost?.cut ?? 0, doc: cost?.doc ?? 0, ...(typeof cost?.balance === "number" && { balance: cost.balance }) }} gate={gate}
      canvas={null} plans={[]} sections={{}} pins={{ thread: [], project: [], job: [] }} projects={[]} work={[]} scope={null} jobScope={null}
      models={models} meter={meter} />
  );
}
