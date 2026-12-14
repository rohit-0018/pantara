"use client";
// The Dock is the Studio (design/34 cycle 3): "Ask about this page" opens the Studio itself, drawn as a column, told the page it is asked
// from, so the same conversation, cards, questions and powers are on every page, not a second, read-only assistant.
import { StudioChat } from "./StudioChat";
import type { ModelChoice } from "@/core/engine/models";

type Gate = { ok: true } | { ok: false; why: string };
export const DOCK_ASKS = ["What can I do on this page?", "What is waiting on me?", "What am I owed?"];
// the same empty start on every render: a fresh [] reads to StudioChat as the server's new conversation and wipes the answer (QA 2026-12-14 #57)
const NO_TURNS: never[] = [], NO_THREADS: never[] = [], NO_CARDS = {};

export function StudioDock({ page, models, cost, gate }: { page: { path: string; name: string }; models?: { choices: ModelChoice[]; picked: string }; cost: { turn: number; doc: number; cut: number }; gate: Gate }) {
  return (
    <StudioChat column={{ title: page.name, suggestions: DOCK_ASKS, screen: page, lead: `Ask about ${page.name}, your work, or anything you want made, planned or posted. It answers here; anything it would change is a card you confirm.` }}
      threads={NO_THREADS} threadId={null} turns={NO_TURNS} proposals={NO_CARDS}
      starters={[]} cost={{ ...cost, balance: 0 }} gate={gate}
      canvas={null} plans={[]} sections={{}} pins={{ thread: [], project: [], job: [] }} projects={[]} work={[]} scope={null} jobScope={null}
      models={models} />
  );
}
