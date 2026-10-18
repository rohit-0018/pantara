import Link from "next/link";
import { PairLink } from "@/modules/pairs/ui/PairLink";

/** The other side, named with its record and, in one press, the page the two companies share (27 S-13; SPEC L272, L423). */
export function Counterparty({ label, name, handle }: { label: string; name: string | null; handle: string | null }) {
  return (
    <span className="text-[12px] text-ink-2 truncate">{label} {handle ? <Link href={`/record/${handle}`} className="hover:underline font-semibold text-ink">{name}</Link> : <b className="font-semibold text-ink">{name}</b>}
      {handle && <> · <PairLink handle={handle} label="between you" className="hover:underline" /></>}</span>
  );
}
