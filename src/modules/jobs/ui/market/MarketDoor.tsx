// The Market's door (prototype legacy/src/app/market/page.tsx · Doorway + FieldBar): what you came for, the two figures, the five
// readings and what is open in each field. Every figure comes from marketDoor(); a reading the viewer cannot have is a door to join.
import Link from "next/link";
import { PRoom, Label, Fig, StackBar, compact, cx, type Hue } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import type { marketDoor } from "@/modules/jobs/market-queries";

/** The Market's own room: the hue the prototype gives the market surface (its PR blue), from the tokens. */
export const MARKET_HUE: Hue = { solid: "var(--color-d-pr)", room: "var(--color-d-pr-room)", deep: "var(--color-d-pr-deep)" };

type Door = Awaited<ReturnType<typeof marketDoor>>;
type Reading = { name: string; n: number | null; sub?: string; href?: string; tone: string; on?: boolean };

export function MarketDoor({ door, signedIn, member, canPost = true, readings, fieldHref, activeField }: {
  door: Door; signedIn: boolean; member: boolean; /** false for a viewer or a restricted company: the doors to posting would only refuse */ canPost?: boolean; readings: Reading[]; fieldHref: (id: string) => string; activeField?: string;
}) {
  const [main, ...others] = door.committed;
  const money = main ? compact(main.total, main.currency, false, true) : null;
  return (
    <PRoom tone="hue" hue={MARKET_HUE} className="grid gap-7">
      <div className="grid justify-items-center text-center gap-3">
        <div className="flex items-center gap-2">
          <span aria-hidden className="w-6 h-6 rounded-[7px] grid place-items-center text-[11px] font-bold" style={{ background: MARKET_HUE.solid, color: "#fff" }}>M</span>
          <Label>The Market</Label>
        </div>
        <h1 className="font-display font-[800] leading-[0.95] tracking-[-0.04em] text-[34px] md:text-[52px]">What are you looking for?</h1>
        <p className="text-[16px] max-w-[560px]">Say what you want, or take what somebody else wants done.{!signedIn && " Anyone can read the public ones; join to take one."}</p>
        <div className="flex gap-2 flex-wrap justify-center mt-1">
          {(!member || canPost) && <ButtonLink href={signedIn ? "/studio" : "/join?to=/studio"}>Describe what you need</ButtonLink>}
          {/* one filled button in view (design/21 rule 1); the others are doors */}
          {member && <>{canPost && <ButtonLink href="/jobs/new" tone="line" className="!border-current">Post a job</ButtonLink>}<ButtonLink href="/market/saved" tone="line" className="!border-current">Saved</ButtonLink></>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:flex md:justify-center md:gap-16 text-center">
        <Fig size={40} value={door.open} label={door.open === 1 ? "open job you can read" : "open jobs you can read"} sub={door.demo > 0 ? `real jobs only; the ${door.demo} demonstration ${door.demo === 1 ? "row" : "rows"} below ${door.demo === 1 ? "is" : "are"} not counted` : "real jobs only"} className="justify-items-center" />{/* the landing page and home count the same (openJob, 26 C-4) */}
        {money ? (
          <Fig size={40} prefix={money.symbol} value={money.figure} unit={money.unit} label="posted and not yet taken" className="justify-items-center" money={{ minor: main!.total, currency: main!.currency }}
            sub={others.length ? `plus ${others.map((o) => { const c = compact(o.total, o.currency); return `${c.symbol}${c.figure}${c.unit}`; }).join(", ")}` : main!.currency !== "GBP" ? main!.currency : undefined} />
        ) : (
          <Fig size={40} value="0" label="posted and not yet taken" className="justify-items-center" />
        )}
      </div>

      {/* from a tablet up: on a phone the five readings repeat the lens chips just below and pushed the list two screens down */}
      <div className="hidden md:grid md:grid-cols-5 gap-2 md:gap-0 md:divide-x" style={{ borderColor: "var(--room-line)" }}>
        {readings.map((r) => {
          const inner = (
            <div className={cx("grid gap-1 px-4 py-3 h-full rounded-[20px] md:rounded-none", r.on && "md:rounded-[20px]")} style={{ background: r.on ? `color-mix(in srgb, ${r.tone} 14%, var(--color-surface))` : undefined, boxShadow: r.on ? `inset 0 0 0 2px ${r.tone}` : undefined }}>{/* the active lens tinted in its own colour, as the prototype (Differences 5); light, so a persimmon lens does not read as an error on the blue room */}
              <span className="flex items-center gap-1.5 text-[12.5px] font-semibold"><span aria-hidden className="w-[3px] h-[11px] rounded-[2px]" style={{ background: r.tone }} />{r.name}</span>
              <span className="font-display font-[800] text-[26px] tracking-[-0.03em] leading-none">{r.n === null ? <span className="text-[13px] font-semibold">{signedIn ? "Needs a company" : "Join to see"}</span> : r.n}</span>
              {r.sub && <span className="text-[11.5px]">{r.sub}</span>}
            </div>
          );
          return r.href ? <Link key={r.name} href={r.href} scroll={r.href.startsWith("/market") ? false : undefined} className="hover:opacity-90" style={{ borderColor: "var(--room-line)" }}>{inner}</Link> : <div key={r.name} style={{ borderColor: "var(--room-line)" }}>{inner}</div>;
        })}
      </div>

      {door.byField.length > 0 ? (
        <div className="hidden md:grid gap-2">
          <StackBar height={12} scroll={false} parts={door.byField.map((f) => ({ label: f.id === activeField ? `${f.name} (shown)` : f.name, value: f.n, hue: f.hue.solid, href: fieldHref(f.id) }))} />
          <span className="text-[12.5px]">Width is what is open in each field; a name shows only that field.</span>
        </div>
      ) : (
        <span className="hidden md:block text-[13px] text-center">{door.demo > 0 ? "No real job is open yet, so there is no spread by field to draw. The cards below are demonstration rows." : "Nothing is open yet, so there is no spread by field to draw."}</span>
      )}
    </PRoom>
  );
}
