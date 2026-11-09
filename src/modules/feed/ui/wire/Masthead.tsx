// The Wire's masthead: the name, "What just happened", the live clock read off the feed below it, the lens chips with their
// counts and "By field" on the heading's right (a menu of fields), and what you follow (each one a button that unfollows it), with Follow for the lens you are reading.
import type { Lens } from "../../queries";
import Link from "next/link";
import { Label, Chip } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { ActForm } from "@/ui/ActForm";
import { followAction, unfollowAction } from "@/app/_actions/feed";
import { WireClock } from "./WireClock";
import { WIRE_HUE } from "./WirePost";

type Gate = { ok: true } | { ok: false; why: string };
type F = { id: string; name: string; hue_solid: string; hue_room: string; hue_deep: string };

export function Masthead({ lens, counts, clock, fields, follows, canFollow, gate }: {
  lens: Lens; counts: { everything: number; following: number | null; trending: number }; clock: { newestAt: number | null; served: number; today: number; reach: string | null };
  fields: F[]; follows: string[]; canFollow: boolean; gate: () => Gate;
}) {
  const fieldName = (id: string) => fields.find((f) => f.id === id)?.name ?? id;
  const lenses = [
    { href: "/wire?lens=following", on: lens.kind === "following", icon: "people" as const, name: "Following", n: counts.following },
    ...(counts.trending > 0 ? [{ href: "/wire?lens=trending", on: lens.kind === "trending", icon: "flame" as const, name: "Trending", n: counts.trending }] : []),
    { href: "/wire", on: lens.kind === "all", icon: "wire" as const, name: "Everything", n: counts.everything },
  ];
  return (
    <header className="grid gap-4 relative pl-4 rise-stagger" style={{ boxShadow: `inset 4px 0 0 ${WIRE_HUE.solid}` }}>
      {/* the name and its clock on the left, the lenses on the right of the same row (pantara1 Wire) */}
      <div className="flex items-end justify-between gap-x-6 gap-y-4 flex-wrap">
        <div className="grid gap-1.5 min-w-0">
          <span className="inline-flex items-center gap-2.5">
            <span aria-hidden className="w-6 h-6 rounded-[7px] grid place-items-center text-white" style={{ background: WIRE_HUE.solid }}><Icon name="wire" size={14} /></span>
            <Label className="tracking-[0.16em]">The Wire</Label>
          </span>
          <h1 className="font-display font-[800] text-[32px] md:text-[44px] leading-[0.95] tracking-[-0.04em]">What just happened</h1>
          <WireClock {...clock} hue={WIRE_HUE} />
        </div>
        {/* one row that scrolls on a phone; the field menu hangs off the header, so the scroll does not clip it */}
        <div className="flex gap-2 items-start min-w-0 max-sm:w-full max-sm:overflow-x-auto max-sm:-mx-1 max-sm:px-1 max-sm:pb-1 sm:flex-wrap sm:justify-end">
          <nav aria-label="Lens" className="flex gap-1 shrink-0 rounded-[14px] bg-sunk p-1 shadow-[inset_0_1px_2px_rgba(27,20,32,.08)]">
            {lenses.map((l) => (
              <Link key={l.name} href={l.href} scroll={false} aria-current={l.on ? "true" : undefined} className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-[10px] text-[13px] font-semibold whitespace-nowrap ${l.on ? "text-white shadow-[var(--lift-2)]" : "text-ink-2 hover:text-ink hover:bg-surface"}`} style={l.on ? { background: WIRE_HUE.solid } : undefined}>
                <Icon name={l.icon} size={15} />{l.name}{l.n ? <span className={`font-mono text-[11.5px] font-medium ${l.on ? "text-white" : "text-ink-3"}`}>{l.n}</span> : null}
              </Link>
            ))}
          </nav>
          <details className="group shrink-0 sm:relative [&>summary::-webkit-details-marker]:hidden">
            <summary className={`cursor-pointer list-none inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[10px] text-[13px] font-semibold ${lens.kind === "field" ? "text-white" : "bg-surface text-ink-2 hover:text-ink"}`} style={lens.kind === "field" ? { background: WIRE_HUE.solid } : undefined}>
              {lens.kind === "field" ? fieldName(lens.fieldId) : "By field"}<span aria-hidden className="text-[10px] transition-transform group-open:rotate-180">▾</span>
            </summary>
            <nav aria-label="Fields" className="absolute z-20 mt-2 inset-x-0 sm:left-auto sm:right-0 sm:w-[420px] flex gap-1.5 flex-wrap rounded-[20px] bg-surface p-3 border border-line">
              {fields.map((f) => <Chip key={f.id} href={`/wire?field=${f.id}`} active={lens.kind === "field" && lens.fieldId === f.id} hue={{ solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep }} className="min-h-7 px-3 text-[12px]">{f.name}</Chip>)}
            </nav>
          </details>
        </div>
      </div>
      {canFollow && (follows.length > 0 || lens.kind === "topic" || lens.kind === "field") && (
        <div className="flex gap-2 flex-wrap items-center text-[12.5px]">
          {follows.length > 0 && <span className="text-ink-3">Following:</span>}
          {follows.map((t) => <ActForm gate={gate()} key={t} action={unfollowAction} submit={`${t.startsWith("tag:") ? `#${t.slice(4)}` : fieldName(t.slice(6))} ×`} tone="quiet" follow={false} className="[&>div]:mt-0 [&_button]:px-3 [&_button]:py-1 [&_button]:text-[12.5px]"><input type="hidden" name="topic" value={t} /></ActForm>)}
          {(lens.kind === "topic" || lens.kind === "field") && <ActForm gate={gate()} action={followAction} submit={`Follow ${lens.kind === "topic" ? `#${lens.topic}` : fieldName(lens.fieldId)}`} tone="dark" follow={false} className="[&>div]:mt-0 [&_button]:px-3.5 [&_button]:py-1 [&_button]:text-[12.5px]"><input type="hidden" name="topic" value={lens.kind === "topic" ? `tag:${lens.topic}` : `field:${lens.fieldId}`} /></ActForm>}
        </div>
      )}
    </header>
  );
}
