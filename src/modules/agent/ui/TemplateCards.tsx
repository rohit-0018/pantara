"use client";
// The Studio's Templates entry (client call 2026-11-13). It opens a window over the Studio (user 2026-11-24: "templates only appear when the
// Templates button is clicked, as a modal", "like Higgsfield", "add search for categories"): one search over names and fields, the starter
// businesses and the platform templates as picture cards, the templates filtered by field. A starter card starts the conversation from its
// template exactly as picking a trade does (the turn route's `template`); a platform template opens its guided questions (TemplateFlow).
// On the Studio's first screen the way in is a strip of the templates drifting one way (user 2026-11-25: "like Higgsfield, moves smoothly
// in one direction"): each card in it opens that template, and View all templates under it opens the templates page (call 2026-11-24). A starter opens
// its details in the window first (its jobs, what Pantara AI makes, what starting it costs) and starts only on Start, so a look never
// spends credits (user 2026-11-25); the platform templates sit under their field's name, one group per field.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { StarterCard } from "../starters";
import type { TemplateCard } from "@/modules/studio/ui/templates/shape";
import { TemplateScene } from "@/modules/studio/ui/templates/TemplateScene";
import { TemplateFlow } from "@/modules/studio/ui/templates/TemplateFlow";
import { priceWords } from "@/modules/studio/ui/templates/TemplateCardView";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import "./templates.css";

const HUES = ["pr", "ds", "tk", "fe", "gr", "in", "rs", "it", "cp"] as const;
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** One small industry picture per template, drawn inline in the card's own hue (currentColor). */
const ART: Record<string, React.ReactNode> = {
  "meme-coin": <><circle cx="48" cy="32" r="20" {...stroke} /><circle cx="48" cy="32" r="13" {...stroke} strokeDasharray="2 5" /><path d="M42 36c3 4 9 4 12 0M42 26h.1M54 26h.1" {...stroke} /><path d="M78 10l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="currentColor" /></>,
  launchpad: <><path d="M48 8c9 7 12 17 10 30H38C36 25 39 15 48 8z" {...stroke} /><circle cx="48" cy="24" r="4" {...stroke} /><path d="M38 34l-8 10 8-2M58 34l8 10-8-2M42 50l6 8 6-8M24 62h48" {...stroke} /></>,
  restaurant: <><circle cx="48" cy="34" r="19" {...stroke} /><circle cx="48" cy="34" r="11" {...stroke} /><path d="M17 14v14c0 3 2 5 5 5v18M22 14v14M27 14v14c0 3-2 5-5 5M79 14c-5 4-6 12-6 20h6v22" {...stroke} /></>,
  cafe: <><path d="M26 28h40v14a16 16 0 0 1-16 16h-8a16 16 0 0 1-16-16z" {...stroke} /><path d="M66 32h6a7 7 0 0 1 0 14h-8M38 8c-3 4 3 6 0 10M48 6c-3 4 3 6 0 12M58 8c-3 4 3 6 0 10" {...stroke} /><path d="M22 62h48" {...stroke} /></>,
  "clothing-brand": <><path d="M34 12l-20 10 6 14 8-4v28h40V32l8 4 6-14-20-10c-2 6-7 9-14 9s-12-3-14-9z" {...stroke} /></>,
  "shoe-brand": <><path d="M10 44c0-6 2-12 2-20l8 4c4 8 10 10 18 10l12 4c8 2 22 2 26 10v6H10z" {...stroke} /><path d="M10 52h76M36 36l6-6M44 40l6-6" {...stroke} /></>,
  "online-shop": <><path d="M20 22h56l-5 36H25z" {...stroke} /><path d="M36 30v-6a12 12 0 0 1 24 0v6" {...stroke} /><path d="M40 42c3 4 13 4 16 0" {...stroke} /></>,
  "saas-product": <><rect x="12" y="10" width="72" height="48" rx="7" {...stroke} /><path d="M12 22h72M22 48l10-10 9 6 14-16 12 10" {...stroke} /><circle cx="19" cy="16" r="1.4" fill="currentColor" /><circle cx="25" cy="16" r="1.4" fill="currentColor" /></>,
  "mobile-app": <><rect x="30" y="6" width="36" height="54" rx="8" {...stroke} /><path d="M42 12h12M44 54h8" {...stroke} /><rect x="37" y="20" width="10" height="10" rx="3" {...stroke} /><rect x="51" y="20" width="10" height="10" rx="3" {...stroke} /><rect x="37" y="35" width="24" height="9" rx="3" {...stroke} /></>,
  "telegram-mini-app": <><path d="M82 10 14 34l20 8 8 16 10-12 16 12z" {...stroke} /><path d="M34 42l48-32-36 40" {...stroke} /></>,
  "nft-collection": <><rect x="12" y="14" width="34" height="34" rx="6" {...stroke} /><rect x="50" y="14" width="34" height="34" rx="6" {...stroke} /><path d="M29 22l7 10-7 9-7-9zM67 22l7 10-7 9-7-9z" {...stroke} /><path d="M22 58h52" {...stroke} /></>,
  dao: <><circle cx="48" cy="12" r="6" {...stroke} /><circle cx="18" cy="52" r="6" {...stroke} /><circle cx="78" cy="52" r="6" {...stroke} /><circle cx="48" cy="38" r="7" {...stroke} /><path d="M45 18l-2 14M22 47l20-6M74 47L54 41" {...stroke} /></>,
  "podcast-channel": <><rect x="36" y="6" width="24" height="36" rx="12" {...stroke} /><path d="M26 32c0 14 8 20 22 20s22-6 22-20M48 52v10M38 62h20M42 18h12M42 26h12" {...stroke} /></>,
  "local-agency": <><path d="M46 8 12 30h8v28h52V30h8z" {...stroke} /><path d="M40 58V42h16v16" {...stroke} /><circle cx="48" cy="26" r="3" fill="currentColor" /></>,
  event: <><path d="M10 20h76v10a6 6 0 0 0 0 12v10H10V42a6 6 0 0 0 0-12z" {...stroke} /><path d="M62 20v32" {...stroke} strokeDasharray="3 5" /><path d="M36 28l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" {...stroke} /></>,
  "airbnb-renovation": <><path d="M46 6 10 30h8v30h56V30h8z" {...stroke} /><path d="M36 60V42h14v18M56 38h12v10H56z" {...stroke} /><path d="M72 8l10 10-14 14-6-2-2-6z" {...stroke} /></>,
  "fitness-studio": <><path d="M14 24v18M22 18v30M74 18v30M82 24v18M22 33h52" {...stroke} /><path d="M10 58h76" {...stroke} /></>,
  bakery: <><path d="M12 38c0-14 12-24 36-24s36 10 36 24c0 6-4 8-8 8v12H20V46c-4 0-8-2-8-8z" {...stroke} /><path d="M34 22l6 12M50 20l6 12M64 24l4 10" {...stroke} /></>,
  "newsletter-media": <><rect x="10" y="12" width="76" height="46" rx="7" {...stroke} /><path d="M12 16l36 26 36-26" {...stroke} /><path d="M24 50h16M58 50h14" {...stroke} /></>,
};
/** A template the picture set does not know yet still gets a brick with a plain mark. */
const FALLBACK = <><rect x="14" y="14" width="68" height="40" rx="8" {...stroke} /><path d="M30 14v-6M66 14v-6M30 34h36" {...stroke} /></>;

/** Each business moves its own way (user 2026-11-25: "better animations for each business"): the coin flips, the plane flies, the bread
 *  rises; the loops are templates.css's tb-* classes. */
const MOTION: Record<string, string> = {
  "meme-coin": "tb-flip", launchpad: "tb-launch", restaurant: "tb-tilt", cafe: "tb-float", "clothing-brand": "tb-sway", "shoe-brand": "tb-hop",
  "online-shop": "tb-bounce", "saas-product": "tb-pulse", "mobile-app": "tb-float", "telegram-mini-app": "tb-fly", "nft-collection": "tb-flip",
  dao: "tb-swing", "podcast-channel": "tb-beat", "local-agency": "tb-hop", event: "tb-wobble", "airbnb-renovation": "tb-swing",
  "fitness-studio": "tb-lift", bakery: "tb-rise", "newsletter-media": "tb-fly",
};
/** A starter's picture, a flat poster in its colour (user 2026-11-26: the dots, rings, orbit and twinkles "look like an aquarium"): a pale
 *  ground of its hue, two big shapes cut off by the edges in a deeper shade, and the business's line drawing in front, moving its own way.
 *  `still` keeps the shapes still (the strip runs a dozen at once). */
function StarterArt({ label, hue, still = false }: { label: string; hue: string; still?: boolean }) {
  const key = label.replace(/^starter-/, "");
  return (
    <span aria-hidden className={`tb-art${still ? " tb-still" : ""}`} style={{ "--h": hue } as React.CSSProperties}>
      <svg className="tb-ground" viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice">
        <circle className="tb-shape tb-shape-a" cx="172" cy="138" r="70" fill="currentColor" fillOpacity=".16" />
        <rect className="tb-shape tb-shape-b" x="-34" y="-40" width="104" height="104" rx="26" transform="rotate(14 18 12)" fill="currentColor" fillOpacity=".1" />
        <path d="M0 132h200" stroke="currentColor" strokeOpacity=".14" />
      </svg>
      <svg className="tb-icon" viewBox="0 0 96 68"><g className={MOTION[key] ?? "tb-float"}>{ART[key] ?? FALLBACK}</g></svg>
    </span>
  );
}

type Props = {
  cards: StarterCard[]; disabled?: boolean; onPick: (card: StarterCard) => void;
  /** the platform templates (Kirill 2026-11-22), each with its guided questions */ templates?: TemplateCard[];
  /** credits a template build takes */ price?: number; /** a model cuts here */ ai?: boolean; /** why this member cannot build, or null */ why?: string | null;
  onBuild?: (brief: string, label: string) => void;
};

/** The filter row moves with a mouse as it does with a finger (user 2026-11-25: "unable to drag on the filters"): a drag scrolls it sideways,
 *  a wheel's turn scrolls it sideways while it has more to show, and a drag never counts as a press on the chip it started on. The row only
 *  exists while the window is open, so it is found again whenever `on` changes. */
function useDragScroll(on: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let x0 = 0, left0 = 0, down = false, moved = false;
    const press = (e: PointerEvent) => { if (e.pointerType !== "mouse" || e.button !== 0) return; down = true; moved = false; x0 = e.clientX; left0 = el.scrollLeft; };
    const drag = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 4) { moved = true; el.setPointerCapture(e.pointerId); el.dataset.dragging = ""; }
      if (moved) el.scrollLeft = left0 - dx;
    };
    const lift = () => { down = false; delete el.dataset.dragging; };
    const click = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    const wheel = (e: WheelEvent) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) { e.preventDefault(); el.scrollLeft += e.deltaY; } };
    el.addEventListener("pointerdown", press); el.addEventListener("pointermove", drag); el.addEventListener("pointerup", lift); el.addEventListener("pointercancel", lift);
    el.addEventListener("click", click, true); el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", press); el.removeEventListener("pointermove", drag); el.removeEventListener("pointerup", lift); el.removeEventListener("pointercancel", lift);
      el.removeEventListener("click", click, true); el.removeEventListener("wheel", wheel);
    };
  }, [on]);
  return ref;
}

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]/g, "");

export function TemplateCards({ cards, disabled, onPick, templates = [], price = 0, ai = false, why = null, onBuild }: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [field, setField] = useState<string | null>(null);
  const [flow, setFlow] = useState<TemplateCard | null>(null);
  const [detail, setDetail] = useState<{ card: StarterCard; hue: string } | null>(null); // a starter being read before it is started
  const scroll = useRef<HTMLDivElement>(null);
  const chipRow = useDragScroll(open && !detail);
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dialog.current; if (open && d && !d.open) d.showModal(); }, [open]);
  const fields = useMemo(() => {
    const by = new Map<string, { id: string; name: string; solid: string; n: number }>();
    for (const c of templates) { const f = by.get(c.field.id) ?? { ...c.field, n: 0 }; f.n++; by.set(c.field.id, f); }
    return [...by.values()].sort((a, z) => z.n - a.n || a.name.localeCompare(z.name));
  }, [templates]);
  const words = norm(q).split(" ").filter(Boolean);
  const hit = (text: string) => words.every((w) => norm(text).includes(w));
  const starters = cards.filter((c) => !field && hit(c.title));
  const shown = templates.filter((c) => (!field || c.field.id === field) && hit(`${c.title} ${c.field.name}`));
  const total = cards.length + templates.length;
  // what the strip shows: the starters' line pictures and the platform templates' scenes, a dozen at most
  const belt = useMemo(() => [
    ...cards.map((c, i) => { const hue = `var(--color-d-${HUES[i % HUES.length]})`; return { key: `s-${c.label}`, title: c.title, solid: hue, deep: `var(--color-d-${HUES[i % HUES.length]}-deep)`,
      art: <StarterArt label={c.label} hue={hue} still />, starter: { card: c, hue }, template: null as TemplateCard | null }; }),
    ...templates.map((c) => ({ key: `t-${c.label}`, title: c.title, solid: c.field.solid, deep: c.field.deep, art: <TemplateScene kind={c.scene} solid={c.field.solid} deep={c.field.deep} fit="xMaxYMid slice" />, starter: null, template: c })),
  ].slice(0, 12), [cards, templates]);
  if (!total) return null;
  const close = () => dialog.current?.close();
  const chip = (on: boolean) => `tap-44 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-200 motion-reduce:transition-none ${on ? "border-brand bg-brand text-[#1b1420]" : "border-line bg-surface text-ink-2 hover:bg-[color-mix(in_srgb,var(--color-brand)_18%,var(--color-surface))] hover:text-ink"}`;
  return (
    <section aria-label="Templates" className="grid">
      {/* the strip: the templates' own pictures twice over, so the belt runs on without a seam; each card opens its template (a starter's
          details, a platform template's questions: a look never spends credits). It stops under the cursor or the keyboard, so a card is
          caught still, and for reduced motion. The second copy is there for the eye and the pointer: a press on it opens its template as the first
          copy's would, but it stays out of the tab order and away from a screen reader (inert would have made it unpressable). */}
      <div role="group" aria-label="Templates" className="tpl-strip [mask-image:linear-gradient(to_right,transparent,#000_10%,#000_90%,transparent)]">
        <div className="tpl-belt" style={{ "--secs": `${Math.max(36, belt.length * 4)}s` } as React.CSSProperties}>
          {[0, 1].map((copy) => (
            <div key={copy} className="tpl-belt-half" aria-hidden={copy === 1 || undefined}>
              {belt.map((b, i) => (
                <button key={b.key} type="button" tabIndex={copy === 1 ? -1 : undefined} className="tpl-belt-card" style={{ "--h": b.solid, "--h-deep": b.deep, "--i": i } as React.CSSProperties}
                  onClick={() => { if (b.starter) { setDetail(b.starter); setOpen(true); } else if (b.template) setFlow(b.template); }}
                  aria-label={b.starter ? `${b.title}. See the details` : `${b.title}. Open its questions`}>
                  <span className="tpl-belt-art">{b.art}</span>
                  <span className="tpl-belt-name">{b.title}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
      {/* every template is the Templates tile right of Something else (user 2026-11-26), no longer a button under the strip */}
      {open && (
        <dialog ref={dialog} id={id} aria-labelledby={`${id}-h`} className="tpl-modal" onClose={() => { setOpen(false); setQ(""); setField(null); setDetail(null); }}
          onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div className="tpl-sheet">
            <header className="flex items-center gap-3 flex-wrap">
              <h2 id={`${id}-h`} className="font-display font-[800] text-[24px] md:text-[28px] tracking-[-0.03em] leading-none mr-auto">Templates</h2>
              <label className="tpl-search">
                <Icon name="search" size={15} className="text-ink-3 shrink-0" />
                <span className="sr-only">Search templates and categories</span>
                <input type="text" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a business or a category" className="w-full bg-transparent !outline-none text-[14px] text-ink placeholder:text-ink-3" />{/* the box around it shows the focus */}
              </label>
              <button type="button" onClick={close} aria-label="Close the templates" className="grid place-items-center size-10 rounded-full bg-sunk text-ink-2 hover:text-ink hover:bg-line cursor-pointer"><Icon name="x" size={16} /></button>
            </header>
            {!detail && fields.length > 1 && (
              <div ref={chipRow} role="group" aria-label="Filter by category" className="tpl-chips flex gap-1.5 overflow-x-auto overscroll-x-contain pb-1 pr-10 cursor-grab data-[dragging]:cursor-grabbing select-none [mask-image:linear-gradient(to_right,#000_calc(100%-56px),transparent)]">
                <button type="button" aria-pressed={!field} onClick={() => setField(null)} className={chip(!field)}>All</button>
                {fields.map((f) => (
                  <button key={f.id} type="button" aria-pressed={field === f.id} onClick={() => setField(field === f.id ? null : f.id)} className={chip(field === f.id)}>
                    <span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px]" style={{ background: f.solid }} />{f.name}<span className="text-[11px] opacity-70 tabular-nums">{f.n}</span>
                  </button>
                ))}
              </div>
            )}
            {detail ? <StarterDetail card={detail.card} hue={detail.hue} price={price} disabled={!!disabled} why={why}
              onBack={() => { setDetail(null); requestAnimationFrame(() => scroll.current?.focus()); }} onStart={() => { const c = detail.card; close(); onPick(c); }} /> : (
            <div ref={scroll} tabIndex={-1} className="tpl-scroll outline-none">
              {starters.length > 0 && (
                <section aria-label="Start a business" className="grid gap-3">
                  <h3 className="text-[12.5px] font-semibold text-ink-3">Start a business</h3>
                  <ul className="tpl-grid">
                    {starters.map((c, i) => {
                      const h = `var(--color-d-${HUES[i % HUES.length]!})`;
                      return (
                        <li key={c.label} className="tpl-media-wrap" style={{ "--i": i, "--h": h } as React.CSSProperties}>
                          {/* a look first: the details open in the window, nothing is started or spent yet */}
                          <button type="button" onClick={() => setDetail({ card: c, hue: h })} className="tpl-media" aria-label={`${c.title}. ${c.jobs} jobs${c.ai ? `, ${c.ai} Pantara AI can make` : ""}. See the details`}>
                            <span className="tpl-media-art"><StarterArt label={c.label} hue={h} /></span>
                            <span className="tpl-media-text"><span className="tpl-media-title">{c.title}</span></span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
              {shown.length > 0 && (
                <section aria-label="Templates by field" className="grid gap-7">
                  {/* the field's name once, on top of its templates (user 2026-11-25: "just mention the field on top") */}
                  {fields.filter((f) => !field || f.id === field).map((f) => ({ f, items: shown.filter((c) => c.field.id === f.id) })).filter((g) => g.items.length).map(({ f, items }) => (
                    <div key={f.id} className="grid gap-3">
                      <h3 className="inline-flex items-center gap-2 text-[14px] font-bold text-ink"><span aria-hidden className="inline-block w-[3px] h-[14px] rounded-[2px]" style={{ background: f.solid }} />{f.name}<span className="text-[12px] font-semibold text-ink-3 tabular-nums">{items.length}</span></h3>
                      <ul className="tpl-grid">
                        {items.map((c, i) => (
                          <li key={c.label} className="tpl-media-wrap" style={{ "--i": i, "--h": c.field.solid, "--h-deep": c.field.deep } as React.CSSProperties}>
                            <button type="button" onClick={() => setFlow(c)} className="tpl-media tpl-media-scene" aria-label={`${c.title}, ${c.field.name}. Cost ${c.cost.say}, ${c.weeks.say}. Open its questions`}>
                              <span aria-hidden className="tpl-media-art"><TemplateScene kind={c.scene} solid={c.field.solid} deep={c.field.deep} fit="xMaxYMid slice" /></span>
                              <span className="tpl-media-text"><span className="tpl-media-title">{c.title}</span></span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </section>
              )}
              {starters.length === 0 && shown.length === 0 && <p className="text-[14px] text-ink-2 py-10 text-center">Nothing matches &ldquo;{q}&rdquo;. Try a business, like café, or a field, like Design.</p>}
            </div>
            )}
          </div>
        </dialog>
      )}
      {flow && <TemplateFlow key={flow.label} card={flow} price={price} ai={ai} why={why} onClose={() => setFlow(null)} onBuild={(brief) => { const label = flow.label; setFlow(null); close(); onBuild?.(brief, label); }} />}
    </section>
  );
}

/** A starter read before it is started: its picture, its jobs in order with the ones Pantara AI makes marked, and what starting it costs.
 *  Start sends it to the Studio, as a press on the card used to; Back returns to every template. */
function StarterDetail({ card, hue, price, disabled, why, onBack, onStart }: { card: StarterCard; hue: string; price: number; disabled: boolean; why: string | null; onBack: () => void; onStart: () => void }) {
  const start = useRef<HTMLButtonElement>(null);
  useEffect(() => { start.current?.focus(); }, []);
  return (
    <div className="tpl-detail">
      <div className="tpl-detail-art" style={{ "--h": hue } as React.CSSProperties}><StarterArt label={card.label} hue={hue} /></div>
      <div className="grid content-start gap-4 min-w-0">
        <button type="button" onClick={onBack} className="justify-self-start inline-flex items-center gap-1.5 h-8 pl-2 pr-3 rounded-full text-[12.5px] font-semibold text-ink-2 hover:text-ink hover:bg-sunk cursor-pointer"><span aria-hidden className="grid rotate-180"><Icon name="arrow" size={14} /></span>All templates</button>
        <div className="grid gap-1.5">
          <span className="text-[12px] font-semibold text-ink-3">Start a business</span>
          <h3 className="font-display font-[800] text-[28px] md:text-[34px] leading-[1.05] tracking-[-0.03em] text-ink">{card.title}</h3>
          <p className="text-[14px] text-ink-2">{card.jobs} jobs{card.ai > 0 ? ` · ${card.ai} Pantara AI can make` : ""}</p>
        </div>
        <p className="text-[13.5px] leading-[1.5] text-ink-2 max-w-[60ch]">The Studio cuts the business into these jobs, each with a price you could post to the Market, and shows you the plan before anything else happens.</p>
        <div className="tpl-steps grid gap-4">
          {phasesOf(card.steps).map((ph, k) => (
            <section key={ph.key} aria-label={`${ph.name}: ${ph.steps.length} ${ph.steps.length === 1 ? "job" : "jobs"}`} className="grid gap-1.5">
              <h4 className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-2">
                <span aria-hidden className="grid place-items-center size-5 rounded-[6px] bg-ink text-paper text-[11px] font-bold tabular-nums">{k + 1}</span>
                {ph.name}<span className="font-normal text-ink-3">· {ph.steps.length} {ph.steps.length === 1 ? "job" : "jobs"}</span>
              </h4>
              <ol className="grid rounded-[14px] border border-line overflow-hidden" start={ph.from + 1}>
                {ph.steps.map((s, i) => (
                  <li key={i} className="flex items-center gap-3 min-w-0 px-3 py-2 bg-surface border-t border-line first:border-t-0">
                    <span aria-hidden className="grid place-items-center size-6 shrink-0 rounded-full bg-sunk text-[11.5px] font-bold text-ink-2 tabular-nums">{ph.from + i + 1}</span>
                    <span className="min-w-0 flex-1 text-[13.5px] text-ink truncate">{s.title}</span>
                    {s.ai && <span className="shrink-0 inline-flex items-center gap-1 h-6 px-2.5 rounded-full bg-brand-soft text-brand-ink text-[11.5px] font-semibold"><Mark size={12} />Pantara AI</span>}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button ref={start} type="button" onClick={onStart} disabled={disabled} className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-brand text-[#1b1420] text-[14px] font-bold hover:bg-brand-hi disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
            Start with this plan<Icon name="arrow" size={15} />
          </button>
          <span className="text-[13px] text-ink-2">{price > 0 ? <>Starting it uses <b className="font-semibold text-ink">{priceWords(price)}</b></> : "Starting it is free"}</span>
        </div>
        {disabled && why && <p className="text-[13px] text-ink-2">{why}</p>}
      </div>
    </div>
  );
}

/** The template's jobs in their phases (user 2026-11-26: "list it as phases"), in the order work happens (core/engine/cut PHASES); the jobs
 *  keep their numbers across phases. A template with no phases written is one group. */
const PHASE_NAME: Record<string, string> = { ground: "Groundwork", build: "Build", verify: "Check", ship: "Launch" };
function phasesOf(steps: StarterCard["steps"]) {
  const out: { key: string; name: string; from: number; steps: StarterCard["steps"] }[] = [];
  steps.forEach((s, i) => {
    const key = s.phase ?? "all", last = out[out.length - 1];
    if (last && last.key === key) last.steps.push(s); else out.push({ key, name: PHASE_NAME[key] ?? "The jobs", from: i, steps: [s] });
  });
  return out.map((g, i) => ({ ...g, key: `${g.key}-${i}` }));
}

const STOP = new Set(["the", "and", "for", "with", "want", "wants", "need", "open", "opening", "start", "starting", "launch", "build", "make", "create", "new", "set", "get", "run", "help", "how", "can", "from", "into", "our", "your", "would", "like", "some", "about", "business", "company", "just", "this", "that", "what", "have", "own", "start-up", "startup"]);
const same = (a: string, b: string) => { const k = Math.min(5, a.length, b.length); return a === b || (k >= 4 && a.slice(0, k) === b.slice(0, k)); }; // bakery, bakeries and baker meet
/** Pure: the items that fit a goal in the member's own words, best first (client call 2026-11-24, S7): each word of the goal found in an
 *  item's title counts three, anywhere else in its words one; an item no word reaches is left out, and a goal of only common words keeps all. */
export function intentRank<T>(goal: string, items: T[], words: (t: T) => { title: string; rest: string }): T[] {
  const want = [...new Set(norm(goal).split(" ").filter((w) => w.length > 2 && !STOP.has(w)))];
  if (!want.length) return items;
  return items.map((t, i) => {
    const w = words(t), title = norm(w.title).split(" "), rest = norm(w.rest).split(" ");
    return { t, i, n: want.reduce((n, g) => n + (title.some((x) => same(g, x)) ? 3 : rest.some((x) => same(g, x)) ? 1 : 0), 0) };
  }).filter((x) => x.n > 0).sort((a, z) => z.n - a.n || a.i - z.i).map((x) => x.t);
}

/** The templates page (client call 2026-11-24, S7): a search by goal, a filter by category, and each template with what a cut of it costs and
 *  takes. A starter opens its details, a platform template its questions; either starts its conversation and opens it in the Studio. */
export function TemplateGallery({ templates, starters, words, price, ai, why, as }: { templates: TemplateCard[]; starters: StarterCard[]; /** each template's searchable words, by label */ words: Record<string, string>; price: number; ai: boolean; why: string | null; as: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [flow, setFlow] = useState<TemplateCard | null>(null);
  const [detail, setDetail] = useState<{ card: StarterCard; hue: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dialog.current; if (detail && d && !d.open) d.showModal(); }, [detail]);
  const starterBy = useMemo(() => new Map(starters.map((c, i) => [c.label, { card: c, hue: `var(--color-d-${HUES[i % HUES.length]!})` }])), [starters]);
  const fields = useMemo(() => {
    const by = new Map<string, { id: string; name: string; solid: string; n: number }>();
    for (const c of templates) if (!starterBy.has(c.label)) { const f = by.get(c.field.id) ?? { ...c.field, n: 0 }; f.n++; by.set(c.field.id, f); }
    return [...by.values()].sort((a, z) => z.n - a.n || a.name.localeCompare(z.name));
  }, [templates, starterBy]);
  const inCat = [...templates].sort((a, z) => Number(starterBy.has(z.label)) - Number(starterBy.has(a.label))).filter((c) => !cat || (cat === "starter" ? starterBy.has(c.label) : !starterBy.has(c.label) && c.field.id === cat));
  const shown = intentRank(q, inCat, (c) => ({ title: c.title, rest: words[c.label] ?? `${c.field.name}` }));
  const chip = (on: boolean) => `tap-44 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-200 motion-reduce:transition-none cursor-pointer ${on ? "border-brand bg-brand text-[#1b1420]" : "border-line bg-surface text-ink-2 hover:bg-[color-mix(in_srgb,var(--color-brand)_18%,var(--color-surface))] hover:text-ink"}`;

  // the turn the Studio would send, sent from here; the conversation opens once its plan is cut, so nothing is left half-drawn
  const start = async (message: string, label: string) => {
    if (busy || why) return;
    dialog.current?.close(); setFlow(null); setErr(null); setBusy("Starting the conversation");
    try {
      const res = await fetch("/api/studio/turn", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ threadId: null, message, as, op: crypto.randomUUID(), template: label }) });
      if (!(res.headers.get("content-type") ?? "").includes("text/event-stream")) { const o = (await res.json().catch(() => ({}))) as { says?: string }; setBusy(null); setErr(o.says ?? "That did not go through. Try again."); return; }
      const reader = res.body!.getReader(); const dec = new TextDecoder(); let buf = "", tid: string | null = null;
      for (;;) {
        const { value, done } = await reader.read();
        if (value) buf += dec.decode(value, { stream: true });
        for (let i = buf.indexOf("\n\n"); i >= 0; i = buf.indexOf("\n\n")) {
          const frame = buf.slice(0, i); buf = buf.slice(i + 2);
          const ev = /^event: (.+)$/m.exec(frame)?.[1]; const data = /^data: (.+)$/m.exec(frame)?.[1];
          try { const d = data ? JSON.parse(data) : {}; if (ev === "thread") tid = String(d.threadId); else if (ev === "status") setBusy(String(d.line)); } catch { /* a frame cut short */ }
        }
        if (done) break;
      }
      if (tid) router.push(`/studio?c=${tid}`); else { setBusy(null); setErr("That did not go through. Try again."); }
    } catch { setBusy(null); setErr("The connection dropped. Try again."); }
  };

  return (
    <section aria-labelledby="tpl-page-h" className="grid gap-6">
      <header className="grid gap-4">
        <div className="grid gap-1.5">
          <span className="text-[13px] font-semibold text-ink-3">The Studio</span>{/* the body face, sentence case: no spaced capitals (2026-11-25) */}
          <h1 id="tpl-page-h" className="font-display font-[800] text-[34px] md:text-[48px] leading-[0.95] tracking-[-0.04em]">Templates</h1>
          <p className="text-[14px] text-ink-2">Plans already researched: pick one and the Studio cuts it for you.</p>
        </div>
        <label className="tpl-search !max-w-[640px] !h-12">
          <Icon name="search" size={16} className="text-ink-3 shrink-0" />
          <span className="sr-only">What do you want to do?</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you want to do? Open a bakery, launch an app…" className="w-full bg-transparent !outline-none text-[15px] text-ink placeholder:text-ink-3" />
        </label>
        <div role="group" aria-label="Filter by category" className="tpl-chips flex gap-1.5 overflow-x-auto overscroll-x-contain pb-1">
          <button type="button" aria-pressed={!cat} onClick={() => setCat(null)} className={chip(!cat)}>All<span className="text-[11px] opacity-70 tabular-nums">{templates.length}</span></button>
          {starterBy.size > 0 && <button type="button" aria-pressed={cat === "starter"} onClick={() => setCat(cat === "starter" ? null : "starter")} className={chip(cat === "starter")}>Start a business<span className="text-[11px] opacity-70 tabular-nums">{starterBy.size}</span></button>}
          {fields.map((f) => (
            <button key={f.id} type="button" aria-pressed={cat === f.id} onClick={() => setCat(cat === f.id ? null : f.id)} className={chip(cat === f.id)}>
              <span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px]" style={{ background: f.solid }} />{f.name}<span className="text-[11px] opacity-70 tabular-nums">{f.n}</span>
            </button>
          ))}
        </div>
      </header>
      {err && <p role="alert" className="text-[13.5px] text-disputed-deep">{err}</p>}
      <p aria-live="polite" className="sr-only">{shown.length} templates</p>
      {shown.length ? (
        <ul className="tpl-grid sm:!grid-cols-[repeat(auto-fill,minmax(210px,1fr))] sm:!gap-4">
          {shown.map((c, i) => {
            const s = starterBy.get(c.label);
            const meta = `${c.cost.say} · ${c.weeks.say} · ${s?.card.jobs ?? c.bricks} jobs`;
            return (
              <li key={c.label} className="tpl-media-wrap" style={{ "--i": i, "--h": s?.hue ?? c.field.solid, "--h-deep": c.field.deep } as React.CSSProperties}>
                <button type="button" disabled={!!busy} onClick={() => (s ? setDetail(s) : setFlow(c))} className={`tpl-media${s ? "" : " tpl-media-scene"}`} aria-label={`${c.title}. About ${meta}. ${s ? "See the details" : "Open its questions"}`}>
                  <span aria-hidden className="tpl-media-art">{s ? <StarterArt label={c.label} hue={s.hue} /> : <TemplateScene kind={c.scene} solid={c.field.solid} deep={c.field.deep} fit="xMaxYMid slice" />}</span>
                  <span className="tpl-media-text">
                    <span className="tpl-media-title">{c.title}</span>
                    <span className="text-[12px] font-medium text-white/75 tabular-nums">{meta}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-[14px] text-ink-2 py-10 text-center">No template fits &ldquo;{q}&rdquo; yet. <Link href="/studio?new=1" className="font-semibold text-ink underline">Ask the Studio instead</Link>; it cuts any goal.</p>
      )}
      {detail && (
        <dialog ref={dialog} aria-label={detail.card.title} className="tpl-modal" onClose={() => setDetail(null)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
          <div className="tpl-sheet !pt-0">
            <span /><span />
            <StarterDetail card={detail.card} hue={detail.hue} price={price} disabled={!!why || !!busy} why={why} onBack={() => dialog.current?.close()} onStart={() => void start(detail.card.title, detail.card.label)} />
          </div>
        </dialog>
      )}
      {flow && <TemplateFlow key={flow.label} card={flow} price={price} ai={ai} why={why} onClose={() => setFlow(null)} onBuild={(brief) => void start(brief, flow.label)} />}
      {busy && <p role="status" className="fixed z-50 left-1/2 -translate-x-1/2 bottom-[calc(24px+env(safe-area-inset-bottom,0px))] inline-flex items-center gap-2.5 rounded-full bg-ink text-paper px-5 h-11 text-[13.5px] font-semibold shadow-lg"><span aria-hidden className="size-2 rounded-full bg-brand animate-pulse" />{busy}</p>}
    </section>
  );
}
