"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { SURFACES, GROUPS } from "@/lib/surfaces";
import { Micro } from "./prim";

export function Nav({ counts }: { counts: Record<string, number> }) {
  const path = usePathname();
  const reduced = useReducedMotion();
  return (
    <nav style={{ display: "grid", gap: 14, padding: "10px 0 24px" }}>
      {GROUPS.map((g) => {
        const items = SURFACES.filter((s) => s.group === g);
        return (
          <div key={g} style={{ display: "grid", gap: 1 }}>
            <Micro style={{ padding: "0 12px 5px", color: "var(--color-ink-4)" }}>{g}</Micro>
            {items.map((s) => {
              const href = `/${s.slug}`;
              const active = path === href || path.startsWith(`${href}/`);
              const n = counts[s.slug];
              return (
                <Link
                  key={s.slug} href={href}
                  style={{
                    position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between",
                    gap: 8, height: 26, padding: "0 12px", fontSize: 12.5,
                    fontWeight: active ? 560 : 450,
                    color: active ? "var(--color-ink)" : "var(--color-ink-2)",
                    transition: "color var(--d-fast) var(--ease-out), background-color var(--d-fast) var(--ease-out)",
                    background: active ? "var(--color-recess)" : "transparent",
                  }}
                  className="nav-item"
                >
                  {active && (
                    <motion.span
                      layoutId="nav-rule"
                      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 42 }}
                      style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 2, background: "var(--color-ink)" }}
                    />
                  )}
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</span>
                  {n !== undefined && n > 0 && (
                    <span className="fig" style={{ fontSize: 10.5, color: active ? "var(--color-ink-2)" : "var(--color-ink-4)" }}>{n}</span>
                  )}
                </Link>
              );
            })}
          </div>
        );
      })}
      <style>{`.nav-item:hover { background: var(--color-recess); color: var(--color-ink); }`}</style>
    </nav>
  );
}
