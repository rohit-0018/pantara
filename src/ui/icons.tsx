// Line icons, 18px, 1.6 stroke. One set, drawn here, no icon font.
export type IconName = "home" | "market" | "work" | "inbox" | "wire" | "money" | "all" | "bell" | "you" | "more" | "out" | "check" | "x" | "arrow" | "open" | "expand" | "shrink" | "eye" | "eye-off" | "ask"
  | "sliders" | "lock" | "shield" | "building" | "people" | "chart" | "laptop" | "phone" | "card" | "flame" | "search" | "mic" | "crown" | "chevron" | "help" | "doc" | "folder" | "bolt" | "sprout" | "rail-hide" | "rail-show" | "bookmark" | "checklist" | "plus" | "pin" | "download" | "grip" | "contacts"
  | "tag" | "pay-in" | "unlock" | "freeze" | "refund" | "split" | "receipt" | "wallet" | "pencil";

const PATHS: Record<IconName, React.ReactNode> = {
  crown: <path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z" />,
  bolt: <path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" />,
  sprout: <path d="M12 21v-8m0 0c0-4-3-6-7-6 0 4 3 6 7 6zm0-2c0-3.5 2.5-6 7-6 0 3.5-2.5 6-7 6z" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  bookmark: <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" />,
  checklist: <path d="M11 6h9M11 12h9M11 18h9M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  download: <path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 20h14" />,
  contacts: <><rect x="4" y="3" width="15" height="18" rx="2.5" /><circle cx="11.5" cy="10" r="2.6" /><path d="M7.5 17c.7-1.9 2.2-2.9 4-2.9s3.3 1 4 2.9M19 7h2M19 12h2M19 17h2" /></>,
  // the Studio sidebar's pin (agent/ui/SideSection PinButton), drawn on this grid
  pin: <path d="M14.25 3 21 9.75l-3 .75-3.75 3.75.75 4.5-1.5 1.5L7.5 15l-4.5 5.25.75.75L9 16.5l-3.75-3.75 1.5-1.5 4.5.75L15 8.25l-.75-3z" />,
  "rail-hide": <><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M9 4v16M16 10l-2 2 2 2" /></>,
  "rail-show": <><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M9 4v16M14 10l2 2-2 2" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 17h.01" /></>,
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  market: <><path d="M4 7h16l-1.2 11.2A2 2 0 0 1 16.8 20H7.2A2 2 0 0 1 5.2 18.2z" /><path d="M9 7V5a3 3 0 0 1 6 0v2" /></>,
  work: <><rect x="3" y="6" width="18" height="14" rx="3" /><path d="M8 6V4h8v2M3 12h18" /></>,
  inbox: <><path d="M3 13h5l2 3h4l2-3h5" /><rect x="3" y="4" width="18" height="16" rx="3" /></>,
  wire: <><path d="M4 6h16M4 12h10M4 18h16" /></>,
  money: <><rect x="3" y="6" width="18" height="12" rx="3" /><circle cx="12" cy="12" r="2.5" /><path d="M7 9.5v5M17 9.5v5" /></>,
  all: <><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></>,
  bell: <><path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  you: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  more: <><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></>,
  out: <><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M14 8l4 4-4 4M18 12H9" /></>,
  check: <path d="m5 12 5 5L20 7" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  grip: <g fill="currentColor" stroke="none">{[6, 12, 18].map((y) => [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />))}</g>,
  open: <path d="M7 17 17 7M9 7h8v8" />,
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  shrink: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />,
  ask: <><path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" /><path d="M8 10h8M8 13h5" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>,
  sliders: <><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" /><circle cx="15" cy="6" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="17" cy="18" r="2" /></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  pencil: <><path d="M4 20h4L19.3 8.7a2.1 2.1 0 0 0 0-3L18.3 4.7a2.1 2.1 0 0 0-3 0L4 16z" /><path d="M13.5 6.5l4 4" /></>,
  shield: <><path d="M12 3 4 6v6c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6z" /><path d="m9 12 2 2 4-4" /></>,
  building: <path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 9h2a2 2 0 0 1 2 2v10M3 21h18M8 7h4M8 11h4M8 15h4" />,
  people: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14c2.5 0 4 1.5 4.5 4" /></>,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />,
  laptop: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>,
  phone: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></>,
  flame: <path d="M12 3c.5 3-2.5 4.5-2.5 7.5a2.5 2.5 0 0 0 5 0c0-1-.4-1.8-.9-2.5 2.4 1.2 4.4 3.6 4.4 6.5a6 6 0 0 1-12 0c0-4.5 3.5-7.5 6-11.5z" />,
  card: <><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="9" cy="11" r="2" /><path d="M6 16c.6-1.4 1.7-2 3-2s2.4.6 3 2M15 10h3M15 13h3" /></>,
  doc: <><path d="M6 3h8l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" /><path d="M14 3v4h4M8.5 12h7M8.5 16h5" /></>,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a1 1 0 0 1 1 1V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  // the price card's stops (2026-12-08): the price agreed, money arriving, the lock opened, a freeze, money sent back, a split, the receipt, the payer's wallet
  tag: <><path d="M3.5 12.3V5A1.5 1.5 0 0 1 5 3.5h7.3a1.5 1.5 0 0 1 1.06.44l7.2 7.2a1.5 1.5 0 0 1 0 2.12l-7.3 7.3a1.5 1.5 0 0 1-2.12 0l-7.2-7.2a1.5 1.5 0 0 1-.44-1.06z" /><circle cx="8.5" cy="8.5" r="1.5" /></>,
  "pay-in": <><rect x="3" y="10" width="18" height="10" rx="2.5" /><circle cx="12" cy="15" r="2" /><path d="M12 2.5v5.5M9.5 5.5 12 8l2.5-2.5" /></>,
  unlock: <><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 7.75-1.4" /></>,
  freeze: <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 3.8 12 6l2.5-2.2M9.5 20.2 12 18l2.5 2.2M6.15 5.74 6.8 9l-3.15 1.07M20.35 13.94 17.2 15l.65 3.27M3.65 13.94 6.8 15l-.65 3.27M17.85 5.74 17.2 9l3.15 1.07" />,
  refund: <><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>,
  split: <path d="M12 21v-7l-6.5-6.5M12 14l6.5-6.5M5.5 12.5v-5h5M18.5 12.5v-5h-5" />,
  receipt: <><path d="M5.5 3h13a.5.5 0 0 1 .5.5V21l-2.33-1.5L14.33 21 12 19.5 9.67 21l-2.34-1.5L5 21V3.5a.5.5 0 0 1 .5-.5z" /><path d="M9 8h6M9 11.5h6M9 15h3.5" /></>,
  wallet: <><rect x="3" y="6" width="18" height="14" rx="3" /><path d="M5 6.5 15.5 3.6a1.5 1.5 0 0 1 1.9 1.45V6M21 11h-4a2 2 0 0 0 0 4h4" /></>,
  "eye-off": <><path d="M3 3l18 18" /><path d="M10.6 5.6Q11.3 5.5 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.9M6.6 6.7C4 8.5 2.5 12 2.5 12S6 18.5 12 18.5c1.9 0 3.6-.6 5-1.5" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
};

export function Icon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {PATHS[name]}
    </svg>
  );
}
