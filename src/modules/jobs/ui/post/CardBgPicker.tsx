// Step 5 of Post a job: the picture the job's card wears on the Market. Six radios named cardBg: none (the field's own colours, drawn
// live from the field picked in step 1) and the five pictures. Plain radios, so the form posts the choice with no script.
import { CARD_BGS, cardGround } from "../card-bg";
import type { Hue } from "@/ui/proto";

const NONE_HUE = { solid: "#5f7392", deep: "#2b3346" };

export function CardBgPicker({ value, hue }: { value: string; /** the field picked in step 1, for the "none" swatch */ hue?: Hue }) {
  const opts = [{ id: "", name: "Field colours" }, ...CARD_BGS.map((b) => ({ id: String(b.id), name: b.name }))];
  return (
    <fieldset className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
      <legend className="sr-only">The picture on the card</legend>
      {opts.map((o) => (
        <label key={o.id || "none"} className="group grid gap-1.5 cursor-pointer">
          <input type="radio" name="cardBg" value={o.id} defaultChecked={value === o.id} className="peer sr-only" />
          {/* the picked one is ringed in the house colour; focus shows the same ring for the keyboard */}
          <span aria-hidden className="block aspect-[5/4] rounded-[14px] ring-2 ring-transparent ring-offset-2 ring-offset-surface peer-checked:ring-brand peer-focus-visible:ring-brand group-hover:ring-line transition-shadow"
            style={cardGround(o.id || null, hue ?? NONE_HUE)} />
          <span className="text-[12px] font-semibold text-ink-2 peer-checked:text-ink text-center">{o.name}</span>
        </label>
      ))}
    </fieldset>
  );
}
