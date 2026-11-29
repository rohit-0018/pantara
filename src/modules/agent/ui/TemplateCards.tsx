"use client";
// The Studio's Templates entry (client call 2026-11-13). It opens a window over the Studio (user 2026-11-24: "templates only appear when the
// Templates button is clicked, as a modal", "like Higgsfield", "add search for categories"): one search over names and fields, the starter
// businesses and the platform templates as picture cards, the templates filtered by field. A starter card starts the conversation from its
// template exactly as picking a trade does (the turn route's `template`); a platform template opens its guided questions (TemplateFlow).
// On the Studio's first screen the way in is a reel of the templates drifting one way (user 2026-11-25: "like Higgsfield, moves smoothly
// in one direction"; 2026-11-27: bigger, bent round a drum, ./Reel): each card in it opens that template. A starter opens
// its details in the window first (its jobs, what Pantara AI makes, what starting it costs) and starts only on Start, so a look never
// spends credits (user 2026-11-25); the platform templates sit under their field's name, one group per field. Every card is a real
// photograph of its business filling the card, its name on a pane of frosted glass over the photo (user 2026-11-27, studio/ui/templates/photos:
// "apple glass way with text on the image itself"), and the categories are a Filters menu of boxes to tick rather
// than a row of every category laid out (user 2026-11-27: "put these in filters menu so i can check them instead of putting it all out").
import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTemplateAction } from "@/app/_actions/agent";
import type { StarterCard } from "../starters";
import type { TemplateCard } from "@/modules/studio/ui/templates/shape";
import { TemplateScene } from "@/modules/studio/ui/templates/TemplateScene";
import { TemplatePhoto } from "@/modules/studio/ui/templates/TemplatePhoto";
import { TemplateFlow } from "@/modules/studio/ui/templates/TemplateFlow";
import type { requestOf } from "@/modules/studio/ui/templates/flow";

export type TemplateRequest = ReturnType<typeof requestOf>;
import { priceWords } from "@/modules/studio/ui/templates/TemplateCardView";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import { WaitStage } from "./WaitStage";
import { Reel } from "./Reel";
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
/** A starter's drawn picture, kept for a template with no photo yet (./photos): a flat poster in its colour (user 2026-11-26: the dots, rings, orbit and twinkles "look like an aquarium"): a pale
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
  /** a template's questions answered (design/32): the answers, where and the budget, and the template */
  onBuild?: (req: TemplateRequest, card: { title: string; label: string }) => void;
};

/** A category in the Filters menu: its name, how many templates it holds, and its colour key when it is a field. */
type FilterOption = { id: string; name: string; n: number; solid?: string };

/** The categories as a menu of boxes to tick (user 2026-11-27): a Filters button saying how many are ticked, the menu under it, and each
 *  ticked category beside the button with a cross to drop it. Nothing ticked shows every template; ticking several shows each one's. The
 *  menu closes on Done, a press outside it, or Escape (which then does not close the window it sits in). */
function FilterMenu({ options, on, onChange, count }: { options: FilterOption[]; on: ReadonlySet<string>; onChange: (next: Set<string>) => void; /** templates the ticks show */ count: number }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const flip = (k: string) => { const next = new Set(on); if (next.has(k)) next.delete(k); else next.add(k); onChange(next); };
  const done = () => { setOpen(false); button.current?.focus(); };
  const name = (k: string) => options.find((o) => o.id === k)?.name;
  return (
    <div ref={wrap} className="relative flex items-center gap-2 flex-wrap" onKeyDown={(e) => { if (open && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done(); } }}>
      <button ref={button} type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
        className={`tap-44 inline-flex items-center gap-2 h-10 pl-3.5 pr-3 rounded-full border text-[13.5px] font-semibold cursor-pointer transition-colors duration-200 motion-reduce:transition-none ${open || on.size ? "border-ink/25 bg-surface text-ink" : "border-line bg-surface text-ink-2 hover:text-ink hover:bg-sunk"}`}>
        <Icon name="sliders" size={15} />Filters
        {on.size > 0 && <span className="grid place-items-center min-w-5 h-5 px-1.5 rounded-full bg-brand text-[#1b1420] text-[11.5px] font-bold tabular-nums">{on.size}</span>}
        <span aria-hidden className={`grid transition-transform duration-200 motion-reduce:transition-none ${open ? "-rotate-90" : "rotate-90"}`}><Icon name="chevron" size={13} /></span>
      </button>
      {[...on].filter(name).map((k) => (
        <button key={k} type="button" onClick={() => flip(k)} aria-label={`Remove the filter ${name(k)}`}
          className="inline-flex items-center gap-1.5 h-8 pl-3 pr-2 rounded-full bg-sunk text-[12.5px] font-semibold text-ink hover:bg-line cursor-pointer">
          {name(k)}<Icon name="x" size={12} className="text-ink-3" />
        </button>
      ))}
      {on.size > 1 && <button type="button" onClick={() => onChange(new Set())} className="h-8 px-2 text-[12.5px] font-semibold text-ink-2 hover:text-ink hover:underline underline-offset-4 cursor-pointer">Clear all</button>}
      {open && (
        <div id={id} role="group" aria-label="Filter by category" className="arrive absolute left-0 top-[calc(100%+8px)] z-30 grid w-[min(320px,calc(100vw-32px))] rounded-[18px] border border-line bg-surface p-1.5 shadow-[var(--lift-2)]" style={{ "--delay": "0ms" } as React.CSSProperties}>
          <ul className="grid max-h-[min(340px,48dvh)] overflow-y-auto overscroll-contain">
            {options.map((o) => (
              <li key={o.id}>
                <label className="flex items-center gap-3 min-h-10 px-2.5 py-1.5 rounded-[12px] text-[13.5px] text-ink hover:bg-sunk cursor-pointer">
                  <input type="checkbox" checked={on.has(o.id)} onChange={() => flip(o.id)} className="size-4 shrink-0 cursor-pointer accent-[var(--color-brand)]" />
                  {o.solid && <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: o.solid }} />}
                  <span className="min-w-0 flex-1 truncate">{o.name}</span>
                  <span className="text-[12px] text-ink-3 tabular-nums">{o.n}</span>
                </label>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between gap-2 mt-1 pt-1.5 px-1 pb-0.5 border-t border-line">
            <button type="button" onClick={() => onChange(new Set())} disabled={!on.size} className="h-9 px-3 rounded-full text-[13px] font-semibold text-ink-2 hover:text-ink hover:bg-sunk disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer disabled:cursor-default">Clear</button>
            <button type="button" onClick={done} className="h-9 px-4 rounded-full bg-brand text-[#1b1420] text-[13px] font-bold hover:bg-brand-hi cursor-pointer">Show {count} {count === 1 ? "template" : "templates"}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** A picture card's words, on the pane of glass over its photo (templates.css .tpl-glass): the name, a line under it when there is one, and
 *  an arrow that fills on hover. */
function Glass({ title, meta, go = true }: { title: string; meta?: string; go?: boolean }) {
  return (
    <span aria-hidden className="tpl-glass">
      <span className="tpl-glass-words"><span className="tpl-media-title">{title}</span>{meta && <span className="tpl-glass-meta">{meta}</span>}</span>
      {go && <span className="tpl-glass-go"><Icon name="arrow" size={13} /></span>}
    </span>
  );
}

/** Whether a template passes the ticked categories: none ticked passes all; "starter" passes the starter businesses, a field's id its own. */
const passes = (on: ReadonlySet<string>, starter: boolean, field: string) => !on.size || (starter ? on.has("starter") : on.has(field));

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]/g, "");

export function TemplateCards({ cards, disabled, onPick, templates = [], price = 0, ai = false, why = null, onBuild }: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [cats, setCats] = useState<Set<string>>(() => new Set()); // the ticked categories: none ticked shows all
  const [flow, setFlow] = useState<TemplateCard | null>(null);
  const [detail, setDetail] = useState<{ card: StarterCard; hue: string } | null>(null); // a starter being read before it is started
  const scroll = useRef<HTMLDivElement>(null);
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
  const starters = cards.filter((c) => passes(cats, true, "") && hit(c.title));
  const shown = templates.filter((c) => passes(cats, false, c.field.id) && hit(`${c.title} ${c.field.name}`));
  const total = cards.length + templates.length;
  // what the reel shows: the starters' photos and the platform templates', taken in turn so both kinds ride it, sixteen at most
  const belt = useMemo(() => {
    const s = cards.map((c, i) => { const hue = `var(--color-d-${HUES[i % HUES.length]})`; return { key: `s-${c.label}`, title: c.title, solid: hue, deep: `var(--color-d-${HUES[i % HUES.length]}-deep)`,
      art: <TemplatePhoto label={c.label} sizes="160px" fallback={<StarterArt label={c.label} hue={hue} still />} />, starter: { card: c, hue }, template: null as TemplateCard | null }; });
    const t = templates.map((c) => ({ key: `t-${c.label}`, title: c.title, solid: c.field.solid, deep: c.field.deep, art: <TemplatePhoto label={c.label} sizes="160px" fallback={<TemplateScene kind={c.scene} solid={c.field.solid} deep={c.field.deep} fit="xMaxYMid slice" />} />, starter: null, template: c }));
    return Array.from({ length: Math.max(s.length, t.length) }, (_, i) => [s[i], t[i]]).flat().filter((x): x is NonNullable<typeof x> => !!x).slice(0, 16);
  }, [cards, templates]);
  if (!total) return null;
  const close = () => dialog.current?.close();
  return (
    <section aria-label="Templates" className="grid">
      {/* the reel: each card opens its template (a starter's details, a platform template's questions: a look never spends credits). It
          slows to a stop under the cursor or the keyboard, so a card is caught still, and stands still for reduced motion; the copies round
          the real one are for the eye and the pointer (./Reel) */}
      <Reel items={belt} keyOf={(b) => b.key} label="Templates" speed={34} className="tpl-reel"
        card={(b, ghost) => (
          <button type="button" tabIndex={ghost ? -1 : undefined} className="tpl-media tpl-media-sm" style={{ "--h": b.solid, "--h-deep": b.deep } as React.CSSProperties}
            onClick={() => { if (b.starter) { setDetail(b.starter); setOpen(true); } else if (b.template) setFlow(b.template); }}
            aria-label={b.starter ? `${b.title}. See the details` : `${b.title}. Open its questions`}>
            <span aria-hidden className="tpl-media-art">{b.art}</span>
            <Glass title={b.title} go={false} />
          </button>
        )} />
      {/* every template is the Templates tile right of Something else (user 2026-11-26), no longer a button under the strip */}
      {open && (
        <dialog ref={dialog} id={id} aria-labelledby={`${id}-h`} className="tpl-modal" onClose={() => { setOpen(false); setQ(""); setCats(new Set()); setDetail(null); }}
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
            {!detail && fields.length + (cards.length ? 1 : 0) > 1 && (
              <FilterMenu on={cats} onChange={setCats} count={starters.length + shown.length}
                options={[...(cards.length ? [{ id: "starter", name: "Start a business", n: cards.length }] : []), ...fields.map((f) => ({ id: f.id, name: f.name, n: f.n, solid: f.solid }))]} />
            )}
            {detail ? <StarterDetail card={detail.card} hue={detail.hue} price={price} disabled={!!disabled} why={why}
              onBack={() => { setDetail(null); requestAnimationFrame(() => scroll.current?.focus()); }} onStart={() => { const c = detail.card; const asks = templates.find((t) => t.label === c.label); if (asks?.questions.length) { setDetail(null); setFlow(asks); } else { close(); onPick(c); } }} /> : (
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
                            <span aria-hidden className="tpl-media-art"><TemplatePhoto label={c.label} sizes="(max-width: 640px) 50vw, 240px" fallback={<StarterArt label={c.label} hue={h} />} /></span>
                            <Glass title={c.title} meta={`${c.jobs} jobs`} />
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
                  {fields.filter((f) => passes(cats, false, f.id)).map((f) => ({ f, items: shown.filter((c) => c.field.id === f.id) })).filter((g) => g.items.length).map(({ f, items }) => (
                    <div key={f.id} className="grid gap-3">
                      <h3 className="inline-flex items-center gap-2 text-[14px] font-bold text-ink"><span aria-hidden className="inline-block w-[3px] h-[14px] rounded-[2px]" style={{ background: f.solid }} />{f.name}<span className="text-[12px] font-semibold text-ink-3 tabular-nums">{items.length}</span></h3>
                      <ul className="tpl-grid">
                        {items.map((c, i) => (
                          <li key={c.label} className="tpl-media-wrap" style={{ "--i": i, "--h": c.field.solid, "--h-deep": c.field.deep } as React.CSSProperties}>
                            <button type="button" onClick={() => setFlow(c)} className="tpl-media tpl-media-scene" aria-label={`${c.title}, ${c.field.name}. Cost ${c.cost.say}, ${c.weeks.say}. Open its questions`}>
                              <span aria-hidden className="tpl-media-art"><TemplatePhoto label={c.label} sizes="(max-width: 640px) 50vw, 240px" fallback={<TemplateScene kind={c.scene} solid={c.field.solid} deep={c.field.deep} fit="xMaxYMid slice" />} /></span>
                              <Glass title={c.title} meta={`${c.cost.say} · ${c.weeks.say}`} />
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
      {flow && <TemplateFlow key={flow.label} card={flow} price={price} ai={ai} why={why} onClose={() => setFlow(null)} onBuild={(req) => { const c = { title: flow.title, label: flow.label }; setFlow(null); close(); onBuild?.(req, c); }} />}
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
      <div className="tpl-detail-art" style={{ "--h": hue } as React.CSSProperties}><TemplatePhoto label={card.label} sizes="(max-width: 760px) 100vw, 300px" priority fallback={<StarterArt label={card.label} hue={hue} />} /></div>
      <div className="grid content-start gap-4 min-w-0">
        <button type="button" onClick={onBack} className="justify-self-start inline-flex items-center gap-1.5 h-8 pl-2 pr-3 rounded-full text-[12.5px] font-semibold text-ink-2 hover:text-ink hover:bg-sunk cursor-pointer"><span aria-hidden className="grid rotate-180"><Icon name="arrow" size={14} /></span>All templates</button>
        <div className="grid gap-1.5">
          <span className="text-[12px] font-semibold text-ink-3">Start a business</span>
          <h3 className="font-display font-[800] text-[28px] md:text-[34px] leading-[1.05] tracking-[-0.03em] text-ink">{card.title}</h3>
          <p className="text-[14px] text-ink-2">{card.jobs} jobs{card.ai > 0 ? ` · ${card.ai} Pantara AI can make` : ""}</p>
        </div>
        <p className="text-[13.5px] leading-[1.5] text-ink-2 max-w-[60ch]">The Studio cuts the business into these jobs, each with a price you could post to the Market, and shows you the plan before anything else happens.</p>
        {/* in release phases (client call 2026-11-26, 25:31: "you do phase one, which should be around 15 ... phase two, phase three"):
            phase 1 open, the start; the later ones folded, after it. The plan still holds every job, so the count said is the plan's */}
        <div className="tpl-steps grid gap-5">
          {releasesOf(phasesOf(card.steps)).map((r) => {
            const body = (
              <div className="grid gap-4">
                {r.groups.map((ph) => (
            <section key={ph.key} aria-label={`${ph.name}: ${ph.steps.length} ${ph.steps.length === 1 ? "job" : "jobs"}`} className="grid gap-1.5">
              <h4 className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-2">
                <span aria-hidden className="grid place-items-center size-5 rounded-[6px] bg-ink text-paper text-[11px] font-bold tabular-nums">{ph.n}</span>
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
            );
            return r.n === 1 ? (
              <div key={r.n} className="grid gap-2">
                <p className="text-[12.5px] font-semibold text-ink">Phase 1 · start here <span className="font-normal text-ink-3">· {r.jobs} {r.jobs === 1 ? "job" : "jobs"}</span></p>
                {body}
              </div>
            ) : (
              <details key={r.n} className="rounded-[14px] border border-dashed border-line px-3 py-2 [&_summary]:cursor-pointer">
                <summary className="text-[12.5px] font-semibold text-ink-2">Phase {r.n} · after phase {r.n - 1} <span className="font-normal text-ink-3">· {r.jobs} {r.jobs === 1 ? "job" : "jobs"}</span></summary>
                <div className="pt-3">{body}</div>
              </details>
            );
          })}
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
/** Stage groups gathered into release phases: phase 1 takes whole stages until it holds about 15 jobs (Kirill: "around 15, even though in
 *  total it's 17"); what is left is phase 2, split into a phase 3 when it is large. Stages are never split; numbering runs on. */
export function releasesOf<G extends { steps: unknown[] }>(groups: G[], first = 15): { n: number; jobs: number; groups: (G & { n: number })[] }[] {
  const out: { n: number; jobs: number; groups: (G & { n: number })[] }[] = [];
  const total = groups.reduce((t, g) => t + g.steps.length, 0);
  let k = 0;
  for (const g of groups) {
    const cur = out[out.length - 1];
    const size = g.steps.length;
    const room = !cur ? true : cur.n === 1 ? cur.jobs < first && cur.jobs + size <= first + 4 : cur.n === 2 && total - first > 12 ? cur.jobs < Math.ceil((total - first) / 2) : cur.n >= 2;
    const target = room && cur ? cur : (out.push({ n: out.length + 1, jobs: 0, groups: [] }), out[out.length - 1]!);
    target.groups.push({ ...g, n: ++k }); target.jobs += size;
  }
  return out;
}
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
  const [cats, setCats] = useState<Set<string>>(() => new Set()); // the ticked categories: none ticked shows all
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
  const inCat = [...templates].sort((a, z) => Number(starterBy.has(z.label)) - Number(starterBy.has(a.label))).filter((c) => passes(cats, starterBy.has(c.label), c.field.id));
  const shown = intentRank(q, inCat, (c) => ({ title: c.title, rest: words[c.label] ?? `${c.field.name}` }));

  // a template opens as a project with its jobs, never a chat of questions (call 2026-11-26, 28:13)
  const start = async (title: string, label: string, req?: TemplateRequest) => {
    if (busy || why) return;
    dialog.current?.close(); setFlow(null); setErr(null); setBusy("Opening it as a project");
    const o = await startTemplateAction({ title, label, as, ...req }).catch(() => ({ ok: false as const, says: "The connection dropped. Try again." }));
    if (o.ok && "href" in o && o.href) { router.push(o.href); return; }
    setBusy(null); setErr(o.ok ? "That did not go through. Try again." : o.says);
  };

  return (
    <section aria-labelledby="tpl-page-h" className="grid gap-6">
      <header className="grid gap-4">
        <div className="grid gap-1.5">
          <span className="text-[13px] font-semibold text-ink-3">The Studio</span>{/* the body face, sentence case: no spaced capitals (2026-11-25) */}
          <h1 id="tpl-page-h" className="font-display font-[800] text-[34px] md:text-[48px] leading-[0.95] tracking-[-0.04em]">Templates</h1>
        </div>
        <label className="tpl-search !max-w-[640px] !h-12">
          <Icon name="search" size={16} className="text-ink-3 shrink-0" />
          <span className="sr-only">What do you want to do?</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you want to do? Open a bakery, launch an app…" className="w-full bg-transparent !outline-none text-[15px] text-ink placeholder:text-ink-3" />
        </label>
        <FilterMenu on={cats} onChange={setCats} count={shown.length}
          options={[...(starterBy.size ? [{ id: "starter", name: "Start a business", n: starterBy.size }] : []), ...fields.map((f) => ({ id: f.id, name: f.name, n: f.n, solid: f.solid }))]} />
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
                  <span aria-hidden className="tpl-media-art"><TemplatePhoto label={c.label} sizes="(max-width: 640px) 50vw, 280px" priority={i < 8}
                    fallback={s ? <StarterArt label={c.label} hue={s.hue} /> : <TemplateScene kind={c.scene} solid={c.field.solid} deep={c.field.deep} fit="xMaxYMid slice" />} /></span>
                  <Glass title={c.title} meta={meta} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-[14px] text-ink-2 py-10 text-center">{q ? <>No template fits &ldquo;{q}&rdquo; yet.</> : "No template in these categories yet."} <Link href="/studio?new=1" className="font-semibold text-ink underline">Ask the Studio instead</Link>; it cuts any goal.</p>
      )}
      {detail && (
        <dialog ref={dialog} aria-label={detail.card.title} className="tpl-modal" onClose={() => setDetail(null)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
          <div className="tpl-sheet !pt-0">
            <span /><span />
            <StarterDetail card={detail.card} hue={detail.hue} price={price} disabled={!!why || !!busy} why={why} onBack={() => dialog.current?.close()} onStart={() => { const asks = templates.find((t) => t.label === detail.card.label); if (asks?.questions.length) { dialog.current?.close(); setFlow(asks); } else void start(detail.card.title, detail.card.label); }} />
          </div>
        </dialog>
      )}
      {flow && <TemplateFlow key={flow.label} card={flow} price={price} ai={ai} why={why} onClose={() => setFlow(null)} onBuild={(req) => void start(flow.title, flow.label, req)} />}
      {/* opening a template as a project: the wait as a card in the middle of the screen, the page left as it is under it, never whited out
          and no pulsing dot (client call 2026-11-26, 26:17; user 2026-11-27) */}
      {busy && <div className="fixed inset-0 z-50 grid place-items-center p-4 pointer-events-none"><div className="arrive pointer-events-auto rounded-[24px] border border-line bg-surface px-10 py-8 shadow-[var(--lift-2)]"><WaitStage line={busy} /></div></div>}
    </section>
  );
}
