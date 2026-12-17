"use client";
// The Dock is the Studio (design/34 cycle 3): "Ask about this page" opens the Studio itself, drawn as a column, told the page it is asked
// from, so the same conversation, cards, questions and powers are on every page, not a second, read-only assistant.
import { StudioChat } from "./StudioChat";
import type { ModelChoice } from "@/core/engine/models";
import type { ChatTurn } from "./TurnParts";
import type { CardState } from "./ProposalCard";
import type { ContextMeter } from "../context";

type Gate = { ok: true } | { ok: false; why: string };
export const DOCK_ASKS = ["What can I do on this page?", "What is waiting on me?", "What am I owed?"];
// the same empty start on every render: a fresh [] reads to StudioChat as the server's new conversation and wipes the answer (QA 2026-12-14 #57)
const NO_TURNS: never[] = [], NO_THREADS: never[] = [], NO_CARDS = {};

/** `thread`: the page's own conversation (a plan's, Checklist 33), so its chat goes on where it left off, with its meter. */
export function StudioDock({ page, models, cost, gate, thread, meter }: { page: { path: string; name: string }; models?: { choices: ModelChoice[]; picked: string }; cost: { turn: number; doc: number; cut: number; balance?: number }; gate: Gate; thread?: { id: string; turns: ChatTurn[]; proposals: Record<string, CardState> } | null; meter?: ContextMeter | null }) {
  return (
    <StudioChat column={{ title: page.name, suggestions: thread?.turns.length ? [] : DOCK_ASKS, screen: page, lead: `Ask about ${page.name}, your work, or anything you want made, planned or posted. It answers here; anything it would change is a card you confirm.` }}
      threads={NO_THREADS} threadId={thread?.id ?? null} turns={thread?.turns ?? NO_TURNS} proposals={thread?.proposals ?? NO_CARDS} meter={meter ?? null}
      starters={[]} cost={cost} gate={gate}
      canvas={null} plans={[]} sections={{}} pins={{ thread: [], project: [], job: [] }} projects={[]} work={[]} scope={null} jobScope={null}
      models={models} />
  );
}
