// The Wire's masthead: the name, "What just happened", the live clock read off the feed below it, the lens chips with their
// counts, the field chips, and what you follow (each one a button that unfollows it), with Follow for the lens you are reading.
import type { Lens } from "../../queries";
import { Label, Chip } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { ActForm } from "@/ui/ActForm";
import { followAction, unfollowAction } from "@/app/_actions/feed";
import { WireClock } from "./WireClock";
import { WIRE_HUE } from "./WirePost";

type Gate = { ok: true } | { ok: false; why: string };
type F = { id: string; name: string; hue_solid: string; hue_room: string; hue_deep: string };

export function Masthead({ lens, counts, clock, fields, follows, canFollow, gate }: {
  lens: Lens; counts: { everything: number; following: number | null }; clock: { newestAt: number | null; served: number; today: number; reach: string | null };
  fields: F[]; follows: string[]; canFollow: boolean; gate: () => Gate;
}) {
  const fieldName = (id: string) => fields.find((f) => f.id === id)?.name ?? id;
  return (
    <header className="grid gap-4">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div className="grid gap-1.5 min-w-0">
          <span className="inline-flex items-center gap-2.5">
            <span aria-hidden className="w-6 h-6 rounded-[7px] grid place-items-center text-white" style={{ background: WIRE_HUE.solid }}><Icon name="wire" size={14} /></span>
            <Label className="tracking-[0.16em]">The Wire</Label>
          </span>
          <h1 className="font-display font-[800] text-[32px] md:text-[44px] leading-[0.95] tracking-[-0.04em]">What just happened</h1>
          <WireClock {...clock} hue={WIRE_HUE} />
        </div>
        <nav aria-label="Lens" className="flex gap-2 flex-wrap">
          <Chip href="/wire?lens=following" active={lens.kind === "following"} hue={WIRE_HUE} count={counts.following ?? undefined}>Following</Chip>
          <Chip href="/wire" active={lens.kind === "all"} hue={WIRE_HUE} count={counts.everything}>Everything</Chip>
        </nav>
      </div>
      <details className="group [&>summary::-webkit-details-marker]:hidden" open={lens.kind === "field"}>
        <summary className="cursor-pointer list-none inline-flex items-center gap-1.5 min-h-8 px-3.5 rounded-full bg-sunk text-[13px] font-semibold text-ink-2 hover:bg-line">
          {lens.kind === "field" ? fieldName(lens.fieldId) : "By field"}<span aria-hidden className="text-[10px] transition-transform group-open:rotate-180">▾</span>
        </summary>
        <nav aria-label="Fields" className="flex gap-1.5 flex-wrap mt-2">
          {fields.map((f) => <Chip key={f.id} href={`/wire?field=${f.id}`} active={lens.kind === "field" && lens.fieldId === f.id} hue={{ solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep }} className="min-h-7 px-3 text-[12px]">{f.name}</Chip>)}
        </nav>
      </details>
      {canFollow && (
        <div className="flex gap-2 flex-wrap items-center text-[12.5px]">
          <span className="text-ink-3">Following:</span>{follows.length === 0 && <span className="text-ink-3">nothing yet</span>}
          {follows.map((t) => <ActForm gate={gate()} key={t} action={unfollowAction} submit={`${t.startsWith("tag:") ? `#${t.slice(4)}` : fieldName(t.slice(6))} ×`} tone="quiet" follow={false} className="[&>div]:mt-0 [&_button]:px-3 [&_button]:py-1 [&_button]:text-[12.5px]"><input type="hidden" name="topic" value={t} /></ActForm>)}
          {(lens.kind === "topic" || lens.kind === "field") && <ActForm gate={gate()} action={followAction} submit={`Follow ${lens.kind === "topic" ? `#${lens.topic}` : fieldName(lens.fieldId)}`} tone="dark" follow={false} className="[&>div]:mt-0 [&_button]:px-3.5 [&_button]:py-1 [&_button]:text-[12.5px]"><input type="hidden" name="topic" value={lens.kind === "topic" ? `tag:${lens.topic}` : `field:${lens.fieldId}`} /></ActForm>}
        </div>
      )}
    </header>
  );
}
