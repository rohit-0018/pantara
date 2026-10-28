// The Market's door (prototype legacy/src/app/market/page.tsx · Doorway + FieldBar), recut as a counter rather than a hall: the name and
// the claim on the left, the two figures on the right, one wide search box anybody can use, the five readings as chips that filter in
// place, and what is open in each field. Every figure comes from marketDoor(). Nothing the hall said is lost: a reading's meaning sits
// in its tooltip and is read aloud; the figures and the field bar keep their words.
import Link from "next/link";
import Form from "next/form";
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

export function MarketDoor({ door, signedIn, member, canPost = true, readings, fieldHref, activeField, currency, rates, q }: {
  door: Door; /** the viewer's currency and the day's rates: the field bar's money is every open job, said in one currency */ currency: string; rates: Rates; signedIn: boolean; member: boolean; /** false for a viewer or a restricted company: the doors to posting would only refuse */ canPost?: boolean; readings: Reading[]; fieldHref: (id: string) => string; activeField?: string; /** what the search box holds now */ q?: string;
}) {
  const [main, ...others] = door.committed;
  const money = main ? compact(main.total, main.currency, false, true) : null;
  // the field bar's money is every open job in the viewer's currency, at the day's rate when more than one currency is open
  const converted = door.committed.some((c) => c.currency !== currency);
  return (
    // no `lit`: the pointer-following glow read as an orange blob chasing the mouse (feedback 2026-10-28); the room holds still
    <PRoom tone="dark" className="grid gap-6 md:gap-7">
      {/* the name and the claim on the left; the day's two figures on the right, where a counter keeps its till */}
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="grid gap-2.5 max-w-[56ch]">
          <div className="flex items-center gap-2">
            <span aria-hidden className="w-[26px] h-[26px] rounded-[8px] grid place-items-center text-white" style={{ background: MARKET_HUE.solid }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></svg>
            </span>
            <Label>The Market</Label>
          </div>
          <h1 className="font-display font-[800] leading-[0.95] tracking-[-0.04em] text-[30px] md:text-[40px] [text-wrap:balance]">What are you looking for?</h1>
          <p className="text-[14.5px] md:text-[15.5px] max-w-[52ch]">Say what you want, or take what somebody else wants done.{!signedIn && " Anyone can read the public ones; join to take one."}</p>
        </div>
        <div className="flex gap-8 md:gap-12">
          <Fig size={32} value={door.open} label={door.withheld > 0 ? `you can read, of ${door.open + door.withheld} open` : "open right now"}
            sub={door.demo > 0 ? `${door.demo} demonstration ${door.demo === 1 ? "row" : "rows"} shown, not counted` : undefined} />{/* the landing page and home count the same (openJob, 26 C-4) */}
          {money ? (
            <Fig size={32} prefix={money.symbol} value={money.figure} unit={money.unit} label="committed and unclaimed" money={{ minor: main!.total, currency: main!.currency }}
              sub={others.length ? `plus ${others.map((o) => { const c = compact(o.total, o.currency); return `${c.symbol}${c.figure}${c.unit}`; }).join(", ")}` : undefined} />
          ) : (
            <Fig size={32} value="0" label="committed and unclaimed" />
          )}
        </div>
      </div>

      {/* one wide box: type what you are after and press Search. The door's own search starts clean, with no filters carried in */}
      <div className="flex gap-2.5 flex-wrap items-center">
        {/* the one bright thing in the dark room is the box you type into: white on purpose, whatever theme stands around it */}
        <Form action="/market" scroll={false} role="search" className="flex items-center w-full sm:w-auto sm:flex-1 sm:min-w-[320px] h-12 rounded-full pl-4 pr-1.5 gap-2" style={{ background: "#fff", color: "#1b1420" }}>
          <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 opacity-50"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          {/* no focus ring on the inner box: the white pill is itself the focus; the global :focus-visible ring drew a second frame inside it */}
          <input key={`q:${q ?? ""}`} name="q" type="search" defaultValue={q ?? ""} maxLength={120} aria-label="Search the market"
            placeholder="Search jobs, e.g. token page, audit, landing copy…" className="mk-doorsearch flex-1 min-w-0 h-full bg-transparent text-[15px] placeholder:text-[color-mix(in_srgb,currentColor_45%,transparent)]" />
          <button type="submit" className="shrink-0 h-9 px-4 rounded-full text-[13.5px] font-semibold cursor-pointer" style={{ background: "#1b1420", color: "#fff" }}>Search</button>
        </Form>
        {/* the door's one button stands beside the box: say it in a sentence and the Studio cuts it into jobs */}
        {(!member || canPost) && <ButtonLink href={signedIn ? "/studio" : "/join?to=/studio"} size="lg">Describe what you need</ButtonLink>}
      </div>

      {/* the five readings, each a chip that filters this page in place; its meaning is the tooltip and is read aloud */}
      <div className="flex gap-2 flex-wrap" role="group" aria-label="Quick readings of the market">
        {readings.map((r) => {
          const count = r.n === null ? (signedIn ? "needs a company" : "join to see") : r.n;
          const inner = (
            // a quiet chip on the dark room: a breath of white for the ground, the reading's own colour lightened for its ink; still on hover
            <span title={r.sub} className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap"
              style={r.on ? { background: "var(--color-brand)", color: "#1b1420" } : { background: "rgba(255,255,255,0.07)", color: `color-mix(in srgb, ${r.tone} 30%, #fdfbff)`, boxShadow: `inset 3px 0 0 ${r.tone}` }}>
              <span style={{ color: r.on ? "#1b1420" : `color-mix(in srgb, ${r.tone} 55%, #fdfbff)` }}><LensIcon name={r.id} size={15} /></span>
              <span>{r.name}</span>
              <span className={cx("font-mono font-bold", r.n === null && "font-sans text-[11.5px] font-semibold opacity-80")}>{count}</span>
              {r.sub && <span className="sr-only">({r.sub})</span>}
            </span>
          );
          return r.href ? <Link key={r.id} href={r.href} scroll={r.href.startsWith("/market") ? false : undefined} aria-current={r.on ? "true" : undefined} className="min-w-0">{inner}</Link> : <span key={r.id} className="min-w-0">{inner}</span>;
        })}
      </div>

      {door.byField.length > 0 ? (
        <FieldBar currency={door.committed.length ? currency : null} converted={converted}
          fields={door.byField.map((f) => ({ id: f.id, name: f.name, n: f.n, hue: f.hue.solid, on: f.id === activeField, href: fieldHref(f.id), money: fieldMoneyIn(f.money, currency, rates).total.toString() }))} />
      ) : (
        <span className="text-[13px]">Nothing real is open yet, so there is no spread by field to draw.</span>
      )}
    </PRoom>
  );
}
