"use client";
// Settings · Profile picture (client call 2026-11-26, 41:14: "I should be able to change my profile picture ... see the default profile
// pictures, the premium profile pictures, just like you have on House, and then the limited edition profile pictures ... the ones you get
// on Race from completing certain things"). Three groups: the defaults, the House ones (locked unless the company is on House) and the
// Race's limited editions (locked until the company has earned that face). A person's picture is not stored anywhere yet, so a press says
// "Coming soon" and nothing is kept: the card above keeps the initials.
import { useState } from "react";

type Face = "Iron" | "Verdigris" | "Gold";
const HUES = ["pr", "ds", "in", "gr", "le", "cp", "it", "tk"] as const;
const RACE: { face: Face; at: number; ink: string; ground: string }[] = [
  { face: "Iron", at: 75, ink: "var(--color-iron-ink)", ground: "color-mix(in srgb, var(--color-iron) 26%, var(--color-surface))" },
  { face: "Verdigris", at: 125, ink: "var(--color-verdigris-ink)", ground: "color-mix(in srgb, var(--color-verdigris) 26%, var(--color-surface))" },
  { face: "Gold", at: 200, ink: "var(--color-gold-ink)", ground: "color-mix(in srgb, var(--color-gold) 30%, var(--color-surface))" },
];
const RANK: Record<Face, number> = { Iron: 1, Verdigris: 2, Gold: 3 };

const LOCK = <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>;

/** The House pictures: the initials on a field's colour with a drawn shape behind them, flat (no gradient), each its own. */
function HouseArt({ i, initials }: { i: number; initials: string }) {
  const h = HUES[(i * 3) % HUES.length]!;
  const solid = `var(--color-d-${h})`, room = `var(--color-d-${h}-room)`, deep = `var(--color-d-${h}-deep)`;
  const shape = [
    <circle key="a" cx="56" cy="56" r="34" fill={solid} />,
    <rect key="b" x="20" y="20" width="56" height="56" rx="10" transform="rotate(45 48 48)" fill={solid} />,
    <path key="c" d="M0 96 L96 0 L96 96 Z" fill={solid} />,
    <g key="d" fill={solid}><rect x="0" y="0" width="96" height="16" /><rect x="0" y="32" width="96" height="16" /><rect x="0" y="64" width="96" height="16" /></g>,
    <path key="e" d="M8 96 A40 40 0 0 1 88 96 Z" fill={solid} />,
    <g key="f" fill="none" stroke={solid} strokeWidth="8"><rect x="12" y="12" width="72" height="72" rx="14" /><rect x="30" y="30" width="36" height="36" rx="8" /></g>,
  ][i % 6];
  return (
    <svg aria-hidden viewBox="0 0 96 96" className="size-full">
      <rect width="96" height="96" fill={room} />
      {shape}
      <text x="48" y="58" textAnchor="middle" fontSize="28" fontWeight="800" fill={deep} style={{ fontFamily: "var(--font-sans)" }}>{initials}</text>
    </svg>
  );
}

/** One group of pictures under its name; "Coming soon" beside the name once one of them is pressed. */
function Group({ id, title, tag, locked, soon, children }: { id: string; title: string; tag?: React.ReactNode; locked?: boolean; soon: boolean; children: React.ReactNode }) {
  return (
    <div role="group" aria-labelledby={`pic-${id}`} className="grid gap-2.5 min-w-0">
      <div className="flex items-center gap-2 flex-wrap min-h-6">
        <h3 id={`pic-${id}`} className="text-[14px] font-[650]">{title}</h3>
        {tag}
        {locked && <span className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[12px] font-semibold bg-sunk text-ink-2">{LOCK}Locked</span>}
        {soon && <span role="status" className="text-[12.5px] font-semibold text-ink-2">Coming soon</span>}
      </div>
      <div className="flex flex-wrap gap-2.5">{children}</div>
    </div>
  );
}

const TILE = "relative grid place-items-center size-16 md:size-[72px] rounded-[18px] overflow-hidden cursor-pointer outline-offset-2 transition-shadow hover:shadow-[0_0_0_2px_var(--color-ink)] focus-visible:outline-2 focus-visible:outline-ink";

export function PicturePicker({ initials, house, face }: { initials: string; /** the company is on House */ house: boolean; /** the face the company has earned on the Race, if any */ face: Face | null }) {
  const [soon, setSoon] = useState<string | null>(null);
  const tile = TILE;
  const press = (group: string) => setSoon(group);
  return (
    <div className="grid gap-6">
      <Group id="default" title="Default" soon={soon === "default"}>
        {HUES.map((h, i) => (
          <button key={h} type="button" onClick={() => press("default")} aria-label={`Default picture ${i + 1}`} className={`${tile} text-[22px] font-[800]`} style={{ background: `var(--color-d-${h}-room)`, color: `var(--color-d-${h}-deep)` }}>{initials}</button>
        ))}
      </Group>
      <Group id="house" title="Premium" soon={soon === "house"} tag={<span className="house-badge inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold">House</span>} locked={!house}>
        {Array.from({ length: 6 }, (_, i) => (
          <button key={i} type="button" onClick={() => press("house")} aria-label={`House picture ${i + 1}${house ? "" : ", part of House"}`} className={`${tile} ${house ? "" : "opacity-60"}`}>
            <HouseArt i={i} initials={initials} />
            {!house && <span aria-hidden className="absolute right-1.5 bottom-1.5 grid place-items-center size-6 rounded-[8px] bg-surface text-ink-2">{LOCK}</span>}
          </button>
        ))}
        {!house && <a href="/premium" className="self-center text-[13px] font-semibold underline underline-offset-4">Part of House</a>}
      </Group>
      <Group id="race" title="Limited edition" soon={soon === "race"} tag={<span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold bg-sunk text-ink-2">From the Race</span>}>
        {RACE.map((r) => {
          const earned = !!face && RANK[face] >= RANK[r.face];
          return (
            <div key={r.face} className="grid gap-1 justify-items-center">
              <button type="button" onClick={() => press("race")} aria-label={`${r.face}${earned ? "" : `, earned at ${r.at} confirmed jobs`}`} className={`${tile} text-[22px] font-[800] ${earned ? "" : "opacity-55"}`} style={{ background: r.ground, color: r.ink }}>
                {initials}
                <span aria-hidden className="absolute left-2 top-2 size-2.5 rounded-[3px]" style={{ background: r.ink }} />
                {!earned && <span aria-hidden className="absolute right-1.5 bottom-1.5 grid place-items-center size-6 rounded-[8px] bg-surface text-ink-2">{LOCK}</span>}
              </button>
              <span className="text-[12px] text-ink-2">{earned ? r.face : `${r.at} jobs`}</span>
            </div>
          );
        })}
      </Group>
    </div>
  );
}
