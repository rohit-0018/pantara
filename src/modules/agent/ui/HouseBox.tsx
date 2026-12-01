// Insights and Business Analytics, House's two pages, as two premium buttons at the top of the Studio's column (client call 2026-11-26,
// 10:22 to 10:30: "There's two buttons, guys: Insights and Business Analytics. And both of them need to have a premium animation around it";
// 16:30: "put them in a box or something premium"; user 2026-11-27: "it should look properly like a premium button"). Taken from Raycast
// Pro's glossy pill, Magic UI's Border Beam and React Bits' Star Border: a button in House's own violet, the badge's (client 2026-11-30;
// it was a deep violet), its icon in a dark chip, a beam of light
// running round its border and a shine sweeping across it once on a hover or a focus (sidebar.css .house-btn); the beams replace the pale
// badge panel, its edge dash and its breathing ring. SEO & GEO is reached from inside Business Analytics.
import Link from "next/link";
import { Icon } from "@/ui/icons";

/** Where House's pages open: on the project the Studio has open (its conversation, its home or its plan's), else on their picker (client
 *  call 2026-11-26, 11:48: "You select a project because you are already in that project. It should suggest you the one that you are in"). */
export const houseHref = (page: "insights" | "analytics", project: string | null | undefined) => `/studio/${page}${project ? `?project=${encodeURIComponent(project)}` : ""}`;

const PAGES = [
  { page: "insights", name: "Insights", icon: "eye", says: "What a project's figures tell you" },
  { page: "analytics", name: "Business Analytics", icon: "chart", says: "Each project read as figures, and SEO & GEO" },
] as const;
/** Its ground, ring, beam and shine are sidebar.css .house-btn, House's violet with its dark words, the same by day and at night as the
 *  badge is (the old tiles went dark on dark at night; controller check 2026-11-27). No lift on a hover: the button under the cursor never moves
 *  (house rule 2026-10-29), only its shine and its arrow. */
const BTN = "house-btn group/page min-w-0 rounded-[12px] p-2.5 grid content-between gap-2 text-[13.5px] font-bold leading-tight tracking-[-0.01em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function HouseBox({ project, house, onGo }: { /** the project the Studio has open, if any */ project: string | null; /** the company has House */ house: boolean; onGo?: () => void }) {
  return (
    <nav aria-label="House" className="grid gap-1.5">
      {/* the word over the buttons as gradient text in House's violet, its crown in House's ink, both lined up with the chips below */}
      <span className="house-ink flex items-center gap-1.5 px-2.5 text-[11px] font-semibold"><Icon name="crown" size={11} /><span className="house-word">House</span>{!house && <span className="sr-only">, not on your plan</span>}</span>
      {/* side by side in a column 16rem wide or more (the Studio's column is the container); one above the other when it is dragged narrower */}
      <div className="grid grid-cols-1 @3xs:grid-cols-2 gap-2">
        {PAGES.map((x) => (
          <Link key={x.page} href={houseHref(x.page, project)} onClick={onGo} title={house ? x.says : `${x.says}. Part of House.`} className={BTN}>
            {/* its icon in its chip and the arrow on top, its whole name under them across the button; the arrow nudges on a focus too */}
            <span className="flex items-center justify-between gap-2">
              <span aria-hidden className="house-chip"><Icon name={x.icon} size={14} /></span>
              <Icon name="arrow" size={12} className="shrink-0 opacity-70 transition-[translate,opacity] duration-200 group-hover/page:translate-x-0.5 group-hover/page:opacity-100 group-focus-visible/page:translate-x-0.5 group-focus-visible/page:opacity-100 motion-reduce:transition-none" />
            </span>
            <span className="min-w-0">{x.name}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
