"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { SURFACES } from "@/lib/surfaces";
import { SURFACE_HUE } from "@/lib/palette";
import { Icon, type IconName } from "./icons";
import { Switcher } from "./Switcher";

/* Five places you use every day, and one door to the other twelve. A stranger
   learns this in the time it takes to look at it — which was the complaint. */

const RAIL: { slug: string; name: string; icon: IconName }[] = [
  { slug: "", name: "Home", icon: "home" },
  { slug: "market", name: "Market", icon: "market" },
  { slug: "work", name: "My Work", icon: "work" },
  { slug: "inbox", name: "Inbox", icon: "inbox" },
  { slug: "wire", name: "Wire", icon: "wire" },
];

export function Nav({ counts }: { counts: Record<string, number> }) {
  const path = usePathname();
  const [open, setOpen] = React.useState(false);
  const reduced = useReducedMotion();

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
        {RAIL.map((r) => {
          const href = `/${r.slug}`;
          const active = r.slug === "" ? path === "/" : path === href || path.startsWith(`${href}/`);
          const hue = r.slug ? SURFACE_HUE[r.slug] : { solid: "var(--color-brand)", room: "var(--color-brand-soft)", deep: "var(--color-ink)" };
          const n = counts[r.slug];
          return (
            <Link key={r.slug} href={href} title={r.name}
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
          );
        })}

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
      <Switcher open={open} onClose={() => setOpen(false)} />
      <style>{`.rail-item:hover { background: var(--color-sunk); color: var(--color-ink); }`}</style>
    </>
  );
}
