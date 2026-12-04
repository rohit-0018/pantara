// Join as an onboarding, not a plain form (client 2026-11-30: "onboarding animations, floating elements, a smooth flow"): around the card,
// a few pieces of Pantara itself float (a job brick, a tick both sides gave, a paid line, a Trust Score, what Pantara AI cut), dealt out
// from behind the card as the page opens and drifting after; at the top of the card, the three steps of the way in, the first lit. Plain
// markup and CSS (entry.css), so nothing waits on a script; the pieces are pictures of the product, hidden from a screen reader, and only
// on a screen wide enough to hold them beside the card. Still for reduced motion. Sign in floats pieces round the mark in its ink room
// (PitchFloaters, the user 2026-12-03: "have this floating in the enter page as well"); the two pages float their own (the client via the
// owner, 2026-12-04: "the floating pieces are the exact same for sign in and account creation, make them different"): Join what joining
// gives you, Sign in what is waiting for you since you were last here.
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";

const TICK = <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg>;

/** A job brick as the map draws it: its field's rule, field and price, title, where it stands. */
function Brick({ field, hue, price, title, state }: { field: string; hue: string; price: string; title: string; state: string }) {
  return (
    <span className="relative grid gap-1 w-[214px] rounded-[14px] bg-surface pl-[15px] pr-3 pt-2.5 pb-2.5 overflow-hidden shadow-[0_0_0_1px_var(--color-line),var(--lift-2)]">
      <span className="absolute inset-y-0 left-0 w-[4px]" style={{ background: hue }} />
      <span className="flex items-center gap-1.5 text-[11px] leading-[14px]"><span className="font-semibold text-ink-2">{field}</span><span className="ml-auto font-semibold text-ink tabular-nums">{price}</span></span>
      <span className="text-[13px] font-semibold leading-[1.22] text-ink">{title}</span>
      <span className="text-[11px] font-semibold text-ink-3">{state}</span>
    </span>
  );
}

/** A small card: a sign in its tile, a bold line and a quiet one under it. */
function Note({ icon, tile, ink, title, line }: { icon: React.ReactNode; tile: string; ink: string; title: string; line: string }) {
  return (
    <span className="inline-flex items-center gap-2.5 max-w-[252px] rounded-[16px] bg-surface pl-2.5 pr-3.5 py-2.5 shadow-[0_0_0_1px_var(--color-line),var(--lift-2)]">
      <span className="grid place-items-center size-9 shrink-0 rounded-[11px] text-[12px] font-bold" style={{ background: tile, color: ink }}>{icon}</span>
      <span className="grid min-w-0"><span className="text-[13px] font-semibold leading-[1.25] text-ink">{title}</span><span className="text-[11.5px] font-semibold leading-[1.3] text-ink-3">{line}</span></span>
    </span>
  );
}

type Piece = { at: React.CSSProperties; turn: string; from: string; drift: string; node: React.ReactNode };
/** Join's pieces, what joining gives you, each with where it stands beside the card, its turn, and the way it is dealt out from behind it. */
const PIECES: Piece[] = [
  { at: { left: "calc(50% - 560px)", top: "70px" }, turn: "-6deg", from: "240px, 60px", drift: "7.5s",
    node: <Brick field="Design" hue="var(--color-d-fe)" price="25 credits" title="Your first job, priced" state="Pantara AI makes it" /> },
  { at: { left: "calc(50% - 530px)", top: "262px" }, turn: "4deg", from: "200px, 0px", drift: "6.5s",
    node: <span className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-ink text-paper text-[13px] font-semibold shadow-[var(--lift-2)]">Held until you both tick</span> },
  { at: { left: "calc(50% - 600px)", top: "420px" }, turn: "3deg", from: "260px, -40px", drift: "8.5s",
    node: <span className="inline-flex items-center gap-2 h-11 pl-2 pr-4 rounded-full bg-surface text-[13px] font-semibold text-ink shadow-[0_0_0_1px_var(--color-line),var(--lift-2)]"><span className="grid place-items-center size-7 rounded-full bg-brand-soft"><Mark size={16} /></span>50 Pantara AI credits to try</span> },
  { at: { right: "calc(50% - 540px)", top: "60px" }, turn: "5deg", from: "-220px, 70px", drift: "7s",
    node: (
      <span className="grid justify-items-center gap-1 w-[132px] rounded-[18px] bg-surface px-4 py-3.5 shadow-[0_0_0_1px_var(--color-line),var(--lift-2)]">
        <span className="relative grid place-items-center size-[66px]">
          <svg width="66" height="66" viewBox="0 0 66 66" className="absolute inset-0 -rotate-90"><circle cx="33" cy="33" r="27" fill="none" stroke="var(--color-sunk)" strokeWidth="7" /><circle className="join-dial" cx="33" cy="33" r="27" fill="none" stroke="var(--color-verified)" strokeWidth="7" strokeLinecap="round" strokeDasharray="139 170" /></svg>
          <b className="relative font-display font-[800] text-[22px] tracking-[-0.03em] text-ink">82</b>
        </span>
        <span className="text-[11.5px] font-semibold text-ink-2">Trust Score</span>
      </span>
    ) },
  { at: { right: "calc(50% - 600px)", top: "262px" }, turn: "-4deg", from: "-250px, 10px", drift: "8s",
    node: <Note icon={<Icon name="people" size={17} />} tile="var(--color-d-rs)" ink="#ffffff" title="Join a society" line="Front End builders · 12 companies" /> },
  { at: { right: "calc(50% - 560px)", top: "440px" }, turn: "-3deg", from: "-200px, -50px", drift: "6.8s",
    node: <Note icon={TICK} tile="var(--color-verified-room)" ink="var(--color-verified-deep)" title="Your record starts" line="Every job the other side ticks" /> },
];

/** Sign in's pieces: what has been waiting for you since you were last here. */
const BACK: React.ReactNode[] = [
  <Note key="offers" icon={<Icon name="bell" size={17} />} tile="var(--color-brand)" ink="#1b1420" title="2 new offers" line="On Audit the bridge contracts" />,
  <span key="landed" className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-verified text-[#0d2417] text-[13px] font-semibold shadow-[var(--lift-2)]"><b className="font-display font-[800] text-[15px] tabular-nums">£1,800</b>landed</span>,
  <Note key="deck" icon={<Mark size={18} />} tile="var(--color-brand-soft)" ink="var(--color-brand-ink)" title="Pantara AI finished your deck" line="Seed round, 12 slides" />,
  <Note key="msg" icon="HA" tile="var(--color-d-sc)" ink="#ffffff" title="Halide Audits" line="Can you start on Monday?" />,
  <span key="ticked" className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-verified-room text-verified-deep text-[13px] font-semibold shadow-[var(--lift-2)]">{TICK}Your job was ticked done</span>,
  <Brick key="new" field="Front End" hue="var(--color-d-fe)" price="£2,600" title="Component library docs site" state="New in your fields" />,
];

function Pieces({ pieces, className }: { pieces: Piece[]; className: string }) {
  return (
    <div aria-hidden className={`join-floaters ${className} absolute inset-0 pointer-events-none`}>
      {pieces.map((p, i) => (
        <span key={i} className="join-piece absolute" style={{ ...p.at, "--turn": p.turn, "--from": p.from, "--drift": p.drift, "--i": i } as React.CSSProperties}>
          <span className="join-float block">{p.node}</span>
        </span>
      ))}
    </div>
  );
}

export function JoinFloaters() {
  return <Pieces pieces={PIECES} className="hidden xl:block" />;
}

/** Sign in's own pieces in its ink room, round the mark: in its corners and along its edges, clear of the mark in the middle, each dealt
 *  out from the mark once its squares have landed. The room only shows on a wide screen (entry.css .en-pitch). */
const AT_PITCH: Pick<Piece, "at" | "from">[] = [
  { at: { left: "5%", top: "7%" }, from: "160px, 140px" },
  { at: { left: "3%", top: "46%" }, from: "200px, 0px" },
  { at: { left: "7%", bottom: "10%" }, from: "160px, -140px" },
  { at: { right: "7%", top: "5%" }, from: "-160px, 140px" },
  { at: { right: "2%", top: "27%" }, from: "-200px, 60px" },
  { at: { right: "8%", bottom: "11%" }, from: "-160px, -140px" },
];
export function PitchFloaters() {
  return <Pieces pieces={BACK.map((node, i) => ({ ...PIECES[i]!, ...AT_PITCH[i]!, node }))} className="join-floaters-pitch" />;
}

/** The way in, in three steps: joining, the code sent to the email, then what brings you (/start). The bar of the step in hand fills as the
 *  page opens and a light keeps running along it; the next bar leans in (the user, 2026-12-03: "animate the progress bar"). */
const STEPS = ["Join", "Confirm your email", "What brings you"] as const;

export function JoinSteps({ at = 0 }: { at?: number }) {
  return (
    <ol aria-label={`Step ${at + 1} of ${STEPS.length}`} className="join-steps grid grid-cols-3 gap-2">
      {STEPS.map((s, i) => (
        <li key={s} className="grid gap-1.5 min-w-0" aria-current={i === at ? "step" : undefined}>
          <span className="relative block h-[5px] rounded-full bg-sunk overflow-hidden">
            {i <= at && <span className="join-fill absolute inset-0 rounded-full bg-brand" />}
            {/* the step in hand: a light runs along its bar; the next one's bar leans in a little, what comes after */}
            {i === at && <span aria-hidden className="join-run absolute inset-y-0 left-0 w-[34%] rounded-full" />}
            {i === at + 1 && <span aria-hidden className="join-next absolute inset-0 rounded-full bg-brand" />}
          </span>
          <span className={`text-[12px] leading-tight font-semibold sm:truncate ${i === at ? "text-ink" : "text-ink-3"}`}><span className="tabular-nums">{i + 1}</span> · {s}</span>
        </li>
      ))}
    </ol>
  );
}
