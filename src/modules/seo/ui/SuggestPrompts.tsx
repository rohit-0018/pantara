"use client";
// Pantara AI suggests customer questions to track (GEO G9): a press reads the brand's site and facts and lists ideas, each with Add; an added
// one is marked "Suggested by Pantara AI" (provenance ai_suggested), never treated as search demand.
import { useState, useTransition } from "react";
import { ActForm } from "@/ui/ActForm";
import { Button } from "@/ui/prim";
import { suggestPromptsAction, addPromptAction } from "@/app/_actions/seo";

type Idea = { text: string; topic: string; funnel: string; branded: boolean };
type Gate = { ok: true } | { ok: false; why: string };

export function SuggestPrompts({ projectId, gate, price = 0 }: { projectId: string; gate: Gate; /** credits a round costs; none said at 0 */ price?: number }) {
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const ask = () => start(async () => { setErr(null); const r = await suggestPromptsAction(projectId); if (r.ok) setIdeas(r.ideas); else setErr(r.says); });
  return (
    <div className="grid gap-2">
      <Button type="button" size="sm" tone="line" onClick={ask} disabled={pending || !gate.ok}>{pending ? "Reading your site…" : `${ideas ? "Suggest more" : "Suggest questions for me"}${price ? ` · ${price} credit${price === 1 ? "" : "s"}` : ""}`}</Button>
      {err && <p role="alert" className="text-[12.5px] text-disputed-deep">{err}</p>}
      {ideas && (
        <div className="grid gap-1.5">
          <p className="text-[12px] text-ink-3">Suggested by Pantara AI from your site, facts and competitors. They are guesses at what customers ask, not search volumes: add the ones that sound like your customers.</p>
          <ul className="grid gap-1.5">{ideas.filter((i) => !added.has(i.text)).map((i) => (
            <li key={i.text} className="flex items-center gap-2 rounded-[12px] bg-sunk px-3 py-2 text-[13px]">
              <span className="flex-1 min-w-0 break-words">{i.text} <span className="text-[11.5px] text-ink-3">· {i.topic} · {i.funnel.replace("_", " ")}</span></span>
              <ActForm action={addPromptAction} submit="Add" tone="line" gate={gate} onDone={(o) => { if (o.ok) setAdded((s) => new Set(s).add(i.text)); }} className="[&>div]:mt-0 [&_button]:h-7 [&_button]:px-3">
                <input type="hidden" name="projectId" value={projectId} /><input type="hidden" name="text" value={i.text} /><input type="hidden" name="topic" value={i.topic} /><input type="hidden" name="funnel" value={i.funnel} /><input type="hidden" name="suggested" value="1" />
              </ActForm>
            </li>
          ))}</ul>
        </div>
      )}
    </div>
  );
}
