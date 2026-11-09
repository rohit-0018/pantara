"use client";
// The rail's places as the prototype draws them (legacy/src/components/Nav.tsx): numbered tiles, the active one filled in the
// place's own hue, a count badge where something waits. ⌘0 goes Home, ⌘1–⌘6 jump to the numbered places.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Icon, type IconName } from "./icons";
import { OPEN_ASSISTANT } from "./assistant-event";
import { guideFor } from "@/modules/assistant/guide";

export type RailPlace = { n: string; label: string; href: string; icon: IconName };

// one hue for the rail (2026-10-28): the active place is persimmon with ink on it (design/11: white on persimmon fails AA),
// and no place wears its own colour any more — colour on the rail meant nothing a member could use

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
        const badge = badges[p.href] ?? 0;
        return (
          <Link key={p.href} href={p.href} title={`${p.label}  ⌘${i + 1}`} aria-current={active ? "page" : undefined}
            className="relative grid justify-items-center gap-0.5 py-2 rounded-[14px] transition-colors hover:bg-[color-mix(in_srgb,var(--color-brand)_18%,transparent)]"
            style={active ? { background: "var(--color-brand)", color: "#1b1420" } : { color: "var(--color-ink-2)" }}>
            <span aria-hidden className="text-[9.5px] font-mono">{p.n}</span>{/* the name reads "My Work, 4 waiting", not "03 My Work 4" (25 X-12) */}
            {/* the badge on the icon, inverted on an active tile (Differences 11) */}
            <span className="relative grid"><Icon name={p.icon} />
              {badge > 0 && <span className="absolute -top-1.5 left-[calc(100%-5px)] min-w-4 h-4 px-1 rounded-full text-[10px] font-bold grid place-items-center" style={active ? { background: "#1b1420", color: "var(--color-brand)" } : { background: "var(--color-brand)", color: "var(--color-ink)" }} aria-hidden>{badge > 99 ? "99+" : badge}</span>}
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
  if (!operator && (path === "/ops" || path.startsWith("/ops/"))) return null;
  // the guide's own matcher first: "/jobs/:code" and "/jobs/:code/edit" both shorten to "/jobs", so a prefix map alone names a job page "Edit a job"
  const key = Object.keys(names).filter((k) => (k === "/" ? path === "/" : path === k || path.startsWith(`${k}/`))).sort((a, b) => b.length - a.length)[0];
  const name = guideFor(path)?.name ?? (key ? names[key] : null);
  if (!name) return null;
  return <span className="font-display font-[800] text-ink text-[19px] leading-none tracking-[-0.03em] whitespace-nowrap">{name}</span>; // the page you are on, said plainly at the head of every page
}

/** The prompt pill at the top right: asks the assistant about the page you are on, free. */
export function AskPill() {
  const path = usePathname() ?? "/";
  if (path.startsWith("/assistant")) return null;
  return (
    <Link href={`/assistant?about=${encodeURIComponent(path)}`} onClick={(e) => { e.preventDefault(); window.dispatchEvent(new Event(OPEN_ASSISTANT)); }} aria-label="Ask about this page" className="inline-flex items-center gap-2 h-8 pl-3 pr-3 rounded-full border border-line bg-surface text-[12.5px] text-ink-2 hover:text-ink hover:bg-sunk whitespace-nowrap">
      <span aria-hidden className="w-2 h-2 rounded-full bg-[#6d4bff]" /><span className="sm:hidden">Ask</span><span className="hidden sm:inline">Ask about this page</span>
    </Link>
  );
}
