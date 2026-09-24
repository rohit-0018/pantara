"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SURFACES, SURFACE_BY_SLUG, JOBS } from "@/lib/surfaces";
import { STAGES, progressFor } from "@/lib/progression";
import { CODE, codeHref, type Hit } from "@/lib/find";
import { SURFACE_HUE } from "@/lib/palette";
import { Icon, type IconName } from "./icons";

/* ⛔ §V · ONE DOOR TO EVERYWHERE, AND IT IS NOW A PROGRESSION.

   It grouped the places by the job you came to do — Find work, Do the work, Get
   paid — which tells a stranger nothing about what they can actually reach. He
   asked for the other axis: what you have UNLOCKED, top to bottom, ending at the
   two tiers you pay for, and he asked for it to read like a video game.

   Reference, image opened: Uniswap Cup (refero style 46156b44). A tournament
   bracket is a progression drawn honestly, and its grammar is exactly what this
   needs: each stage capped with a SOLID TAG (R16, QF, SF), connector lines in
   one accent running between stages, entries as small tiles carrying a mark and
   a number, the ones that ADVANCED tinted and the ones that did not left plain,
   and the current position boxed with a tag above it. Mono for every figure.

   Taken: the stage tags, the connector rail joining one stage to the next, the
   advanced/not-advanced treatment, the boxed current position, the mono. NOT
   taken: its fuchsia — each stage wears a hue from our own system, which is also
   §V4's answer, because the rail changes colour at every boundary.

   What makes it entice rather than merely list (§V3): the locked stages are
   DRAWN, not hidden. You can read every place you have not reached, see what it
   is for, and see the one line that would unlock it. A progression you cannot
   see is a wall. */

export function Switcher({
  open, onClose, rail = [], onRail, index = [], me,
}: { open: boolean; onClose: () => void; rail?: string[]; onRail?: (v: string[]) => void; index?: Hit[]; me?: string | null }) {
  const reduced = useReducedMotion();
  const [q, setQ] = React.useState("");
  const [mounted, setMounted] = React.useState(false);
  /* ⛔ ROUND 26 · K4 · the progression is the READER's, and a visitor has none
     — every stage then draws as not reached, which is the truth. */
  const prog = React.useMemo(() => (me ? progressFor(me) : []), [me]);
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
              background: "var(--color-paper)", borderRadius: "var(--r-room)", padding: "clamp(20px,3vw,32px)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 20, flexWrap: "wrap", marginBottom: 22 }}>
              <div style={{ display: "grid", gap: 6 }}>
                <h2 className="display" style={{ fontSize: "clamp(24px,4vw,44px)" }}>Everywhere you can get to</h2>
                <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
                  In the order you reach them. Four stages are earned and two are bought — and you can
                  read every one you have not got to yet.
                </span>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, height: 40, padding: "0 16px", borderRadius: "var(--r-pill)", background: "var(--color-surface)" }}>
                  <span style={{ color: "var(--color-ink-3)" }}><Icon name="search" size={16} /></span>
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="A place, a person, a room, a code" autoFocus
                    onKeyDown={(e) => { if (e.key === "Enter" && CODE.test(q.trim())) { e.preventDefault(); window.location.href = codeHref(q); } }}
                    style={{ width: 210, fontSize: 13 }} />
                </label>
                <button type="button" onClick={onClose} aria-label="Close"
                  style={{ width: 40, height: 40, borderRadius: "var(--r-xs)", background: "var(--color-surface)", display: "grid", placeItems: "center" }}>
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
                    <span className="fig" style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-0.03em" }}>{codeHref(q).replace("/brick/", "")}</span>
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
                          <span style={{ width: 30, height: 30, borderRadius: "var(--r-xs)", background: "var(--color-sunk)", display: "grid", placeItems: "center", color: "var(--color-ink-2)", flex: "0 0 auto" }}>
                            <Icon name={h.icon as IconName} size={16} />
                          </span>
                          <span style={{ display: "grid", gap: 1, minWidth: 0 }}>
                            <span style={{ fontSize: 13, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.name}</span>
                            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.sub}</span>
                          </span>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* ── the progression ──────────────────────────────────────── */}
            <div style={{ display: "grid", gap: 0 }}>
              {STAGES.map((stage, si) => {
                const r = prog.find((p) => p.stage === stage.id)!;
                const items = stage.places
                  .map((pl) => ({ pl, s: SURFACE_BY_SLUG[pl.slug] }))
                  .filter((x) => !!x.s)
                  .filter((x) => !term || (x.s!.name + x.s!.plain + x.pl.note).toLowerCase().includes(term));
                if (term && !items.length) return null;
                const here = r.reached && !prog.find((p) => p.stage === STAGES[si + 1]?.id)?.reached;

                return (
                  <div key={stage.id} style={{ display: "grid", gridTemplateColumns: "34px minmax(0,1fr)", gap: 16 }}>
                    {/* the connector rail, and the node that says whether you got here */}
                    <div style={{ position: "relative", display: "grid", justifyItems: "center" }}>
                      <span aria-hidden style={{
                        position: "absolute", top: 0, bottom: 0, width: 2,
                        background: r.reached ? stage.hue : "var(--color-line)",
                        opacity: r.reached ? 1 : 0.6,
                      }} />
                      <motion.span
                        initial={reduced ? false : { scale: 0.4, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 480, damping: 26, delay: reduced ? 0 : si * 0.06 }}
                        style={{
                          position: "relative", width: 26, height: 26, borderRadius: "var(--r-xs)", marginTop: 16,
                          background: r.done ? stage.hue : "var(--color-paper)",
                          outline: `2px solid ${r.reached ? stage.hue : "var(--color-line)"}`, outlineOffset: -2,
                          display: "grid", placeItems: "center", color: r.done ? "#fff" : "var(--color-ink-4)",
                        }}>
                        {r.done
                          ? <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden><path d="M2.6 7.4l2.8 2.8 6-6.4" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          : <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden><path d="M4 6.2V4.6a3 3 0 016 0v1.6M3.2 6.2h7.6v5.2H3.2z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>}
                      </motion.span>
                    </div>

                    <div style={{ display: "grid", gap: 12, paddingBottom: si === STAGES.length - 1 ? 6 : 30, paddingTop: 12 }}>
                      <div style={{ display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
                        <span className="fig" style={{
                          display: "inline-flex", alignItems: "center", height: 22, padding: "0 9px",
                          background: r.reached ? stage.hue : "var(--color-ink-4)", color: "#fff",
                          fontSize: 10, fontWeight: 700, letterSpacing: "0.08em",
                        }}>{stage.tag}</span>
                        <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.02em" }}>{stage.name}</span>
                        {here && (
                          <span style={{
                            fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase",
                            padding: "3px 8px", borderRadius: "var(--r-pill)",
                            background: "var(--color-ink)", color: "var(--color-paper)",
                          }}>you are here</span>
                        )}
                        {stage.price && !r.reached && (
                          <span className="fig" style={{ fontSize: 11.5, fontWeight: 700, color: stage.hue }}>{stage.price}</span>
                        )}
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", marginLeft: "auto" }}>{r.detail}</span>
                      </div>
                      <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45, maxWidth: "74ch" }}>{stage.how}</span>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(216px, 1fr))", gap: 10 }}>
                        {items.map(({ pl, s: sf }, i) => {
                          const h = SURFACE_HUE[pl.slug] ?? { solid: stage.hue, room: "var(--color-sunk)", deep: "var(--color-ink)" };
                          const locked = !r.reached;
                          return (
                            <motion.div key={pl.slug}
                              initial={{ opacity: 0, y: reduced ? 0 : 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: reduced ? 0 : 0.34, delay: reduced ? 0 : si * 0.05 + i * 0.03, ease: [0.16, 1, 0.3, 1] }}
                              whileHover={reduced || locked ? undefined : { y: -3 }}
                            >
                              <div style={{ position: "relative" }}>
                                {/* ⛔ ROUND ELEVEN · B3 · ONE DESTINATION PER NAME.
                                    "Pantara Life" went to `/premium` here and to
                                    `/life` in the mobile menu, straight through from
                                    the profile — and **four more rows carry the same
                                    split**: The Clerk, SEO & GEO, Flows, Unlock
                                    Operator. The same name meaning two places is the
                                    fault; which place is the question.

                                    ⛔ IT IS THE PLACE, AND ROUND 9V IS WHY. Every
                                    locked surface serves a gate that says what is
                                    behind it — **1 contract · 3 forms · 6 questions**
                                    on the Clerk, **8 markets · 3.8m searches · 5
                                    drafts** on SEO, **85 runs · 1 of 2 on · 610
                                    credits** on Flows — and each of those gates
                                    carries its own route to `/premium`. Sending the
                                    reader straight to the till skips the surface
                                    built to answer them, and answers a question they
                                    have not asked yet.

                                    ⚑ The lock MARK stays. Honest signage about where
                                    a door leads is not the same as changing the
                                    door. */}
                                <Link href={`/${pl.slug}`} onClick={onClose}
                                  className={locked ? "sw-locked" : undefined}
                                  style={{
                                    display: "grid", gap: 7, padding: 14, borderRadius: "var(--r-sm)",
                                    background: locked ? "var(--color-sunk)" : h.room,
                                    color: locked ? "var(--color-ink-3)" : h.deep,
                                    minHeight: 112, alignContent: "start", position: "relative", overflow: "hidden",
                                  }}>
                                  <span style={{
                                    width: 30, height: 30, borderRadius: "var(--r-xs)",
                                    background: locked ? "var(--color-line)" : h.solid,
                                    color: locked ? "var(--color-ink-4)" : "#fff",
                                    display: "grid", placeItems: "center",
                                  }}><Icon name={(sf!.icon as IconName)} size={16} /></span>
                                  <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: "-0.02em" }}>{sf!.name}</span>
                                  <span style={{ fontSize: 11.5, lineHeight: 1.4, color: locked ? "var(--color-ink-4)" : "var(--room-ink-2)", paddingRight: locked ? 0 : 30 }}>
                                    {pl.note}
                                  </span>
                                </Link>
                                {!locked && onRail && <PinButton slug={pl.slug} pinned={rail.includes(pl.slug)} hue={h}
                                  onToggle={() => onRail(rail.includes(pl.slug) ? rail.filter((x) => x !== pl.slug) : [...rail, pl.slug])} />}
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>

                      {stage.paid && !r.reached && (
                        <Link href="/premium" onClick={onClose} className="sw-buy" style={{
                          display: "inline-flex", alignItems: "center", gap: 10, height: 40, padding: "0 18px",
                          borderRadius: "var(--r-pill)", background: stage.hue, color: "#fff",
                          fontSize: 13, fontWeight: 700, width: "fit-content",
                        }}>
                          Unlock {stage.name} <span aria-hidden>→</span>
                        </Link>
                      )}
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
        transition: "background-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap), color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
      }}>
      <motion.span animate={{ rotate: pinned ? 0 : -32, scale: pinned ? 1 : 0.92 }}
        transition={{ type: "spring", stiffness: 420, damping: 26 }} style={{ display: "grid" }}>
        <Icon name="pin" size={15} />
      </motion.span>
    </button>
  );
}
