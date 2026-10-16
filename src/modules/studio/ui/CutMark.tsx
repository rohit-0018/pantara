// A cut's state as a mark in its hue, in the Studio's own words (Draft, Refused, Posted).
import { stateWord } from "@/ui/labels";
import { cutHue } from "./hue";

export function CutMark({ state }: { state: string }) {
  const h = cutHue(state);
  return (
    <span data-state={state} className="inline-flex items-center gap-1.5 rounded-full h-6 px-2.5 text-[11.5px] font-semibold whitespace-nowrap" style={{ background: h.room, color: h.deep }}>
      <span aria-hidden className="w-[3px] h-[10px] rounded-[2px]" style={{ background: h.solid }} />{stateWord("studio", state)}
    </span>
  );
}
