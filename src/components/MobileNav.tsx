"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SURFACES, GROUPS } from "@/lib/surfaces";
import { Micro } from "./prim";

export function MobileNav() {
  const [open, setOpen] = React.useState(false);
  const path = usePathname();
  const reduced = useReducedMotion();
  React.useEffect(() => { setOpen(false); }, [path]);
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  return (
    <>
      <button
        className="mobile-only" onClick={() => setOpen(true)} aria-label="Open navigation"
        style={{ width: 26, height: 26, border: "1px solid var(--color-rule)", display: "none", alignItems: "center", justifyContent: "center" }}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
          <rect y="1.5" width="12" height="1.2" fill="currentColor" />
          <rect y="5.4" width="12" height="1.2" fill="currentColor" />
          <rect y="9.3" width="12" height="1.2" fill="currentColor" />
        </svg>
      </button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.2 }}
              onClick={() => setOpen(false)}
              style={{ position: "fixed", inset: 0, background: "rgba(10,10,10,.32)", zIndex: 60 }}
            />
            <motion.div
              initial={{ x: reduced ? 0 : -260, opacity: reduced ? 0 : 1 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: reduced ? 0 : -260, opacity: reduced ? 0 : 1 }}
              transition={{ duration: reduced ? 0 : 0.32, ease: [0, 0, 0.2, 1] }}
              style={{
                position: "fixed", left: 0, top: 0, bottom: 0, width: 250, zIndex: 61,
                background: "var(--color-panel)", borderRight: "1px solid var(--color-rule)",
                overflowY: "auto", padding: "12px 0",
              }}
            >
              {GROUPS.map((g) => (
                <div key={g} style={{ display: "grid", gap: 1, marginBottom: 12 }}>
                  <Micro style={{ padding: "0 14px 5px", color: "var(--color-ink-4)" }}>{g}</Micro>
                  {SURFACES.filter((s) => s.group === g).map((s) => (
                    <Link key={s.slug} href={`/${s.slug}`}
                      style={{
                        height: 30, display: "flex", alignItems: "center", padding: "0 14px", fontSize: 13,
                        background: path === `/${s.slug}` ? "var(--color-recess)" : undefined,
                        fontWeight: path === `/${s.slug}` ? 560 : 450,
                      }}>{s.name}</Link>
                  ))}
                </div>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <style>{`@media (max-width: 900px) { .mobile-only { display: inline-flex !important; } }`}</style>
    </>
  );
}
