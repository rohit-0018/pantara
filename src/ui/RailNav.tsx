"use client";
// The rail's places as the prototype draws them (legacy/src/components/Nav.tsx): numbered tiles, the active one filled in the
// place's own hue, a count badge where something waits. ⌘0 goes Home, ⌘1–⌘6 jump to the numbered places.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Icon, type IconName } from "./icons";
import { guideFor } from "@/modules/assistant/guide";
import { parentRoute } from "./parent-route";
import { useUp } from "./UpLink";
import { ActiveSlide } from "./fx/ActiveSlide";

export type RailPlace = { n: string; label: string; href: string; icon: IconName };

// each place wears a hue from the field palette, as the prototype's SURFACE_HUE does; ink is dark on the light ones
const HUE: Record<string, { solid: string; ink: string }> = {
  "/": { solid: "#ff4d2e", ink: "#1b1420" },
  "/market": { solid: "#2f6fed", ink: "#ffffff" },
  "/work": { solid: "#ff4d2e", ink: "#1b1420" },
  "/inbox": { solid: "#8b47e0", ink: "#ffffff" },
  "/wire": { solid: "#e02b54", ink: "#ffffff" },
  "/money": { solid: "#0a6e40", ink: "#ffffff" },
  "/directory": { solid: "#0fa8a0", ink: "#ffffff" },
  "/ops": { solid: "#160c27", ink: "#ffffff" },
  "/settings": { solid: "#5f7392", ink: "#ffffff" },
};

export function RailNav({ places, badges = {} }: { places: readonly RailPlace[]; badges?: Record<string, number> }) {
  const path = usePathname() ?? "/";
  const router = useRouter();
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "0") { e.preventDefault(); router.push("/"); return; }
      const n = Number(e.key);
      if (n >= 1 && n <= places.length) { e.preventDefault(); router.push(places[n - 1]!.href); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [places, router]);
  return (
    <nav aria-label="Places" className="grid gap-1 w-full px-2">
      {places.map((p, i) => {
        const active = p.href === "/" ? path === "/" : path === p.href || path.startsWith(`${p.href}/`);
        const hue = HUE[p.href] ?? { solid: "#1b1420", ink: "#ffffff" };
        const badge = badges[p.href] ?? 0;
        return (
          <Link key={p.href} href={p.href} title={`${p.label}  ⌘${i + 1}`} aria-current={active ? "page" : undefined}
            className="relative isolate grid justify-items-center gap-0.5 py-2 rounded-[14px] transition-colors hover:bg-sunk"
            style={{ color: active ? hue.ink : "var(--color-ink-2)", background: active ? hue.solid : undefined }}>
            {active && <ActiveSlide id="rail-active" color={hue.solid} radius={14} />}
            {!active && <span aria-hidden className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full" style={{ background: hue.solid, opacity: 0.55 }} />}
            <span aria-hidden className="text-[9.5px] font-mono">{p.n}</span>{/* the name reads "My Work, 4 waiting", not "03 My Work 4" (25 X-12) */}
            {/* the badge on the icon, inverted on an active tile (Differences 11) */}
            <span className="relative grid"><Icon name={p.icon} />
              {badge > 0 && <span className="absolute -top-1.5 left-[calc(100%-5px)] min-w-4 h-4 px-1 rounded-full text-[10px] font-bold grid place-items-center" style={active ? { background: hue.ink, color: hue.solid } : { background: "var(--color-brand)", color: "var(--color-ink)" }} aria-hidden>{badge > 99 ? "99+" : badge}</span>}
            </span>
            <span className="text-[10px] font-semibold">{p.label}</span>
            {badge > 0 && <span className="sr-only">, {badge} waiting</span>}
          </Link>
        );
      })}
    </nav>
  );
}

/** "You are in <place>" in the top bar, read from the same guide the notes and the assistant use. */
export function PlaceCrumb({ names, operator = false }: { names: Record<string, string>; /** the operator's pages are named to operators only: a member's 404 read "Operator overview" above it (26 C-29) */ operator?: boolean }) {
  const path = usePathname() ?? "/";
  const set = useUp();
  if (!operator && (path === "/ops" || path.startsWith("/ops/"))) return null;
  // the guide's own matcher first: "/jobs/:code" and "/jobs/:code/edit" both shorten to "/jobs", so a prefix map alone names a job page "Edit a job"
  const key = Object.keys(names).filter((k) => (k === "/" ? path === "/" : path === k || path.startsWith(`${k}/`))).sort((a, b) => b.length - a.length)[0];
  const name = guideFor(path)?.name ?? (key ? names[key] : null);
  const from = parentRoute(path), fromPath = from?.split("?")[0] ?? "";
  const parent = set?.path === path ? set : from && fromPath !== "/" && names[fromPath] ? { href: from, label: names[fromPath]! } : null; // a path with a page of its own, never a guessed one
  if (!name) return null;
  const own = <span className="font-display font-[800] text-ink text-[19px] md:text-[24px] leading-none tracking-[-0.03em] whitespace-nowrap">{name}</span>;
  if (!parent || parent.label === name) return own;
  return (
    <nav aria-label="Breadcrumb" className="inline-flex items-baseline gap-1.5 min-w-0">
      <Link href={parent.href} aria-label={`Up to ${parent.label}`} className="max-w-[9rem] sm:max-w-[16rem] truncate font-display font-[700] text-ink-3 text-[15px] md:text-[18px] leading-none tracking-[-0.02em] hover:text-ink motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink rounded-[4px]">{parent.label}</Link>
      <span aria-hidden className="text-ink-3 text-[15px] md:text-[18px] leading-none">/</span>
      {own}
    </nav>
  );
}

