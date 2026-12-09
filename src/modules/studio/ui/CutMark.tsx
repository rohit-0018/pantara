// A cut's state as a mark in its hue, in the Studio's own words (Draft, Refused, Posted).
import { stateWord } from "@/ui/labels";
import { cutHue } from "./hue";

export function CutMark({ state }: { state: string }) {
  const h = cutHue(state);
  return (
    // the state in words on its hue's room, no mark before it (the owner: no status dots or squares before a label)
    <span data-state={state} className="inline-flex items-center rounded-full h-6 px-2.5 text-[11.5px] font-semibold whitespace-nowrap" style={{ background: h.room, color: h.deep }}>
      {stateWord("studio", state)}
    </span>
  );
}
