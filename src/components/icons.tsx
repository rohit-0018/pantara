import * as React from "react";

/* One icon per place. Geometric, 2px stroke, 20px grid. Each reads at 18px. */
const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export type IconName =
  | "home" | "market" | "work" | "record" | "money" | "inbox" | "workroom"
  | "consensus" | "network" | "race" | "wire" | "societies" | "life"
  | "analyst" | "clerk" | "trust" | "premium" | "onboarding" | "grid" | "search"
  | "request" | "offer" | "discount" | "filter" | "history" | "escrow"
  | "flame" | "clock" | "pin" | "close" | "split" | "box" | "eye" | "spark"
  /* ⛔ ROUND 28 · L5 · the bell, in the same 20×20 stroke grammar as the rest */
  | "bell";

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden style={{ display: "block", flex: "0 0 auto" }}>
      {PATHS[name]}
    </svg>
  );
}

const PATHS: Record<IconName, React.ReactNode> = {
  bell: <><path d="M10 3.2a4.4 4.4 0 014.4 4.4c0 3.6 1.2 4.6 1.2 4.6H4.4s1.2-1 1.2-4.6A4.4 4.4 0 0110 3.2z" {...S} /><path d="M8.4 14.8a1.7 1.7 0 003.2 0" {...S} /></>,
  home: <><path d="M3 8.6L10 3l7 5.6" {...S} /><path d="M5 8.4V16a1 1 0 001 1h8a1 1 0 001-1V8.4" {...S} /></>,
  /* market — a stall of blocks, some taken */
  market: <><rect x="2.6" y="3" width="6" height="6" rx="1.6" {...S} /><rect x="11.4" y="3" width="6" height="6" rx="1.6" {...S} /><rect x="2.6" y="11" width="6" height="6" rx="1.6" {...S} /><rect x="11.4" y="11" width="6" height="6" rx="1.6" fill="currentColor" stroke="none" /></>,
  /* work — a stack with a clock hand */
  work: <><rect x="2.6" y="4" width="14.8" height="12" rx="2.4" {...S} /><path d="M10 7.6v3l2 1.4" {...S} /></>,
  /* record — a wall of confirmed rows */
  record: <><path d="M3 5h14M3 10h9M3 15h11" {...S} /><circle cx="15.4" cy="10" r="2" {...S} /></>,
  money: <><rect x="2.4" y="5" width="15.2" height="10.4" rx="2.6" {...S} /><circle cx="10" cy="10.2" r="2.2" {...S} /><path d="M5.4 10.2h.01M14.6 10.2h.01" {...S} /></>,
  inbox: <><path d="M2.8 6.6A2.6 2.6 0 015.4 4h9.2a2.6 2.6 0 012.6 2.6v5a2.6 2.6 0 01-2.6 2.6H8l-3.4 2.8v-2.8a2.6 2.6 0 01-1.8-2.6z" {...S} /></>,
  workroom: <><rect x="2.4" y="5.4" width="10" height="9.2" rx="2.2" {...S} /><path d="M12.8 9l4.8-2.6v7.2L12.8 11z" {...S} /></>,
  /* consensus — a distribution */
  consensus: <><path d="M3 15c2.2 0 2.4-9 4.6-9S9.6 15 11.8 15s2.4-6.4 4.6-6.4" {...S} /><path d="M3 17h14" {...S} strokeWidth={1.2} /></>,
  network: <><circle cx="5" cy="6" r="2.1" {...S} /><circle cx="15" cy="6" r="2.1" {...S} /><circle cx="10" cy="14.6" r="2.1" {...S} /><path d="M6.8 7.2l2 5.6M13.2 7.2l-2 5.6M7 6h6" {...S} /></>,
  /* race — three columns of different height */
  race: <><rect x="3" y="10" width="3.6" height="7" rx="1.2" {...S} /><rect x="8.2" y="5.4" width="3.6" height="11.6" rx="1.2" {...S} /><rect x="13.4" y="12.4" width="3.6" height="4.6" rx="1.2" {...S} /></>,
  wire: <><path d="M3 15V9.4M7 15V5M11 15v-7M15 15v-3.6" {...S} /><circle cx="7" cy="3.4" r="1.1" fill="currentColor" stroke="none" /></>,
  societies: <><circle cx="7.4" cy="7.4" r="2.4" {...S} /><circle cx="13" cy="10.6" r="2.4" {...S} /><path d="M3.4 16.2a4.2 4.2 0 018 0M10.4 16.6a3.4 3.4 0 015.8-2.4" {...S} /></>,
  life: <><path d="M10 16.4S3.6 12.6 3.6 8.2A3.6 3.6 0 0110 6.2a3.6 3.6 0 016.4 2c0 4.4-6.4 8.2-6.4 8.2z" {...S} /></>,
  /* analyst — a spark in a speech shape */
  analyst: <><path d="M3 9.4A5.4 5.4 0 018.4 4h3.2A5.4 5.4 0 0117 9.4a5.4 5.4 0 01-5.4 5.4H8l-3.6 2.6v-3A5.4 5.4 0 013 9.4z" {...S} /><path d="M10 7.4l.9 1.9 1.9.9-1.9.9-.9 1.9-.9-1.9-1.9-.9 1.9-.9z" fill="currentColor" stroke="none" /></>,
  clerk: <><path d="M5 2.8h6.6L15.4 7v10.2H5z" {...S} /><path d="M11.4 2.8V7h4" {...S} /><path d="M7.6 11.4h5M7.6 14h3.4" {...S} /></>,
  trust: <><path d="M10 2.8l6 2.4v4.6c0 4-2.6 6.4-6 7.4-3.4-1-6-3.4-6-7.4V5.2z" {...S} /><path d="M7.6 10l1.8 1.8 3.4-3.6" {...S} /></>,
  premium: <><path d="M3 7l3.4 2.4L10 4l3.6 5.4L17 7l-1.4 8.2H4.4z" {...S} /></>,
  onboarding: <><circle cx="10" cy="10" r="7.2" {...S} /><path d="M6.8 10.2l2.2 2.2 4.4-4.6" {...S} /></>,
  grid: <><rect x="3" y="3" width="5.6" height="5.6" rx="1.4" {...S} /><rect x="11.4" y="3" width="5.6" height="5.6" rx="1.4" {...S} /><rect x="3" y="11.4" width="5.6" height="5.6" rx="1.4" {...S} /><rect x="11.4" y="11.4" width="5.6" height="5.6" rx="1.4" {...S} /></>,
  search: <><circle cx="8.8" cy="8.8" r="5.2" {...S} /><path d="M12.8 12.8l4 4" {...S} /></>,
  /* request — an open hand, palm up */
  request: <><path d="M10 3.4v7M10 3.4L7.2 6.2M10 3.4l2.8 2.8" {...S} /><path d="M4 11.4v2.2a3.4 3.4 0 003.4 3.4h5.2a3.4 3.4 0 003.4-3.4v-2.2" {...S} /></>,
  /* offer — the same hand, turned over */
  offer: <><path d="M10 16.6v-7M10 16.6l-2.8-2.8M10 16.6l2.8-2.8" {...S} /><path d="M4 8.6V6.4A3.4 3.4 0 017.4 3h5.2A3.4 3.4 0 0116 6.4v2.2" {...S} /></>,
  /* discount — a price tag that fell */
  discount: <><path d="M10.4 2.8H16a1.2 1.2 0 011.2 1.2v5.6L9 17.8 2.2 11z" {...S} /><circle cx="13.4" cy="6.6" r="1.2" {...S} /><path d="M5.6 8.6l3.4 3.4M8.4 7.4l1.4 1.4" {...S} strokeWidth={1.4} /></>,
  filter: <><path d="M2.8 4.4h14.4l-5.6 6.4v5.2l-3.2 1.6v-6.8z" {...S} /></>,
  history: <><path d="M3.4 10a6.6 6.6 0 106.6-6.6 6.6 6.6 0 00-5 2.3" {...S} /><path d="M3 3.4v3.2h3.2" {...S} /><path d="M10 6.6V10l2.4 1.4" {...S} /></>,
  /* escrow — a strongbox with one slot */
  escrow: <><rect x="2.6" y="5.2" width="14.8" height="10.6" rx="2.4" {...S} /><path d="M7 5.2V4a3 3 0 016 0v1.2" {...S} /><path d="M10 9.4v2.6" {...S} strokeWidth={2.4} /></>,
  flame: <><path d="M10 17.2c3 0 5-2 5-4.6 0-3.4-3.2-4.4-3.2-7.4 0-1-.6-2-1.8-2.4.4 2.4-1.2 3.6-2.4 5.2-1 1.4-2.6 2.6-2.6 4.6 0 2.6 2 4.6 5 4.6z" {...S} /></>,
  clock: <><circle cx="10" cy="10" r="7" {...S} /><path d="M10 5.8V10l2.8 1.8" {...S} /></>,
  pin: <><path d="M8.2 2.8h3.6l-.6 4.4 3 2.6v1.4H6.8V9.8l3-2.6z" {...S} /><path d="M10 11.2v6" {...S} /></>,
  close: <><path d="M5.4 5.4l9.2 9.2M14.6 5.4l-9.2 9.2" {...S} /></>,
  /* split — one thing becoming two */
  split: <><path d="M3 10h3.4l2.6-4.4h8M9 14.4l-2.6-4.4M17 5.6l-2.2-2M17 5.6l-2.2 2M17 14.4H9M17 14.4l-2.2-2M17 14.4l-2.2 2" {...S} /></>,
  box: <><path d="M3 6.4L10 3l7 3.4v7.2L10 17l-7-3.4z" {...S} /><path d="M3 6.4l7 3.4 7-3.4M10 9.8V17" {...S} /></>,
  eye: <><path d="M1.8 10S4.8 4.8 10 4.8 18.2 10 18.2 10 15.2 15.2 10 15.2 1.8 10 1.8 10z" {...S} /><circle cx="10" cy="10" r="2.2" {...S} /></>,
  spark: <><path d="M10 2.6l1.7 4.9 4.9 1.7-4.9 1.7L10 15.8l-1.7-4.9-4.9-1.7 4.9-1.7z" {...S} /><path d="M15.6 14.4l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" fill="currentColor" stroke="none" /></>,
};
