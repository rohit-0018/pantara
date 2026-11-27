// Insights and Business Analytics, House's two pages, together in one premium box at the top of the Studio's column (client call 2026-11-26,
// 10:22 to 10:30: "There's two buttons, guys: Insights and Business Analytics. And both of them need to have a premium animation around it";
// 16:30: "put them in a box or something premium"). The box wears House's badge (globals .house-badge, .house-row), so its colours are
// House's whatever House's colour is; a light runs slowly round its edge and its ring breathes (sidebar.css .house-box), both still under
// reduced motion. SEO & GEO is reached from inside Business Analytics.
import Link from "next/link";
import { Icon } from "@/ui/icons";

/** Where House's pages open: on the project the Studio has open (its conversation, its home or its plan's), else on their picker (client
 *  call 2026-11-26, 11:48: "You select a project because you are already in that project. It should suggest you the one that you are in"). */
export const houseHref = (page: "insights" | "analytics", project: string | null | undefined) => `/studio/${page}${project ? `?project=${encodeURIComponent(project)}` : ""}`;

const PAGES = [
  { page: "insights", name: "Insights", icon: "eye", says: "What a project's figures tell you" },
  { page: "analytics", name: "Business Analytics", icon: "chart", says: "Each project read as figures, and SEO & GEO" },
] as const;
/** Its ground and words are sidebar.css .house-tile: by day a pale veil over the box with House's dark words, at night House's room with
 *  House's night ink (the surface is dark at night, so a veil of it under the dark words read dark on dark; controller check 2026-11-27). */
const TILE = "house-row house-tile group/page relative min-w-0 rounded-[12px] px-2.5 py-2 grid content-between gap-1.5 text-[12.5px] font-bold leading-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function HouseBox({ project, house, onGo }: { /** the project the Studio has open, if any */ project: string | null; /** the company has House */ house: boolean; onGo?: () => void }) {
  return (
    <nav aria-label="House" className="house-box house-badge relative rounded-[16px] p-1.5 grid gap-1">
      <svg aria-hidden className="house-box-edge"><rect x="0" y="0" width="100%" height="100%" rx="16" pathLength={1} /></svg>
      <span aria-hidden className="house-box-ring" />
      <span className="relative flex items-center gap-1.5 px-1.5 pt-0.5 text-[11px] font-semibold"><Icon name="crown" size={11} />House{!house && <span className="sr-only">, not on your plan</span>}</span>
      {/* side by side in a column 16rem wide or more (the Studio's column is the container); one above the other when it is dragged narrower */}
      <div className="relative grid grid-cols-1 @3xs:grid-cols-2 gap-1">
        {PAGES.map((x) => (
          <Link key={x.page} href={houseHref(x.page, project)} onClick={onGo} title={house ? x.says : `${x.says}. Part of House.`} className={TILE}>
            {/* its icon and the arrow on top, its whole name under them across the tile */}
            <span className="flex items-center justify-between gap-2"><Icon name={x.icon} size={14} /><Icon name="arrow" size={12} className="shrink-0 transition-transform duration-200 group-hover/page:translate-x-0.5 motion-reduce:transition-none" /></span>
            <span className="min-w-0">{x.name}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
