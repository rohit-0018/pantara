"use client";
// Settings · Profile picture (client call 2026-11-26, 41:14: "I should be able to change my profile picture ... see the default profile
// pictures, the premium profile pictures, just like you have on House, and then the limited edition profile pictures ... the ones you get
// on Race from completing certain things"). Three groups: the defaults, the House ones (locked unless the company is on House) and the
// Race's limited editions (locked until the company has earned that face). A press saves it (accounts.setPicture, 0112) and the card
// above wears it; a locked one says why instead.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setPictureAction } from "@/app/_actions/settings";
import "./race-medal.css";

export type Face = "Iron" | "Verdigris" | "Gold";
const HUES = ["pr", "ds", "in", "gr", "le", "cp", "it", "tk"] as const;
export const RACE: { face: Face; at: number; metal: string; lit: string; plate: string }[] = [
  { face: "Iron", at: 75, metal: "#46536b", lit: "#9aa8c4", plate: "#e4e8f0" },
  { face: "Verdigris", at: 125, metal: "#0e8f6f", lit: "#7fd8bd", plate: "#dcf5ec" },
  { face: "Gold", at: 200, metal: "#b08514", lit: "#f0cf6a", plate: "#fbf1d2" },
];
export const RANK: Record<Face, number> = { Iron: 1, Verdigris: 2, Gold: 3 };

const LOCK = <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>;

/** The House pictures (the user, 2026-12-03: "use different ones, should be better"): six designs in Pantara's own shapes, the mark's
 *  rounded cells, bands and blocks in the landing's colours, each its own, flat (no gradient); the initials stand on every one. */
const INK = "#1b1420", WHITE = "#ffffff", GLASS = "#4e465b";
const MOSAIC = ["var(--color-brand)", "var(--color-verified)", "var(--house-accent)", "var(--op-accent)", null, "var(--color-d-pr)", "var(--color-d-in)", "var(--color-brand-deep)", "var(--color-d-fe)"];
const HOUSE: { ground: string; ink: string; art: React.ReactNode }[] = [
  // the mark: the ink box with its four cells at the corners
  { ground: "var(--color-brand-deep)", ink: WHITE, art: <g><rect x="10" y="10" width="20" height="20" rx="6" fill="var(--color-brand)" /><rect x="66" y="10" width="20" height="20" rx="6" fill={GLASS} /><rect x="10" y="66" width="20" height="20" rx="6" fill={GLASS} /><rect x="66" y="66" width="20" height="20" rx="6" fill="var(--color-verified)" /></g> },
  // persimmon blocks stepping round a corner
  { ground: "var(--color-brand)", ink: INK, art: <g><rect x="64" y="-18" width="48" height="48" rx="14" fill="var(--color-brand-deep)" /><rect x="68" y="68" width="34" height="34" rx="10" fill="#ffd7c9" /><rect x="-12" y="70" width="34" height="34" rx="10" fill="var(--color-brand-deep)" /></g> },
  // lavender: a large disc and a gold cell
  { ground: "var(--house-accent)", ink: "#241447", art: <g><circle cx="80" cy="84" r="38" fill="#9d86ea" /><rect x="10" y="10" width="22" height="22" rx="7" fill="var(--op-accent)" /></g> },
  // gold bands
  { ground: "var(--op-accent)", ink: INK, art: <g fill={INK} opacity="0.14"><rect x="-20" y="8" width="140" height="12" transform="rotate(-24 48 48)" /><rect x="-20" y="40" width="140" height="12" transform="rotate(-24 48 48)" /><rect x="-20" y="72" width="140" height="12" transform="rotate(-24 48 48)" /></g> },
  // a mosaic of the landing's colours, the initials on a plate at its middle
  { ground: "var(--color-surface)", ink: INK, art: <g>{MOSAIC.map((c, k) => <rect key={k} x={4 + (k % 3) * 30} y={4 + Math.floor(k / 3) * 30} width="28" height="28" rx="8" fill={c ?? "var(--color-surface)"} />)}</g> },
  // the confirm green split by an ink corner
  { ground: "var(--color-verified)", ink: WHITE, art: <g><path d="M0 0 H62 A34 34 0 0 1 28 34 V96 H0 Z" fill="var(--color-brand-deep)" /><rect x="62" y="62" width="22" height="22" rx="7" fill="#c9f2dd" /></g> },
];
function HouseArt({ i, initials }: { i: number; initials: string }) {
  const d = HOUSE[i % HOUSE.length]!;
  const plate = i % HOUSE.length === 4; // the mosaic carries its initials on a small plate
  return (
    <svg aria-hidden viewBox="0 0 96 96" className="size-full">
      <rect width="96" height="96" fill={d.ground} />
      {d.art}
      {plate && <rect x="26" y="32" width="44" height="32" rx="9" fill="var(--color-surface)" />}
      <text x="48" y={plate ? 54 : 58} textAnchor="middle" fontSize={plate ? 18 : 28} fontWeight="800" fill={d.ink} style={{ fontFamily: "var(--font-sans)", letterSpacing: "-0.02em" }}>{initials}</text>
    </svg>
  );
}

/** A limited edition from the Race (the user, 2026-12-03: "use different ones" and "limited edition should be animated"): a medal in its
 *  metal, a ring of the metal's light round a plate, the initials on it, and a band of light that crosses it (race-medal.css: on hover, and
 *  now and then while it is earned; still under reduced motion). Flat: the light is one pale band, never a gradient. */
export function RaceArt({ face, initials, earned = true }: { face: Face; initials: string; earned?: boolean }) {
  const r = RACE.find((x) => x.face === face) ?? RACE[0]!;
  return (
    <span className="race-medal relative block size-full overflow-hidden" data-earned={earned || undefined}>
      <svg aria-hidden viewBox="0 0 96 96" className="size-full">
        <rect width="96" height="96" fill={r.metal} />
        <rect x="12" y="12" width="72" height="72" rx="20" fill="none" stroke={r.lit} strokeWidth="4" />
        <rect x="22" y="22" width="52" height="52" rx="14" fill={r.plate} />
        {[[14, 14], [82, 14], [14, 82], [82, 82]].map(([x, y]) => <rect key={`${x}-${y}`} x={x! - 4} y={y! - 4} width="8" height="8" rx="2.5" fill={r.lit} />)}
        <text x="48" y="56" textAnchor="middle" fontSize="22" fontWeight="800" fill={r.metal} style={{ fontFamily: "var(--font-sans)", letterSpacing: "-0.02em" }}>{initials}</text>
      </svg>
      <span aria-hidden className="race-shine" />
    </span>
  );
}

/** One group of pictures under its name; why a locked one cannot be picked, or a refusal, beside the name. */
function Group({ id, title, tag, locked, say, children }: { id: string; title: string; tag?: React.ReactNode; locked?: boolean; say: string | null; children: React.ReactNode }) {
  return (
    <div role="group" aria-labelledby={`pic-${id}`} className="grid gap-2.5 min-w-0">
      <div className="flex items-center gap-2 flex-wrap min-h-6">
        <h3 id={`pic-${id}`} className="text-[14px] font-[650]">{title}</h3>
        {tag}
        {locked && <span className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[12px] font-semibold bg-sunk text-ink-2">{LOCK}Locked</span>}
        {say && <span role="status" className="text-[12.5px] font-semibold text-ink-2">{say}</span>}
      </div>
      <div className="flex flex-wrap gap-2.5">{children}</div>
    </div>
  );
}

const TILE = "relative grid place-items-center size-16 md:size-[72px] rounded-[18px] overflow-hidden cursor-pointer outline-offset-2 transition-shadow hover:shadow-[0_0_0_2px_var(--color-ink)] focus-visible:outline-2 focus-visible:outline-ink";

/** The picked picture, drawn: one of the designs below, or the initials on the brand when none (null). */
export function PictureArt({ picture, initials }: { picture: string | null; initials: string }) {
  const [group, v] = (picture ?? "").split(":");
  // eslint-disable-next-line @next/next/no-img-element -- a photo from LinkedIn's sign-in, served through Pantara's own signed address (0166)
  if (group === "photo" && picture!.startsWith("photo:/api/photo?")) return <img src={picture!.slice(6)} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />;
  if (group === "default") { const h = HUES[Number(v) % HUES.length]!; return <span className="grid place-items-center size-full font-[800]" style={{ background: `var(--color-d-${h}-room)`, color: `var(--color-d-${h}-deep)` }}>{initials}</span>; }
  if (group === "house") return <HouseArt i={Number(v)} initials={initials} />;
  if (group === "race") return <RaceArt face={(RACE.find((x) => x.face === v) ?? RACE[0]!).face} initials={initials} />;
  return <span className="grid place-items-center size-full bg-brand text-[#1b1420] font-[800]">{initials}</span>;
}

export function PicturePicker({ initials, house, face, picked: was = null }: { initials: string; /** the company is on House */ house: boolean; /** the face the company has earned on the Race, if any */ face: Face | null; /** the saved choice */ picked?: string | null }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string | null>(was);
  const [say, setSay] = useState<{ group: string; text: string } | null>(null);
  const [, start] = useTransition();
  const tile = TILE;
  const choose = (group: string, id: string, locked: string | null) => {
    if (locked) { setSay({ group, text: locked }); return; }
    const next = picked === id ? null : id; setPicked(next); setSay(null);
    start(async () => { const o = await setPictureAction(next); if (!o.ok) { setPicked(was); setSay({ group, text: o.says }); } else router.refresh(); });
  };
  const ring = (id: string) => (picked === id ? " shadow-[0_0_0_3px_var(--color-ink)]" : "");
  return (
    <div className="grid gap-6">
      <Group id="default" title="Default" say={say?.group === "default" ? say.text : null}>
        {HUES.map((h, i) => (
          <button key={h} type="button" onClick={() => choose("default", `default:${i}`, null)} aria-pressed={picked === `default:${i}`} aria-label={`Default picture ${i + 1}`} className={`${tile}${ring(`default:${i}`)} text-[22px] font-[800]`} style={{ background: `var(--color-d-${h}-room)`, color: `var(--color-d-${h}-deep)` }}>{initials}</button>
        ))}
      </Group>
      <Group id="house" title="Premium" say={say?.group === "house" ? say.text : null} tag={<span className="house-badge inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold">House</span>} locked={!house}>
        {Array.from({ length: 6 }, (_, i) => (
          <button key={i} type="button" onClick={() => choose("house", `house:${i}`, house ? null : "Part of House")} aria-pressed={picked === `house:${i}`} aria-label={`House picture ${i + 1}${house ? "" : ", part of House"}`} className={`${tile}${ring(`house:${i}`)} ${house ? "" : "opacity-60"}`}>
            <HouseArt i={i} initials={initials} />
            {!house && <span aria-hidden className="absolute right-1.5 bottom-1.5 grid place-items-center size-6 rounded-[8px] bg-surface text-ink-2">{LOCK}</span>}
          </button>
        ))}
        {!house && <a href="/premium" className="self-center text-[13px] font-semibold underline underline-offset-4">Part of House</a>}
      </Group>
      <Group id="race" title="Limited edition" say={say?.group === "race" ? say.text : null} tag={<span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold bg-sunk text-ink-2">From the Race</span>}>
        {RACE.map((r) => {
          const earned = !!face && RANK[face] >= RANK[r.face];
          return (
            <div key={r.face} className="grid gap-1 justify-items-center">
              <button type="button" onClick={() => choose("race", `race:${r.face}`, earned ? null : `Earned at ${r.at} confirmed jobs on the Race`)} aria-pressed={picked === `race:${r.face}`} aria-label={`${r.face}${earned ? "" : `, earned at ${r.at} confirmed jobs`}`} className={`${tile}${ring(`race:${r.face}`)} ${earned ? "" : "opacity-70"}`}>
                <RaceArt face={r.face} initials={initials} earned={earned} />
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
