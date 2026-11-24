"use client";
// The Studio's model picker (Kirill 2026-11-16): the server reads the cookie and checks it against ENGINE_MODEL_CHOICES (core/engine/models).
import { useState } from "react";
import type { ModelChoice } from "@/core/engine/models";
import { MODEL_COOKIE, modelMenu } from "@/core/engine/model-pick";
import { Select } from "@/ui/Select";

export function ModelPick({ choices, initial, disabled, onPick }: { choices: ModelChoice[]; initial: string; disabled?: boolean; onPick?: (id: string) => void }) {
  const [v, setV] = useState(initial);
  if (choices.length < 2) return null;
  return (
    <Select value={v} disabled={disabled} aria-label="Model" title="The model the Studio answers and breaks plans down with; credits are weighed per model"
      onChange={(e) => { setV(e.target.value); onPick?.(e.target.value); document.cookie = `${MODEL_COOKIE}=${encodeURIComponent(e.target.value)}; path=/; max-age=31536000; samesite=lax`; }}
      className="!w-auto max-w-[11rem] [field-sizing:content] truncate !h-8 !py-0 !pl-3 !pr-7 !rounded-full !border-transparent !bg-sunk hover:!bg-line !text-[12.5px] font-semibold !text-ink-2 ![background-position:right_0.6rem_center] ![background-size:13px]">
      {modelMenu(choices).map((c) => <option key={c.id} value={c.id}>{c.label}{c.times !== 1 ? ` · ${c.times}× credits` : ""}{c.tag ? ` · ${c.tag}` : ""}</option>)}
    </Select>
  );
}
