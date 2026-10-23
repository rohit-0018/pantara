"use client";
// The trades already written up, as sentences to start from: one press puts it in the box, to cut as it is or to change first.
import type { Hue } from "@/ui/proto";

const SHOWN = 8;
const GRID = "grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-4 gap-1.5"; // the rest fold under "More", so twenty trades are not a wall of sentences

export function TryTrades({ trades, credits }: { trades: { label: string; title: string; hue: Hue; own?: boolean }[]; /** what a cut costs: a trade picked by name is metered like any cut (studio.decompose), so the line says so */ credits: number }) {
  if (!trades.length) return null;
  // the trade's name rides with its sentence: cut unchanged, it is that template's cut; edited, the words decide (rules.cutFromNamedTemplate)
  const fill = (t: { label: string; title: string }) => {
    const box = document.querySelector<HTMLTextAreaElement>('textarea[name="objective"]');
    const picked = box?.form?.querySelector<HTMLInputElement>('input[name="template"]');
    if (box) { box.value = t.title; box.focus(); }
    if (picked) picked.value = t.label;
  };
  return (
    <div className="grid gap-2">
      <span className="text-[12.5px] text-ink-2">Or start from a trade already written up. It cuts the same way every time{credits > 0 ? `, and costs the same ${credits} credit${credits === 1 ? "" : "s"} as your own sentence` : ", and costs nothing"}.</span>
      <input type="hidden" name="template" defaultValue="" />
      <div className={GRID} role="group" aria-label="Written-up trades">
        {trades.slice(0, SHOWN).map((t) => <Chip key={t.label} t={t} fill={fill} />)}
      </div>
      {trades.length > SHOWN && (
        <details className="text-[12.5px]">
          <summary className="cursor-pointer text-ink-2 font-semibold">More kinds of work ({trades.length - SHOWN})</summary>
          <div className={`${GRID} mt-2`} role="group" aria-label="More written-up trades">
            {trades.slice(SHOWN).map((t) => <Chip key={t.label} t={t} fill={fill} />)}
          </div>
        </details>
      )}
    </div>
  );
}

function Chip({ t, fill }: { t: { label: string; title: string; hue: Hue; own?: boolean }; fill: (t: { label: string; title: string }) => void }) {
  return (
    <button type="button" title={t.title} onClick={() => fill(t)} className="relative flex items-start gap-2 min-h-[52px] pl-3 pr-2.5 py-2 rounded-[12px] text-[12.5px] leading-[1.3] font-semibold text-left overflow-hidden hover:brightness-[0.97] focus-visible:outline-2" style={{ background: t.hue.room, color: t.hue.deep }}>
      <span aria-hidden className="absolute left-0 top-0 bottom-0 w-[3px]" style={{ background: t.hue.solid }} />
      <span className="line-clamp-3 min-w-0">{t.own && <span className="sr-only">Your trade: </span>}{t.title}</span>
      {t.own && <span aria-hidden className="ml-auto shrink-0 text-[10px] font-bold uppercase tracking-[0.06em]">yours</span>}
    </button>
  );
}
