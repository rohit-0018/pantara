// The head of the Wire's column, as X draws its home timeline: a bar that stays at the top while the posts scroll, the lenses as equal
// tabs, the one being read in bold over a short persimmon bar, and the fields under "By field". Under the bar, scrolling away with the
// posts, what the lens itself reads: a topic or a field with its Follow, or on Following what you follow, each a button that unfollows it.
import type { Lens } from "../../queries";
import Link from "next/link";
import { Chip } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { unfollowAction } from "@/app/_actions/feed";
import { FollowToggle } from "./FollowToggle";

type Gate = { ok: true } | { ok: false; why: string };
type F = { id: string; name: string; hue_solid: string; hue_room: string; hue_deep: string };

export function Masthead({ lens, counts, fields, follows, canFollow, gate, stick }: {
  lens: Lens; counts: { everything: number; following: number | null; trending: number };
  fields: F[]; follows: string[]; canFollow: boolean; gate: () => Gate; /** where the bar sticks: under the member's top bar, or the top */ stick: string;
}) {
  const fieldName = (id: string) => fields.find((f) => f.id === id)?.name ?? id;
  // the topic or field this lens reads, as topic_follows keeps it (tags in lower case, field codes in upper)
  const here = lens.kind === "topic" ? { topic: `tag:${lens.topic.toLowerCase()}`, name: `#${lens.topic.toLowerCase()}`, says: "Posts under this topic" }
    : lens.kind === "field" ? { topic: `field:${lens.fieldId.toUpperCase()}`, name: fieldName(lens.fieldId), says: "Posts that name this field" } : null;
  // Everything first, as X puts its own feed first; Trending only once something is drawing replies or likes
  // For you first for a member, as X's own feed is (client call 2026-11-26, 34:39); a stranger has no network to rank by
  const tabs = [
    ...(canFollow ? [{ href: "/wire?lens=foryou", on: lens.kind === "foryou", name: "For you", n: null as number | null }] : []),
    { href: "/wire", on: lens.kind === "all", name: "Everything", n: counts.everything },
    { href: "/wire?lens=following", on: lens.kind === "following", name: "Following", n: counts.following },
    ...(counts.trending > 0 ? [{ href: "/wire?lens=trending", on: lens.kind === "trending", name: "Trending", n: counts.trending }] : []),
  ];
  const n = (x: number | null) => (x ? `, ${x} post${x === 1 ? "" : "s"}` : "");
  return (
    <>
      <header className={`sticky ${stick} z-20 border-b border-line bg-paper/85 backdrop-blur-md`}>
        <h1 className="sr-only">The Wire</h1>
        <nav aria-label="Lens" className="flex">
          {tabs.map((t) => (
            <Link key={t.name} href={t.href} aria-current={t.on ? "page" : undefined} className="wire-tab">
              <span className="wire-tab-label"><span className="truncate">{t.name}</span><span className="sr-only">{n(t.n)}</span></span>
            </Link>
          ))}
          {/* the menu hangs off the bar, so it is not clipped by the row and lines up with its right edge */}
          <details className="group flex-1 min-w-0 max-sm:flex-auto [&>summary::-webkit-details-marker]:hidden">
            <summary className="wire-tab list-none" aria-current={lens.kind === "field" ? "page" : undefined}>
              <span className="wire-tab-label"><span className="truncate">{lens.kind === "field" ? fieldName(lens.fieldId) : "By field"}</span><svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 transition-transform group-open:rotate-180"><path d="m6 9 6 6 6-6" /></svg></span>
            </summary>
            <nav aria-label="Fields" className="absolute z-10 top-[calc(100%+4px)] inset-x-2 sm:left-auto sm:right-2 sm:w-[420px] flex gap-1.5 flex-wrap rounded-[16px] border border-line bg-surface p-3 shadow-[var(--lift-pop)]">
              {fields.map((f) => <Chip key={f.id} href={`/wire?field=${f.id}`} active={lens.kind === "field" && lens.fieldId === f.id} hue={{ solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep }} className="min-h-7 px-3 text-[12px]">{f.name}</Chip>)}
            </nav>
          </details>
        </nav>
      </header>
      {here && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-line">
          <div className="grid min-w-0">
            <h2 className="text-[20px] font-[800] leading-6 tracking-[-0.01em] truncate">{here.name}</h2>
            <p className="text-[13px] text-ink-2">{here.says}</p>
          </div>
          {canFollow && <FollowToggle on={follows.includes(here.topic)} topic={here.topic} name={here.name} gate={gate()} />}
        </div>
      )}
      {lens.kind === "following" && canFollow && follows.length > 0 && (
        <div className="flex gap-2 flex-wrap items-center px-4 py-3 border-b border-line text-[13px]">
          <span className="text-ink-2">You follow</span>
          {follows.map((t) => <ActForm gate={gate()} key={t} action={unfollowAction} submit={`${t.startsWith("tag:") ? `#${t.slice(4)}` : fieldName(t.slice(6))} ×`} tone="line" follow={false} className="[&>div]:mt-0 [&_button]:px-3 [&_button]:py-1 [&_button]:text-[12.5px]"><input type="hidden" name="topic" value={t} /></ActForm>)}
        </div>
      )}
    </>
  );
}
