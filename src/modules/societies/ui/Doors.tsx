// The directory's hero: where the rooms are, how many people hold a seat, how much work sits behind a door, and every room as a
// door tile (filled with its open work when you are inside it, outlined with its door word when you are not).
import Link from "next/link";
import { PRoom, Label, Fig } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import type { societyDirectory } from "../society-queries";
import { doorWord } from "./door";
import { noun } from "@/ui/words";
import { Tilt } from "@/ui/fx/Tilt";
import "./societies.css";

type Dir = Awaited<ReturnType<typeof societyDirectory>>;
const HUE = { solid: "var(--color-d-gr)", room: "var(--color-d-gr-room)", deep: "var(--color-d-gr-deep)" };

export function Doors({ d, canStart }: { d: Dir; canStart: boolean }) {
  const f = d.figures;
  const ways = [
    { href: "/societies#mine", name: "Your rooms", figure: f.mine, label: "you are a member" },
    { href: "/societies#open", name: "Open to you", figure: f.canEnter, label: "doors you clear now" },
    { href: "/societies#mine", name: "In your rooms", figure: f.inYourRooms, label: "open jobs scoped to them" },
  ];
  return (
    <PRoom tone="hue" hue={HUE} className="grid gap-8 text-center">
      <div className="rise-stagger grid gap-3 justify-items-center">
        <Label tone={HUE.deep} className="tracking-[0.18em]">Societies</Label>
        <h1 className="font-display font-[800] text-[34px] md:text-[52px] leading-[0.95] tracking-[-0.04em]">Rooms that decide who gets in</h1>
        <p className="text-[15px] max-w-[60ch]">A society is a room of companies in the same line of work: they post jobs only members see, and talk inside. Its door decides who gets in, and every card says whether you clear it.</p>
        {canStart && <ButtonLink href="/societies/new">Start a society</ButtonLink>}
      </div>
      <div className="flex justify-center gap-8 md:gap-14 flex-wrap">
        <Fig value={f.rooms} label={noun(f.rooms, "room") + " on the platform"} size={34} />
        <Fig value={f.memberships} label={noun(f.memberships, "membership") + " held"} size={34} />
        <Fig value={f.behindDoor} label={noun(f.behindDoor, "job") + " behind a door"} size={34} />
      </div>
      <div className="grid sm:grid-cols-3 gap-4 text-left">
        {ways.map((w) => (
          <Tilt key={w.name} max={6} className="h-full">
            <Link href={w.href} className="way relative grid gap-1 content-start hover:underline" style={{ "--hue": HUE.solid } as React.CSSProperties}>
              <span aria-hidden className="absolute inset-0 rounded-[inherit] fx-sheen" />
              <span className="text-[14px] font-semibold">{w.name}</span>
              <span className="font-display font-[800] text-[28px] leading-none">{w.figure}</span>
              <span className="text-[12px]">{w.label}</span>
            </Link>
          </Tilt>
        ))}
      </div>
      {d.rooms.length > 0 && (
        <div className="grid gap-3">
          <Label tone={HUE.deep}>{f.behindDoor > 0 ? (f.behindDoor === 1 ? "Where the one job went" : `Where the ${f.behindDoor} jobs went`) : "Every room"}</Label>
          <p className="text-[13px]">{d.rooms.length === 1 ? "One room" : `${d.rooms.length} rooms`}. You are inside {f.mine} of them, and only those show you their open jobs.</p>
          <div className="flex justify-center gap-3 flex-wrap">
            {d.rooms.slice(0, 12).map((r) => (
              <Tilt key={r.id} max={10}><Link href={`/societies/${r.slug}`} aria-label={r.member ? `${r.name}: you are inside, ${r.openWork} open jobs` : `${r.name}: you are not inside; ${doorWord(r.door_kind)}`} className="grid gap-1.5 justify-items-center w-[84px] hover:underline">
                <span className="door-tile relative overflow-hidden w-[64px] h-[64px] rounded-[14px] grid place-items-center font-display font-[800] text-[20px]" data-in={r.member ? "" : undefined} style={r.member ? { background: r.hue.solid, color: "var(--color-ink)" } : ({ background: "var(--color-surface)", color: r.hue.deep, "--ring": r.hue.solid } as React.CSSProperties)}>
                  <span aria-hidden className="absolute inset-0 fx-sheen" />
                  {/* inside: the door stands open in the room's colour with its open work; outside: shut, a keyhole and how you get in */}
                  {r.member ? r.openWork : <svg width="14" height="18" viewBox="0 0 14 18" aria-hidden><circle cx="7" cy="6" r="4" fill="currentColor" opacity=".55" /><path d="M5 9h4l1 8H4Z" fill="currentColor" opacity=".55" /></svg>}
                </span>
                <span className="text-[11px] font-semibold leading-tight line-clamp-2">{r.name}</span>
                <span className="text-[10.5px] leading-tight">{r.member ? "open jobs inside" : doorWord(r.door_kind)}</span>
              </Link></Tilt>
            ))}
          </div>
        </div>
      )}
    </PRoom>
  );
}
