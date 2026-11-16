"use client";
// The Studio's model picker (Kirill 2026-11-16): the server reads the cookie and checks it against ENGINE_MODEL_CHOICES (core/engine/models).
import { useState } from "react";
import type { ModelChoice } from "@/core/engine/models";

export function ModelPick({ choices, initial, disabled }: { choices: ModelChoice[]; initial: string; disabled?: boolean }) {
  const [v, setV] = useState(initial);
  if (choices.length < 2) return null;
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Model</span>
      <select value={v} disabled={disabled} title="The model the Studio answers and breaks plans down with; credits are weighed per model"
        onChange={(e) => { setV(e.target.value); document.cookie = `pantara_model=${encodeURIComponent(e.target.value)}; path=/; max-age=31536000; samesite=lax`; }}
        className="h-9 max-w-[11rem] truncate rounded-full border border-line bg-surface pl-3 pr-7 text-[12.5px] font-semibold text-ink-2 hover:text-ink appearance-none focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-60">
        {choices.map((c) => <option key={c.id} value={c.id}>{c.label}{c.times !== 1 ? ` · ${c.times}× credits` : ""}</option>)}
      </select>
      <span aria-hidden className="pointer-events-none absolute right-2.5 text-[10px] text-ink-3">▾</span>
    </label>
  );
}
