"use client";
// The trades already written up, as sentences to start from: one press puts it in the box, to cut as it is or to change first.
import type { Hue } from "@/ui/proto";

export function TryTrades({ trades }: { trades: { label: string; title: string; hue: Hue }[] }) {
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
        {trades.map((t) => (
          <button key={t.label} type="button" onClick={() => fill(t)} className="inline-flex items-center gap-1.5 min-h-8 px-3 rounded-full text-[12.5px] font-semibold text-left" style={{ background: t.hue.room, color: t.hue.deep }}>
            <span aria-hidden className="w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: t.hue.solid }} />{t.title}
          </button>
        ))}
      </div>
    </div>
  );
}
