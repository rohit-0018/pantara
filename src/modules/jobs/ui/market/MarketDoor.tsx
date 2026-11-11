// The Market's door (prototype legacy/src/app/market/page.tsx · Doorway + FieldBar): what you came for, one button, the two figures, the
// five readings as doors with their marks and what is open in each field. Every figure comes from marketDoor().
import Link from "next/link";
import { Tilt } from "@/ui/fx/Tilt";
import "./market.css";
import { PRoom, Label, Fig, compact, cx, type Hue } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { LensIcon, type LensName } from "./LensIcon";
import { FieldBar } from "./FieldBar";
import type { marketDoor } from "@/modules/jobs/market-queries";
import { fieldMoneyIn } from "@/modules/jobs/field-money";
import type { Rates } from "@/core/fx-pure";

/** The Market's own room: the hue the prototype gives the market surface (its PR blue), from the tokens. */
export const MARKET_HUE: Hue = { solid: "var(--color-d-pr)", room: "var(--color-d-pr-room)", deep: "var(--color-d-pr-deep)" };

type Door = Awaited<ReturnType<typeof marketDoor>>;
export type Reading = { id: LensName; name: string; n: number | null; sub?: string; href?: string; tone: string; on?: boolean };

export function MarketDoor({ door, signedIn, member, canPost = true, readings, fieldHref, activeField, currency, rates }: {
  door: Door; /** the viewer's currency and the day's rates: the field bar's money is every open job, said in one currency */ currency: string; rates: Rates; signedIn: boolean; member: boolean; /** false for a viewer or a restricted company: the doors to posting would only refuse */ canPost?: boolean; readings: Reading[]; fieldHref: (id: string) => string; activeField?: string;
}) {
  const [main, ...others] = door.committed;
  const money = main ? compact(main.total, main.currency, false, true) : null;
  // the field bar's money is every open job in the viewer's currency, at the day's rate when more than one currency is open
  const converted = door.committed.some((c) => c.currency !== currency);
  return (
    <PRoom tone="hue" hue={MARKET_HUE} className="grid gap-8 md:gap-10">
      <div className="grid justify-items-center text-center gap-3.5">
        <div className="flex items-center gap-2">
          <span aria-hidden className="w-[26px] h-[26px] rounded-[8px] grid place-items-center text-white" style={{ background: MARKET_HUE.solid }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></svg>
          </span>
          <Label>The Market</Label>
        </div>
        <h1 className="font-display font-[800] leading-[0.95] tracking-[-0.04em] text-[34px] md:text-[52px] [text-wrap:balance]">What are you looking for?</h1>
        <p className="text-[16px] md:text-[17.5px] max-w-[46ch]">Say what you want, or take what somebody else wants done.{!signedIn && " Anyone can read the public ones; join to take one."}</p>
        {/* one button on the door (prototype); posting and what you saved sit by the list */}
        {(!member || canPost) && <div className="mt-1"><ButtonLink href={signedIn ? "/studio" : "/join?to=/studio"}>Describe what you need</ButtonLink></div>}
      </div>

      <div className="flex justify-center gap-10 md:gap-14 text-center flex-wrap">
        <Fig size={34} value={door.open} label={door.withheld > 0 ? `you can read, of ${door.open + door.withheld} open` : "open right now"} className="justify-items-center"
          sub={door.demo > 0 ? `${door.demo} demonstration ${door.demo === 1 ? "row" : "rows"} shown, not counted` : undefined} />{/* the landing page and home count the same (openJob, 26 C-4) */}
        {money ? (
          <Fig size={34} prefix={money.symbol} value={money.figure} unit={money.unit} label="committed and unclaimed" className="justify-items-center" money={{ minor: main!.total, currency: main!.currency }}
            sub={others.length ? `plus ${others.map((o) => { const c = compact(o.total, o.currency); return `${c.symbol}${c.figure}${c.unit}`; }).join(", ")}` : undefined} />
        ) : (
          <Fig size={34} value="0" label="committed and unclaimed" className="justify-items-center" />
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-x-2 gap-y-3">
        {readings.map((r) => {
          const ink = r.on ? "#fff" : `color-mix(in srgb, ${r.tone} 34%, var(--color-ink))`;
          const inner = (
            <div className={cx("relative grid gap-2.5 h-full px-4 py-2.5 transition-colors", r.on ? "rounded-[20px] py-4" : "hover:bg-[color-mix(in_srgb,var(--color-surface)_45%,transparent)]")}
              style={{ color: ink, background: r.on ? r.tone : undefined, boxShadow: r.on ? "var(--lift-2)" : `inset 3px 0 0 ${r.tone}` }}>
              <span aria-hidden className="absolute inset-0 rounded-[inherit] fx-sheen" />
              <span style={{ color: r.on ? "#fff" : `color-mix(in srgb, ${r.tone} 62%, var(--color-ink))` }}><LensIcon name={r.id} size={22} /></span>
              <span className="grid gap-0.5">
                <span className="text-[15px] font-bold tracking-[-0.02em]">{r.name}</span>
                <span className="font-mono font-bold text-[20px] tracking-[-0.03em] leading-tight">{r.n === null ? <span className="font-sans text-[12.5px] font-semibold">{signedIn ? "Needs a company" : "Join to see"}</span> : r.n}</span>
                {r.sub && <span className="text-[11.5px] leading-[1.35]">{r.sub}</span>}
              </span>
            </div>
          );
          return <Tilt key={r.id} max={7} className="mkt-tile min-w-0">{r.href ? <Link href={r.href} scroll={r.href.startsWith("/market") ? false : undefined} aria-current={r.on ? "true" : undefined} className="block min-w-0">{inner}</Link> : <div className="min-w-0">{inner}</div>}</Tilt>;
        })}
      </div>

      {door.byField.length > 0 ? (
        <FieldBar currency={door.committed.length ? currency : null} converted={converted}
          fields={door.byField.map((f) => ({ id: f.id, name: f.name, n: f.n, hue: f.hue.solid, on: f.id === activeField, href: fieldHref(f.id), money: fieldMoneyIn(f.money, currency, rates).total.toString() }))} />
      ) : (
        <span className="text-[13px] text-center">Nothing real is open yet, so there is no spread by field to draw.</span>
      )}
    </PRoom>
  );
}
