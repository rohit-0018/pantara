// The Members' Hall: every room as a door down one corridor. A room you are in stands ajar with its open work in the light,
// a door you clear is shut with a handle, a door you do not clear shows a keyhole. Only the leaf turns; the link box never moves.
import Link from "next/link";
import type { DirectoryRoom } from "../society-queries";
import { doorWord } from "./door";
import "./hall.css";

type State = "in" | "clear" | "locked";
const LIT_DOORS = 4; // two motes each: never more than eight in the hall

/** A door's leaf: wood, two panels and what you open it with. Decoration only. */
export function Leaf({ state }: { state: State }) {
  return (
    <span aria-hidden className="hall-leaf">
      <span className="hall-panel" /><span className="hall-panel" />
      {state === "locked" ? <span className="hall-keyhole" /> : <span className={state === "clear" ? "hall-handle" : "hall-knob"} />}
    </span>
  );
}

export function Hall({ rooms }: { rooms: DirectoryRoom[] }) {
  const mid = (rooms.length - 1) / 2;
  const inBefore = rooms.map((_, i) => rooms.slice(0, i).filter((r) => r.member).length);
  return (
    <div className="hall">
      <svg aria-hidden className="hall-set" viewBox="0 0 1000 240" preserveAspectRatio="none">
        <defs>
          <linearGradient id="hall-wl" x1="0" x2="1"><stop offset="0" stopColor="#d6bf98" /><stop offset="1" stopColor="#f3e6cd" /></linearGradient>
          <linearGradient id="hall-wr" x1="1" x2="0"><stop offset="0" stopColor="#d6bf98" /><stop offset="1" stopColor="#f3e6cd" /></linearGradient>
          <linearGradient id="hall-fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a5232" /><stop offset="1" stopColor="#3a2414" /></linearGradient>
          <radialGradient id="hall-end" cx=".5" cy=".35" r=".7"><stop offset="0" stopColor="#fff7e2" /><stop offset="1" stopColor="#ecd9b4" /></radialGradient>
        </defs>
        <path d="M0 0H1000L670 40H330Z" fill="#e2cfac" />
        <path d="M0 0L330 40V150L0 240Z" fill="url(#hall-wl)" />
        <path d="M1000 0L670 40V150L1000 240Z" fill="url(#hall-wr)" />
        <path d="M0 240L330 150H670L1000 240Z" fill="url(#hall-fl)" />
        <rect x="330" y="40" width="340" height="110" fill="url(#hall-end)" />
        <g stroke="#2a190c" strokeOpacity=".35" strokeWidth="1.2">{[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => <line key={k} x1={500 + k * 40} y1="150" x2={500 + k * 118} y2="240" />)}</g>
      </svg>
      <div className="hall-row">
        {rooms.map((r, i) => {
          const state: State = r.member ? "in" : r.verdict?.clears ? "clear" : "locked";
          const turn = mid > 0 ? ((mid - i) / mid) * 30 : 0; // the outer doors face the middle, as down a corridor
          const lit = state === "in" && inBefore[i]! < LIT_DOORS ? 2 : 0;
          return (
            <Link key={r.id} href={`/societies/${r.slug}`} aria-label={r.member ? `${r.name}: you are inside, ${r.openWork} open jobs` : `${r.name}: you are not inside; ${doorWord(r.door_kind)}`} data-state={state} className="hall-door group" style={{ "--turn": `${turn}deg` } as React.CSSProperties}>
              <span className="hall-frame">
                <span aria-hidden className="hall-light" />
                {state === "in" && <span aria-hidden className="hall-wedge" />}
                {Array.from({ length: lit }, (_, k) => <span key={k} aria-hidden className="hall-mote" style={{ "--k": k } as React.CSSProperties} />)}
                <Leaf state={state} />
                {r.member && <span className="hall-count font-display font-[800]">{r.openWork}</span>}
              </span>
              <span className="hall-plaque">
                <span className="text-[11px] font-semibold leading-tight line-clamp-2 group-hover:underline">{r.name}</span>
                <span className="text-[10.5px] leading-tight">{r.member ? "open jobs inside" : doorWord(r.door_kind)}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
