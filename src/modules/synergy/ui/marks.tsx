// A link's small drawings: the icon of its kind, the two sides joined by a line that runs the way the help does, and its strength as a ring.
import Link from "next/link";
import { IdentitySquare } from "@/ui/IdentitySquare";
import type { IconName } from "@/ui/icons";
import type { LinkKind } from "../factors";
import type { LinkView } from "../queries";
import "./links.css";

export const KIND_ICON: Record<LinkKind, IconName> = { supply: "market", skills: "bolt", complement: "split", money: "chart", people: "people", intro: "contacts", shared: "building" };
export const WAY: Record<LinkView["way"], string> = { you_help: "You help them", they_help: "They help you", both: "Both ways", intro: "You introduce them", via: "Someone introduces you" };
export const CHIP = "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap";
export const strengthWord = (n: number) => (n >= 70 ? "Strong" : n >= 40 ? "Good" : "Worth a look");

const R = 19, LEN = 2 * Math.PI * R;

/** The strength out of 100: the number inside a ring drawn as far round. */
export function Strength({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <span role="img" aria-label={`${strengthWord(v)}, ${v} out of 100`} title={`${strengthWord(v)} · ${v} out of 100`} className="relative grid place-items-center size-11 shrink-0">
      <svg aria-hidden width="44" height="44" viewBox="0 0 44 44" className="syn-ring absolute inset-0">
        <circle cx="22" cy="22" r={R} stroke="var(--color-sunk)" />
        <circle className="syn-ring-on" cx="22" cy="22" r={R} stroke="var(--color-brand)" strokeLinecap="round" strokeDasharray={LEN} strokeDashoffset={LEN * (1 - Math.max(4, v) / 100)} style={{ "--len": LEN } as React.CSSProperties} />
      </svg>
      <span aria-hidden className="relative font-display font-[800] text-[14px] tracking-[-0.03em] tabular-nums text-ink">{v}</span>
    </span>
  );
}

const Beam = ({ dir }: { dir: "in" | "out" | "both" }) => <span aria-hidden className="syn-beam" data-dir={dir}><i /><i /></span>;

/** The companies in a link, left to right: the reader first, except where it introduces two others. Each mark opens that record. */
export function Sides({ link: l, me }: { link: Pick<LinkView, "way" | "other" | "third">; /** the reader's own handle, when the page knows it */ me?: string | null }) {
  const face = (handle: string, name?: string) => name
    ? <Link href={`/record/${handle}`} aria-label={`${name}, their record`} title={name} className="block rounded-[12px] overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"><IdentitySquare handle={handle} size={44} /></Link>
    : <span title="You" className="block rounded-[12px] overflow-hidden"><IdentitySquare handle={handle} size={44} /></span>;
  if (l.way === "intro" && l.third) return <span className="flex items-center gap-1.5">{face(l.other.handle, l.other.name)}<Beam dir="both" />{face(l.third.handle, l.third.name)}</span>;
  return (
    <span className="flex items-center gap-1.5">
      {me && <>{face(me)}<Beam dir={l.way === "they_help" ? "in" : l.way === "both" ? "both" : "out"} /></>}
      {me && l.way === "via" && l.third?.handle && <>{face(l.third.handle, l.third.name)}<Beam dir="out" /></>}
      {face(l.other.handle, l.other.name)}
    </span>
  );
}
