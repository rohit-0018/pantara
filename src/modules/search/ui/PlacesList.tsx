// The places, grouped by what you came to do: a tag in the group's deep hue, one line on what the group is for, and a tile per
// place in the group's room. Drawn on /search and inside the quick-find panel; a click on a tile may close the panel.
import Link from "next/link";
import type { PlaceGroup } from "./places";
import "./search.css";

export function Places({ groups, onOpen }: { groups: PlaceGroup[]; onOpen?: () => void }) {
  return (
    <div className="grid gap-7">
      {groups.map((g) => (
        <section key={g.id} aria-label={g.name} className="grid gap-3">
          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-bold uppercase tracking-[0.1em] text-white" style={{ background: g.hue.deep, color: "light-dark(#fff,#0a060f)" }}>{g.name}</span>
            <span className="text-[13px] text-ink-2">{g.how}</span>
          </div>
          <div className="grid gap-2.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {g.places.map((p) => (
              <Link key={p.path} href={p.path} onClick={onOpen} className="place-tile grid gap-1.5 content-start rounded-[20px] p-4 min-h-[84px] hover:brightness-[0.98]" style={{ background: g.hue.room, color: g.hue.deep }}>
                <span className="flex items-center gap-2"><span aria-hidden className="w-[3px] h-[13px] rounded-[2px]" style={{ background: g.hue.solid }} /><span className="text-[14px] font-bold tracking-[-0.01em]">{p.name}</span><span aria-hidden className="ml-auto text-[13px]">→</span></span>
                <span className="text-[12.5px] leading-[1.4]">{p.what}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
