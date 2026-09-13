"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SURFACES, JOBS } from "@/lib/surfaces";
import { CODE, codeHref, type Hit } from "@/lib/find";
import { SURFACE_HUE } from "@/lib/palette";
import { Icon, type IconName } from "./icons";

/* One door to everywhere. A stranger does not have to read a seventeen-item
   rail: they open this, see seventeen coloured tiles grouped by the job they
   came to do, and pick a picture. */

export function Switcher({
  open, onClose, rail = [], onRail, index = [],
}: { open: boolean; onClose: () => void; rail?: string[]; onRail?: (v: string[]) => void; index?: Hit[] }) {
  const reduced = useReducedMotion();
  const [q, setQ] = React.useState("");
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  React.useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  React.useEffect(() => { if (!open) setQ(""); }, [open]);

  const term = q.trim().toLowerCase();
  const hits = term
    ? SURFACES.filter((s) => (s.name + s.plain + s.job).toLowerCase().includes(term))
    : SURFACES;

  /* §INVENTED · one search for the whole product. A place, a person, a room, a
     venture — and a job code typed straight in resolves to that job, because a
     code IS the address and needs no index. */
  const isCode = CODE.test(q.trim());
  const found = term && !isCode
    ? index.filter((h) => h.kind !== "place" && (h.name + h.sub).toLowerCase().includes(term)).slice(0, 12)
    : [];

  /* Portalled to the body: the nav rail is sticky, which creates a stacking
     context, and an overlay inside it can never rise above the page content. */
  const tree = (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.22 }}
            onClick={onClose}
            style={{ position: "fixed", inset: 0, background: "rgba(22,12,39,.5)", backdropFilter: "blur(6px)", zIndex: 90 }}
          />
          <div style={{
            position: "fixed", inset: 0, zIndex: 91, display: "grid", placeItems: "center",
            padding: 16, pointerEvents: "none",
          }}>
          <motion.div
            role="dialog" aria-label="All places"
            initial={{ opacity: 0, y: reduced ? 0 : 26, scale: reduced ? 1 : 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduced ? 0 : 16, scale: reduced ? 1 : 0.99 }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            style={{
              width: "min(1080px, 100%)", maxHeight: "88dvh", overflowY: "auto", overscrollBehavior: "contain", pointerEvents: "auto",
              background: "var(--color-paper)", borderRadius: "var(--r-room)", padding: "clamp(20px,3vw,34px)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 20, flexWrap: "wrap", marginBottom: 22 }}>
              <div style={{ display: "grid", gap: 6 }}>
                <h2 className="display" style={{ fontSize: "clamp(28px,4vw,44px)" }}>Every place in Pantara</h2>
                <span style={{ fontSize: 14, color: "var(--color-ink-2)" }}>
                  Grouped by what you came to do. Pin any of them to the rail.
                </span>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, height: 40, padding: "0 16px", borderRadius: 99, background: "var(--color-surface)" }}>
                  <span style={{ color: "var(--color-ink-3)" }}><Icon name="search" size={16} /></span>
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="A place, a person, a room, a code" autoFocus
                    onKeyDown={(e) => { if (e.key === "Enter" && CODE.test(q.trim())) { e.preventDefault(); window.location.href = codeHref(q); } }}
                    style={{ width: 210, fontSize: 14 }} />
                </label>
                <button type="button" onClick={onClose} aria-label="Close"
                  style={{ width: 40, height: 40, borderRadius: 12, background: "var(--color-surface)", display: "grid", placeItems: "center" }}>
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
                </button>
              </div>
            </div>

            {isCode && (
              <Link href={codeHref(q)} onClick={onClose} style={{ display: "block", marginBottom: 18 }}>
                <div className="hoverable" style={{
                  padding: 18, borderRadius: "var(--r-card)", background: "var(--color-brand)", color: "#fff",
                  display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap",
                }}>
                  <span style={{ display: "grid", gap: 3 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", opacity: 0.82 }}>Open the job</span>
                    <span className="fig" style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.03em" }}>{codeHref(q).replace("/brick/", "")}</span>
                  </span>
                  <span style={{ fontSize: 13 }}>A code is the address. Press return.</span>
                </div>
              </Link>
            )}

            {found.length > 0 && (
              <div style={{ display: "grid", gap: 12, marginBottom: 26 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-ink-3)" }}>People, rooms and ventures</span>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 10 }}>
                  {found.map((h, i) => (
                    <motion.div key={h.href}
                      initial={{ opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: reduced ? 0 : 0.28, delay: reduced ? 0 : i * 0.02 }}>
                      <Link href={h.href} onClick={onClose}>
                        <div className="hoverable" style={{ padding: 13, borderRadius: "var(--r-sm)", background: "var(--color-surface)", display: "flex", gap: 11, alignItems: "center", minWidth: 0 }}>
                          <span style={{ width: 30, height: 30, borderRadius: 9, background: "var(--color-sunk)", display: "grid", placeItems: "center", color: "var(--color-ink-2)", flex: "0 0 auto" }}>
                            <Icon name={h.icon as IconName} size={16} />
                          </span>
                          <span style={{ display: "grid", gap: 1, minWidth: 0 }}>
                            <span style={{ fontSize: 13.5, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.name}</span>
                            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.sub}</span>
                          </span>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: "grid", gap: 26 }}>
              {JOBS.map((job) => {
                const items = hits.filter((s) => s.job === job);
                if (!items.length) return null;
                return (
                  <div key={job} style={{ display: "grid", gap: 12 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-ink-3)" }}>{job}</span>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(228px, 1fr))", gap: 12 }}>
                      {items.map((s, i) => {
                        const h = SURFACE_HUE[s.slug];
                        return (
                          <motion.div key={s.slug}
                            initial={{ opacity: 0, y: reduced ? 0 : 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: reduced ? 0 : 0.34, delay: reduced ? 0 : i * 0.025, ease: [0.16, 1, 0.3, 1] }}
                            whileHover={reduced ? undefined : { y: -3 }}
                          >
                            <div style={{ position: "relative" }}>
                            <Link href={`/${s.slug}`} onClick={onClose}
                              style={{
                                display: "grid", gap: 8, padding: 16, borderRadius: "var(--r-card)",
                                background: h.room, color: h.deep, minHeight: 124, alignContent: "start",
                                position: "relative", overflow: "hidden",
                              }}>
                              <span style={{
                                width: 34, height: 34, borderRadius: 11, background: h.solid, color: "#fff",
                                display: "grid", placeItems: "center",
                              }}><Icon name={s.icon as IconName} size={18} /></span>
                              <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.02em" }}>{s.name}</span>
                              <span style={{ fontSize: 12.5, lineHeight: 1.4, color: "var(--room-ink-2)", paddingRight: 34 }}>{s.plain}</span>
                            </Link>
                            {onRail && <PinButton slug={s.slug} pinned={rail.includes(s.slug)} hue={h}
                              onToggle={() => onRail(rail.includes(s.slug) ? rail.filter((x) => x !== s.slug) : [...rail, s.slug])} />}
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
  return mounted ? createPortal(tree, document.body) : null;
}

/* §INVENTED · PIN AND REMOVE.
   His worked example, built: every place carries a pin on its tile. Pinning puts
   it in the rail immediately — the rail springs it into place — and pinning it
   again takes it out. Nothing is saved to the server; which tabs somebody keeps
   is a preference, not a record. */
function PinButton({
  slug, pinned, hue, onToggle,
}: { slug: string; pinned: boolean; hue: { solid: string; room: string; deep: string }; onToggle: () => void }) {
  return (
    <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggle(); }}
      aria-pressed={pinned} title={pinned ? "Remove from the rail" : "Pin to the rail"}
      style={{
        position: "absolute", right: 10, bottom: 10, width: 32, height: 32, borderRadius: 10,
        display: "grid", placeItems: "center", zIndex: 2,
        background: pinned ? hue.solid : "rgba(255,255,255,.62)",
        color: pinned ? "#fff" : hue.deep,
        transition: "background-color var(--d-fast) var(--ease-out), color var(--d-fast) var(--ease-out)",
      }}>
      <motion.span animate={{ rotate: pinned ? 0 : -32, scale: pinned ? 1 : 0.92 }}
        transition={{ type: "spring", stiffness: 420, damping: 26 }} style={{ display: "grid" }}>
        <Icon name="pin" size={15} />
      </motion.span>
    </button>
  );
}
