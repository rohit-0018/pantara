"use client";
// The trades already written up, as sentences to start from: one press puts it in the box, to cut as it is or to change first.
import type { Hue } from "@/ui/proto";

const SHOWN = 8; // the rest fold under "More", so twenty trades are not a wall of sentences

export function TryTrades({ trades }: { trades: { label: string; title: string; hue: Hue; own?: boolean }[] }) {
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
      <span className="text-[12.5px] text-ink-2">Or start from a trade already written up; it cuts the same way every time:</span>
      <input type="hidden" name="template" defaultValue="" />
      <div className="flex gap-2 flex-wrap" role="group" aria-label="Written-up trades">
        {trades.slice(0, SHOWN).map((t) => <Chip key={t.label} t={t} fill={fill} />)}
      </div>
      {trades.length > SHOWN && (
        <details className="text-[12.5px]">
          <summary className="cursor-pointer text-ink-2 font-semibold">More kinds of work ({trades.length - SHOWN})</summary>
          <div className="flex gap-2 flex-wrap mt-2" role="group" aria-label="More written-up trades">
            {trades.slice(SHOWN).map((t) => <Chip key={t.label} t={t} fill={fill} />)}
          </div>
        </details>
      )}
    </div>
  );
}

function Chip({ t, fill }: { t: { label: string; title: string; hue: Hue; own?: boolean }; fill: (t: { label: string; title: string }) => void }) {
  return (
    <button type="button" onClick={() => fill(t)} className="inline-flex items-center gap-1.5 min-h-8 px-3 rounded-full text-[12.5px] font-semibold text-left" style={{ background: t.hue.room, color: t.hue.deep }}>
      <span aria-hidden className="w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: t.hue.solid }} />{t.own && <span className="sr-only">Your trade: </span>}{t.title}{t.own && <span aria-hidden className="text-[10.5px] font-bold uppercase tracking-[0.06em]">· yours</span>}
    </button>
  );
}
