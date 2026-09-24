"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SURFACES } from "@/lib/surfaces";
import { SURFACE_HUE, inkOn } from "@/lib/palette";
import { Icon, type IconName } from "./icons";
import { Switcher } from "./Switcher";
import { PALETTE_EVENT } from "./PaletteHandle";
import { DEFAULT_RAIL, readRail, writeRail } from "@/lib/rail";
import type { Hit } from "@/lib/find";

/* ── THE RAIL, REBUILT FROM A REFERENCE ─────────────────────────────────────
   His emphasis under P4 was navigation, and what was here was the default any
   product ships: a grey icon column with a tinted pill under the active one.

   Reference, image opened: Raw Materials (refero style 3b1f007e). Its navigation
   is a fixed vertical rail of NUMBERED, SATURATED, generously rounded tiles —
   00 Raw Materials, 01 Hello, 02 Approach, 03 Work — each section in its own
   colour, the number set small above the name, and a strip underneath reading
   "You are now entering ( Hello ) section". Nothing about it is grey.

   Taken: the numbering, the colour tile, the generous radius, and the "entering"
   marker, which is now in the topbar. NOT taken: its palette. Each place wears
   its own SURFACE_HUE, which is the product's own system and the same language
   the front face announces.

   The active tile is filled and the indicator TRAVELS — one motion element with
   a shared layout id, so moving between places slides rather than blinks. That
   is the like animation's standard applied to the thing you touch most.

   §INVENTED · the numbers are not decoration. ⌘1 to ⌘5 jump to the numbered
   places and ⌘0 goes Home, which is why a number is drawn on each tile in the
   first place. Reverse by deleting the digit handler in the keydown effect. */

const HOME = { slug: "", name: "Home", icon: "home" as IconName };

function entry(slug: string): { slug: string; name: string; icon: IconName } {
  if (slug === "") return HOME;
  const s = SURFACES.find((x) => x.slug === slug);
  return { slug, name: s?.name.replace(/^The /, "") ?? slug, icon: (s?.icon ?? "grid") as IconName };
}

/* ⛔ ROUND 26 · K4 · `me` TRAVELS DOWN THE CLIENT CHAIN RATHER THAN BEING
   LOOKED UP IN IT. *`Switcher` draws the progression — which places you have
   reached — and it is a client component: it cannot ask the session. The Rail
   is a server component and already knows; the handle is passed.* */
export function Nav({ counts, me, index }: { counts: Record<string, number>; me?: string | null; index?: Hit[] }) {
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

  /* ⛔ ROUND 18 · S3 · ANYBODY MAY ASK THE PALETTE TO OPEN. The topbar's handle
     lives with the page and this lives above it (round fifteen lifted the rail
     so it survives a navigation), so they are siblings that never share a
     render. `lib/rail.ts` already crosses that gap with a window event for the
     same reason; this is the same idiom, and the state stays owned here. */
  React.useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(PALETTE_EVENT, on);
    return () => window.removeEventListener(PALETTE_EVENT, on);
  }, []);

  React.useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (e.key === "k") { e.preventDefault(); setOpen((o) => !o); return; }
      /* §INVENTED · the tiles are numbered, so the numbers do something */
      if (e.key === "0") { e.preventDefault(); window.location.href = "/"; return; }
      const n = Number(e.key);
      if (n >= 1 && n <= rail.length) { e.preventDefault(); window.location.href = `/${rail[n - 1]}`; }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [rail]);

  return (
    <>
      <nav style={{ display: "grid", gap: 5, padding: "10px 8px" }}>
        <AnimatePresence initial={false} mode="popLayout">
        {rail.map(entry).map((r, i) => {
          const href = `/${r.slug}`;
          const active = r.slug === "" ? path === "/" : path === href || path.startsWith(`${href}/`);
          /* ⛔ THE HOME ENTRY'S HUE WAS THREE CSS VARIABLE NAMES, not colours —
             so anything that has to MEASURE the ground (`inkOn`) could not read
             it and fell back to white, which is the 3.31:1 the lens kept
             reporting. `SURFACE_HUE.home` is real hex, stated in `palette.ts`
             beside the other twenty. */
          const hue = SURFACE_HUE[r.slug || "home"] ?? SURFACE_HUE.home;
          const n = counts[r.slug];
          return (
            <motion.div key={r.slug} layout
              initial={reduced ? false : { opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
            >
            <Link href={href} title={`${r.name}  ⌘${i + 1}`}
              style={{
                position: "relative", display: "grid", justifyItems: "center", gap: 4,
                padding: "9px 4px 8px", borderRadius: "var(--r-sm)",
                /* ⛔ ROUND THREE · WHITE ON THE ACTIVE TILE MEASURED 3.31:1 ON
                   PERSIMMON — the rail is on every screen in the product, so
                   that was the most-repeated contrast failure in the build. The
                   ink is chosen for the ground it lands on, by the same formula
                   the contrast lens checks it with. `inkOn` is in `palette.ts`
                   because the front door had the identical fault in its own
                   file and two hand-fixes drift. */
                color: active ? inkOn(hue.solid) : "var(--color-ink-2)",
                transition: "color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
              }}
              className="rail-item"
            >
              {/* the indicator travels between places rather than blinking */}
              {active && (
                <motion.span layoutId="rail-lit" aria-hidden
                  transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40 }}
                  style={{ position: "absolute", inset: 0, borderRadius: "var(--r-sm)", background: hue.solid, zIndex: 0 }}
                />
              )}
              <span className="fig" style={{
                position: "relative", zIndex: 1, fontSize: 11.5, fontWeight: 600, lineHeight: 1, letterSpacing: "0.02em",
                /* ⛔ ROUND NINE, SHARED CHROME · MEASURED 1.99:1.
                   The rail's numbers are the keyboard wayfinding — ⌘1 to ⌘5
                   jump to them, which is the entire reason a number is drawn on
                   a tile. At `--color-ink-4` on the white rail they were 1.99:1
                   and effectively invisible, so the shortcut was undiscoverable
                   on every screen in the product. `--color-ink-2` is 7:1 and
                   still reads quieter than the label under it. */
                /* and not a transparent copy of it — SYSTEM-9 §②: a washed-out
                   string cannot be contrast-checked, and opacity on ink IS a
                   contrast change. The quiet is carried by the size, which is
                   already 11px against the 20px icon beside it. */
                color: active ? inkOn(hue.solid) : "var(--color-ink-2)",
              }}>{String(i + 1).padStart(2, "0")}</span>
              <span style={{ position: "relative", zIndex: 1 }}>
                <Icon name={r.icon} size={20} />
                {n !== undefined && n > 0 && (
                  <span className="fig" style={{
                    position: "absolute", top: -6, right: -11, minWidth: 17, height: 17, padding: "0 5px", boxSizing: "content-box",
                    /* ⛔ MEASURED 3.31:1 — white 10px on persimmon. A count is
                       the smallest type in the product and it was the least
                       readable thing in it. Ink Violet on persimmon is 11:1,
                       and it is the same move the twelve domain marks already
                       make: a saturated ground carries its own deep ink, never
                       white. So the badge is now MORE consistent with the
                       system, not less, and the shape still says "unread". */
                    borderRadius: "var(--r-pill)", background: active ? "#fff" : "var(--color-brand)",
                    color: active ? hue.deep : "var(--color-brand-deep)",
                    fontSize: 10, fontWeight: 700, display: "grid", placeItems: "center", lineHeight: 1,
                  }}>{n > 99 ? "99+" : n}</span>
                )}
              </span>
              <span style={{ position: "relative", zIndex: 1, fontSize: 10, fontWeight: 600, letterSpacing: "-0.01em" }}>{r.name}</span>
              {/* not the place you are on: a tick of its own colour, so the rail
                  carries the palette even where nothing is selected */}
              {!active && (
                <span aria-hidden style={{
                  position: "absolute", left: 5, top: "50%", width: 3, height: 15, marginTop: -7,
                  borderRadius: "var(--r-pill)", background: hue.solid, opacity: 0.55,
                }} />
              )}
            </Link>
            </motion.div>
          );
        })}
        </AnimatePresence>

        {/* ⛔ ROUND 18 · S3 · THE RAIL TILE STAYS AND IS NO LONGER THE ONLY
            HANDLE. `PaletteHandle` in the topbar asks this to open through
            `pantara:palette` — the same window-event idiom `lib/rail.ts`
            already uses, because the rail lives above the page and the topbar
            lives with it. */}
        <button type="button" onClick={() => setOpen(true)} title={`All ${SURFACES.length} places  ⌘K`}
          style={{
            display: "grid", justifyItems: "center", gap: 4, padding: "9px 4px 8px",
            borderRadius: "var(--r-sm)", color: "var(--color-ink-2)", marginTop: 8,
            border: "1px dashed var(--color-line)",
          }}
          className="rail-item">
          <span className="fig" style={{ fontSize: 10, fontWeight: 600, lineHeight: 1, color: "var(--color-ink-2)" }}>⌘K</span>
          <Icon name="grid" size={20} />
          <span style={{ fontSize: 10, fontWeight: 600 }}>All {SURFACES.length}</span>
        </button>
      </nav>
      <Switcher open={open} me={me} onClose={() => setOpen(false)} rail={rail} onRail={(v) => { setRail(v); writeRail(v); }} index={index} />
      <style>{`.rail-item:hover { color: var(--color-ink); } .rail-item:hover > span:last-child { opacity: 1 !important; width: 4px; }`}</style>
    </>
  );
}
