import Link from "next/link";
import { PairLink } from "@/modules/pairs/ui/PairLink";
import { Faced } from "@/ui/FaceName";

/** The other side, named with its record and, in one press, the page the two companies share (27 S-13; SPEC L272, L423). */
export function Counterparty({ label, name, handle, face }: { label: string; name: string | null; handle: string | null; face?: string | null }) {
  return (
    <span className="text-[12px] text-ink-2 truncate">{label} {handle ? <Link href={`/record/${handle}`} className="hover:underline font-semibold text-ink"><Faced face={face}>{name}</Faced></Link> : <b className="font-semibold text-ink"><Faced face={face}>{name}</Faced></b>}
      {handle && <> · <PairLink handle={handle} label="between you" className="hover:underline" /></>}</span>
  );
}
