// The Societies head (the owner 2026-12-07: "should be very easy to understand"): the name and New society, nothing else; the figure
// strips went, the sections under it say how many there are.
import { ButtonLink } from "@/ui/prim";
import type { societyDirectory } from "../society-queries";
import "./societies.css";

type Dir = Awaited<ReturnType<typeof societyDirectory>>;

export function Doors({ canStart }: { d?: Dir; canStart: boolean; member?: boolean }) {
  return (
    <header className="flex items-end justify-between gap-x-6 gap-y-3 flex-wrap">
      <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Societies</h1>
      {canStart && <ButtonLink href="/societies/new"><span aria-hidden className="text-[17px] leading-none">+</span>New society</ButtonLink>}
    </header>
  );
}
