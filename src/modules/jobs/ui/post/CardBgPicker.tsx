// Step 5 of Post a job: the picture the job's card wears on the Market. Twenty-one radios named cardBg: the default (none: the colours of
// the field picked in step 1, still) and the twenty templates, grouped Moving, Video and Photo. Every swatch shows its still; the one
// under the pointer and the one picked play (CardMotion play="hover"), so the page never runs twenty canvases and videos at once.
// Plain radios, so the form posts the choice with no script.
import { CARD_BGS, CARD_BG_GROUPS, cardThumb } from "../card-bg";
import { CardMotion } from "../card-bg/CardMotion";
import type { Hue } from "@/ui/proto";

const NONE_HUE = { solid: "#5f7392", deep: "#2b3346" };

function Swatch({ id, name, value, ground }: { id: string; name: string; value: string; ground: { solid: string; deep: string } }) {
  return (
    <label className="group grid gap-1.5 cursor-pointer">
      <input type="radio" name="cardBg" value={id} defaultChecked={value === id} className="peer sr-only" />
      {/* the picked one is ringed in the house colour; focus shows the same ring for the keyboard */}
      <span aria-hidden className="relative block aspect-[5/4] overflow-hidden rounded-[14px] ring-2 ring-transparent ring-offset-2 ring-offset-surface peer-checked:ring-brand peer-focus-visible:ring-brand group-hover:ring-line transition-shadow"
        style={cardThumb(id || null, ground)}>
        <CardMotion kind={id || null} play="hover" foot={false} />
      </span>
      <span className="text-[12px] font-semibold text-ink-2 peer-checked:text-ink text-center">{name}</span>
    </label>
  );
}

export function CardBgPicker({ value, hue }: { value: string; /** the field picked in step 1, for the default's colours */ hue?: Hue }) {
  const ground = hue ?? NONE_HUE;
  return (
    <fieldset className="grid gap-4">
      <legend className="sr-only">The picture on the card</legend>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
        <Swatch id="" name="Default" value={value} ground={ground} />
      </div>
      {CARD_BG_GROUPS.map((g) => (
        <div key={g.kind} className="grid gap-2">
          <p className="text-[12px] font-semibold text-ink-3 uppercase tracking-[0.08em]">{g.label}</p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {CARD_BGS.filter((b) => b.kind === g.kind).map((b) => <Swatch key={b.id} id={String(b.id)} name={b.name} value={value} ground={ground} />)}
          </div>
        </div>
      ))}
    </fieldset>
  );
}
