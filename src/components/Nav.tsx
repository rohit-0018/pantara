"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SURFACES } from "@/lib/surfaces";
import { SURFACE_HUE } from "@/lib/palette";
import { Icon, type IconName } from "./icons";
import { Switcher } from "./Switcher";
import { DEFAULT_RAIL, readRail, writeRail } from "@/lib/rail";
import type { Hit } from "@/lib/find";

/* Five places you use every day, and one door to the other twelve. A stranger
   learns this in the time it takes to look at it — which was the complaint. */

const HOME = { slug: "", name: "Home", icon: "home" as IconName };

function entry(slug: string): { slug: string; name: string; icon: IconName } {
  if (slug === "") return HOME;
  const s = SURFACES.find((x) => x.slug === slug);
  return { slug, name: s?.name.replace(/^The /, "") ?? slug, icon: (s?.icon ?? "grid") as IconName };
}

export function Nav({ counts, index }: { counts: Record<string, number>; index?: Hit[] }) {
  const path = usePathname();
  const [open, setOpen] = React.useState(false);
  const reduced = useReducedMotion();
  /* Server and first paint render the default rail, so the rail is never blank
     and never jumps for somebody who has not changed it. */
  const [rail, setRail] = React.useState<string[]>(DEFAULT_RAIL);
  React.useEffect(() => {
    setRail(readRail());
    const on = (e: Event) => setRail((e as CustomEvent<string[]>).detail);
    window.addEventListener("pantara:rail", on as EventListener);
    return () => window.removeEventListener("pantara:rail", on as EventListener);
  }, []);

  React.useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); setOpen((o) => !o); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  return (
    <>
      <nav style={{ display: "grid", gap: 4, padding: "10px 8px" }}>
        <AnimatePresence initial={false} mode="popLayout">
        {rail.map(entry).map((r) => {
          const href = `/${r.slug}`;
          const active = r.slug === "" ? path === "/" : path === href || path.startsWith(`${href}/`);
          const hue = r.slug ? SURFACE_HUE[r.slug] : { solid: "var(--color-brand)", room: "var(--color-brand-soft)", deep: "var(--color-ink)" };
          const n = counts[r.slug];
          return (
            <motion.div key={r.slug} layout
              initial={reduced ? false : { opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
            >
            <Link href={href} title={r.name}
              style={{
                position: "relative", display: "grid", justifyItems: "center", gap: 5,
                padding: "10px 4px 8px", borderRadius: 16,
                color: active ? hue.deep : "var(--color-ink-3)",
                background: active ? hue.room : "transparent",
                transition: "background-color var(--d-fast) var(--ease-out), color var(--d-fast) var(--ease-out)",
              }}
              className="rail-item"
            >
              <span style={{ position: "relative" }}>
                <Icon name={r.icon} size={21} />
                {n !== undefined && n > 0 && (
                  <span className="fig" style={{
                    position: "absolute", top: -6, right: -11, minWidth: 17, height: 17, padding: "0 4px",
                    borderRadius: 99, background: active ? hue.solid : "var(--color-brand)", color: "#fff",
                    fontSize: 10, fontWeight: 700, display: "grid", placeItems: "center", lineHeight: 1,
                  }}>{n > 99 ? "99+" : n}</span>
                )}
              </span>
              <span style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: "-0.01em" }}>{r.name}</span>
            </Link>
            </motion.div>
          );
        })}
        </AnimatePresence>

        <button type="button" onClick={() => setOpen(true)} title="All places  ⌘K"
          style={{
            display: "grid", justifyItems: "center", gap: 5, padding: "10px 4px 8px",
            borderRadius: 16, color: "var(--color-ink-3)", marginTop: 6,
          }}
          className="rail-item">
          <Icon name="grid" size={21} />
          <span style={{ fontSize: 10.5, fontWeight: 600 }}>All 17</span>
        </button>
      </nav>
      <Switcher open={open} onClose={() => setOpen(false)} rail={rail} onRail={(v) => { setRail(v); writeRail(v); }} index={index} />
      <style>{`.rail-item:hover { background: var(--color-sunk); color: var(--color-ink); }`}</style>
    </>
  );
}
