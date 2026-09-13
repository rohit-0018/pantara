"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SURFACES, JOBS } from "@/lib/surfaces";
import { SURFACE_HUE } from "@/lib/palette";
import { Icon, type IconName } from "./icons";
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
        style={{ width: 38, height: 38, borderRadius: 99, background: "var(--color-surface)", display: "none", alignItems: "center", justifyContent: "center" }}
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
              style={{ position: "fixed", inset: 0, background: "rgba(22,12,39,.42)", zIndex: 60 }}
            />
            <motion.div
              initial={{ x: reduced ? 0 : -260, opacity: reduced ? 0 : 1 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: reduced ? 0 : -260, opacity: reduced ? 0 : 1 }}
              transition={{ duration: reduced ? 0 : 0.32, ease: [0, 0, 0.2, 1] }}
              style={{
                position: "fixed", left: 0, top: 0, bottom: 0, width: 282, zIndex: 61,
                background: "var(--color-paper)",
                overflowY: "auto", padding: "12px 0",
              }}
            >
              {JOBS.map((g) => (
                <div key={g} style={{ display: "grid", gap: 6, marginBottom: 18 }}>
                  <Micro style={{ padding: "0 16px" }}>{g}</Micro>
                  {SURFACES.filter((s) => s.job === g).map((s) => {
                    const h = SURFACE_HUE[s.slug];
                    const on = path === `/${s.slug}`;
                    return (
                      <Link key={s.slug} href={`/${s.slug}`}
                        style={{
                          minHeight: 44, display: "flex", alignItems: "center", gap: 11, margin: "0 10px",
                          padding: "8px 12px", borderRadius: 14, fontSize: 14, fontWeight: 600,
                          background: on ? h.room : undefined, color: on ? h.deep : "var(--color-ink)",
                        }}>
                        <span style={{ width: 28, height: 28, borderRadius: 9, background: h.room, color: h.solid, display: "grid", placeItems: "center" }}>
                          <Icon name={s.icon as IconName} size={16} />
                        </span>
                        {s.name}
                      </Link>
                    );
                  })}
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
