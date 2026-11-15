// Step 5 of Post a job: the picture the job's card wears on the Market. Eleven radios named cardBg: the default (none: the colours of
// the field picked in step 1, still) and the ten moving pictures, each moving in its swatch in its own colour. Plain radios, so the form
// posts the choice with no script.
import { CARD_BGS, cardGround } from "../card-bg";
import { CardMotion } from "../card-bg/CardMotion";
import type { Hue } from "@/ui/proto";

const NONE_HUE = { solid: "#5f7392", deep: "#2b3346" };

export function CardBgPicker({ value, hue }: { value: string; /** the field picked in step 1, for the default's colours */ hue?: Hue }) {
  const opts = [{ id: "", name: "Default" }, ...CARD_BGS.map((b) => ({ id: String(b.id), name: b.name }))];
  const ground = hue ?? NONE_HUE;
  return (
    <fieldset className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
      <legend className="sr-only">The picture on the card</legend>
      {opts.map((o) => (
        <label key={o.id || "none"} className="group grid gap-1.5 cursor-pointer">
          <input type="radio" name="cardBg" value={o.id} defaultChecked={value === o.id} className="peer sr-only" />
          {/* the picked one is ringed in the house colour; focus shows the same ring for the keyboard */}
          <span aria-hidden className="relative block aspect-[5/4] overflow-hidden rounded-[14px] ring-2 ring-transparent ring-offset-2 ring-offset-surface peer-checked:ring-brand peer-focus-visible:ring-brand group-hover:ring-line transition-shadow"
            style={cardGround(o.id || null, ground)}>
            <CardMotion kind={o.id || null} />
          </span>
          <span className="text-[12px] font-semibold text-ink-2 peer-checked:text-ink text-center">{o.name}</span>
        </label>
      ))}
    </fieldset>
  );
}
