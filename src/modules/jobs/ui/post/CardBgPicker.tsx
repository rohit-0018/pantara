// Step 5 of Post a job: the picture the job's card wears on the Market. Radios named cardBg: the default (none: the colours of
// the field picked in step 1, still), the Standard flat designs and the Premium pictures: Animated, Video and Photo. Every swatch shows its still; the one
// under the pointer and the one picked play (CardMotion play="hover"), so the page never runs twenty canvases and videos at once.
// Plain radios, so the form posts the choice with no script. Any picture is House's (the step says so; jobs/acts/post.ts refuses one
// off House), so no tier is marked free.
import { CARD_BGS, CARD_BG_TIERS, cardThumb } from "../card-bg";
import { Icon } from "@/ui/icons";
import { CardMotion } from "../card-bg/CardMotion";
import type { Hue } from "@/ui/proto";

const NONE_HUE = { solid: "#5f7392", deep: "#2b3346" };

function Swatch({ id, name, value, ground }: { id: string; name: string; value: string; ground: { solid: string; deep: string } }) {
  return (
    <label className="group grid gap-1.5 cursor-pointer">
      <input type="radio" name="cardBg" value={id} defaultChecked={value === id} className="peer sr-only" />
      {/* the picked one is ringed in the house colour; focus shows the same ring for the keyboard */}
      {/* a flat design shows bare here, without the shade a card lays at its foot for the title (a swatch has no title) */}
      <span aria-hidden className="relative block aspect-[5/4] overflow-hidden rounded-[14px] ring-2 ring-transparent ring-offset-2 ring-offset-surface peer-checked:ring-brand peer-focus-visible:ring-brand group-hover:ring-line transition-shadow"
        style={cardThumb(id || null, ground, null, { foot: false })}>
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
      {/* Default as a heading of its own, as Standard and Premium are; its one swatch named for what it shows (user 2026-11-27) */}
      <div className="grid gap-3">
        <p className="text-[14px] font-semibold text-ink">Default</p>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          <Swatch id="" name="Field colours" value={value} ground={ground} />
        </div>
      </div>
      {/* Default, then Standard (flat designs), then Premium (animated, video, photo): user 2026-11-27 */}
      {CARD_BG_TIERS.map((t) => (
        <div key={t.tier} className="grid gap-3 pt-3 border-t border-line">
          <p className="flex items-center gap-2 text-[14px] font-semibold text-ink">
            {t.tier === "Premium" && <span aria-hidden className="house-badge grid place-items-center size-6 rounded-full"><Icon name="crown" size={12} /></span>}
            {t.tier}
          </p>
          {t.groups.map((g) => (
            <div key={g.kind} className="grid gap-2">
              {g.label && <p className="text-[12.5px] font-semibold text-ink-3">{g.label}</p>}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {CARD_BGS.filter((b) => b.kind === g.kind).map((b) => <Swatch key={b.id} id={String(b.id)} name={b.name} value={value} ground={ground} />)}
              </div>
            </div>
          ))}
        </div>
      ))}
    </fieldset>
  );
}
