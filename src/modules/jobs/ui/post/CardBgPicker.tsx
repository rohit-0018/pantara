// Step 5 of Post a job: the picture the job's card wears on the Market. Radios named cardBg: the default (none: the colours of
// the field picked in step 1, still), the Standard gradients with their figures and the Premium pictures: Animated, GIFs, Video and
// Photo, each marked with House's crown in its top right corner (Kirill 2026-11-27: "premium in top right every card"; user 2026-11-28:
// "just the crown, remove the word premium"). Every swatch shows its still; the one
// under the pointer and the one picked play (CardMotion play="hover"), so the page never runs twenty canvases and videos at once.
// Plain radios, so the form posts the choice with no script. Any picture is House's (the step says so; jobs/acts/post.ts refuses one
// off House), so no tier is marked free.
import { CARD_BGS, CARD_BG_TIERS, GIFS_CREDIT, cardThumb } from "../card-bg";
import { Icon } from "@/ui/icons";
import { CardMotion } from "../card-bg/CardMotion";
import type { Hue } from "@/ui/proto";

const NONE_HUE = { solid: "#5f7392", deep: "#2b3346" };

function Swatch({ id, name, value, ground, premium = false }: { id: string; name: string; value: string; ground: { solid: string; deep: string }; premium?: boolean }) {
  return (
    <label className="group grid gap-1.5 cursor-pointer">
      <input type="radio" name="cardBg" value={id} defaultChecked={value === id} className="peer sr-only" />
      {/* the picked one is ringed in the house colour; focus shows the same ring for the keyboard */}
      {/* a gradient shows bare here, without the shade a card lays at its foot for the title (a swatch has no title) */}
      <span aria-hidden className="relative block aspect-[5/4] overflow-hidden rounded-[14px] ring-2 ring-transparent ring-offset-2 ring-offset-surface peer-checked:ring-brand peer-focus-visible:ring-brand group-hover:ring-line transition-shadow"
        style={cardThumb(id || null, ground, null, { foot: false })}>
        <CardMotion kind={id || null} play="hover" foot={false} />
        {premium && <span className="house-badge absolute top-1.5 right-1.5 grid place-items-center size-6 rounded-full shadow-[0_1px_3px_rgba(13,8,23,.35)]"><Icon name="crown" size={13} /></span>}
      </span>
      <span className="text-[12px] font-semibold text-ink-2 peer-checked:text-ink text-center">{name}{premium && <span className="sr-only">, Premium</span>}</span>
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
      {/* Default, then Standard (gradients), then Premium (animated, video, photo): user 2026-11-27 */}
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
                {CARD_BGS.filter((b) => b.kind === g.kind).map((b) => <Swatch key={b.id} id={String(b.id)} name={b.name} value={value} ground={ground} premium={t.tier === "Premium"} />)}
              </div>
              {/* GIPHY's terms ask for its credit where its GIFs are shown */}
              {g.kind === "gif" && <p className="text-[11.5px] text-ink-3"><a href={GIFS_CREDIT.link} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">{GIFS_CREDIT.text}</a></p>}
            </div>
          ))}
        </div>
      ))}
    </fieldset>
  );
}
