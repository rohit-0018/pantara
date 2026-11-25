import Link from "next/link";
import { PairLink } from "@/modules/pairs/ui/PairLink";
import { Faced } from "@/ui/FaceName";
import { CompanyMark } from "@/ui/CompanyMark";

/** The head of a My Work card, as a Market post names who posted it (2026-11-25): the other side's mark and name, each opening its record,
 *  and the page the two companies share one press away as an icon (27 S-13; SPEC L272, L423). No code and no line under the name (user
 *  2026-11-25: "remove the code and the text below"). Without a handle there is no link to a page that cannot exist. `mark` stands in when
 *  there is no other side yet (the company's own post). */
export function WithWhom({ name, handle, face, logo, mark }: { name: string | null; handle: string | null; face?: string | null; logo?: string | null; mark: React.ReactNode }) {
  const who = <Faced face={face}>{name}</Faced>;
  return (
    <>
      {handle ? <Link href={`/record/${handle}`} className="shrink-0" aria-label={`${name}, their record`}><CompanyMark handle={handle} logo={logo} size={34} /></Link> : <span className="shrink-0">{mark}</span>}
      <span className="min-w-0 flex-1 text-[14.5px] font-semibold truncate">{handle ? <Link href={`/record/${handle}`} className="hover:underline">{who}</Link> : who}</span>
      {handle && (
        <PairLink handle={handle} label={`The page between you and ${name}`} title={`Between you and ${name}`}
          className="grid place-items-center size-8 shrink-0 rounded-full text-ink-3 hover:text-ink hover:bg-sunk transition-colors">
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.2" /><circle cx="16.5" cy="9.5" r="2.6" /><path d="M3.5 19c.6-3.2 2.9-5 5.5-5s4.9 1.8 5.5 5M14.5 14.4c.6-.3 1.3-.4 2-.4 2.2 0 4 1.5 4.5 4.2" /></svg>
        </PairLink>
      )}
    </>
  );
}
