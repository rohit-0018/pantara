"use client";
// The Studio's Templates entry (client call 2026-11-13). It opens a window over the Studio (user 2026-11-24: "templates only appear when the
// Templates button is clicked, as a modal", "like Higgsfield", "add search for categories"): one search over names and fields, the starter
// businesses and the platform templates as picture cards, the templates filtered by field. A starter card starts the conversation from its
// template exactly as picking a trade does (the turn route's `template`); a platform template opens its guided questions (TemplateFlow).
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { StarterCard } from "../starters";
import type { TemplateCard } from "@/modules/studio/ui/templates/shape";
import { TemplateScene } from "@/modules/studio/ui/templates/TemplateScene";
import { TemplateFlow } from "@/modules/studio/ui/templates/TemplateFlow";
import { priceWords } from "@/modules/studio/ui/templates/TemplateCardView";
import { Icon } from "@/ui/icons";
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

type Props = {
  cards: StarterCard[]; disabled?: boolean; onPick: (card: StarterCard) => void;
  /** the platform templates (Kirill 2026-11-22), each with its guided questions */ templates?: TemplateCard[];
  /** credits a template build takes */ price?: number; /** a model cuts here */ ai?: boolean; /** why this member cannot build, or null */ why?: string | null;
  onBuild?: (brief: string, label: string) => void;
};

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]/g, "");

export function TemplateCards({ cards, disabled, onPick, templates = [], price = 0, ai = false, why = null, onBuild }: Props) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false); // the nudge stops once pressed
  const [q, setQ] = useState("");
  const [field, setField] = useState<string | null>(null);
  const [flow, setFlow] = useState<TemplateCard | null>(null);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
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
  if (!total) return null;
  const close = () => dialog.current?.close();
  const chip = (on: boolean) => `tap-44 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-200 motion-reduce:transition-none ${on ? "border-brand bg-brand text-[#1b1420]" : "border-line bg-surface text-ink-2 hover:bg-[color-mix(in_srgb,var(--color-brand)_18%,var(--color-surface))] hover:text-ink"}`;
  return (
    <section aria-label="Templates" className="grid justify-items-center">
      <button ref={button} type="button" aria-haspopup="dialog" aria-controls={id} disabled={disabled} onClick={() => { setOpen(true); setSeen(true); }}
        className={`tpl-cta${seen ? "" : " tpl-nudge"}`}>
        <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="9" width="18" height="11" rx="2.5" /><path d="M7.5 9V6.5M12 9V6.5M16.5 9V6.5" /></svg>
        Templates<span className="tpl-count" aria-hidden>{total}</span>
        <span className="sr-only">, {total} ready-made plans</span>
      </button>
      {open && (
        <dialog ref={dialog} id={id} aria-labelledby={`${id}-h`} className="tpl-modal" onClose={() => { setOpen(false); setQ(""); setField(null); button.current?.focus(); }}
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
            {fields.length > 1 && (
              <div role="group" aria-label="Filter by category" className="tpl-chips flex gap-1.5 overflow-x-auto overscroll-x-contain pb-1">
                <button type="button" aria-pressed={!field} onClick={() => setField(null)} className={chip(!field)}>All</button>
                {fields.map((f) => (
                  <button key={f.id} type="button" aria-pressed={field === f.id} onClick={() => setField(field === f.id ? null : f.id)} className={chip(field === f.id)}>
                    <span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px]" style={{ background: f.solid }} />{f.name}<span className="text-[11px] opacity-70 tabular-nums">{f.n}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="tpl-scroll">
              {starters.length > 0 && (
                <section aria-label="Start a business" className="grid gap-3">
                  <h3 className="text-[12px] uppercase tracking-[0.12em] font-semibold text-ink-3">Start a business</h3>
                  <ul className="tpl-grid">
                    {starters.map((c, i) => {
                      const h = HUES[i % HUES.length]!, key = c.label.replace(/^starter-/, "");
                      return (
                        <li key={c.label} className="tpl-media-wrap" style={{ "--i": i, "--h": `var(--color-d-${h})`, "--h-deep": `var(--color-d-${h}-deep)` } as React.CSSProperties}>
                          <button type="button" disabled={disabled} onClick={() => { close(); onPick(c); }} className="tpl-media" aria-label={`Start new project: ${c.title}. ${c.jobs} jobs${c.ai ? `, ${c.ai} Pantara AI can make` : ""}`}>
                            <span aria-hidden className="tpl-media-art tpl-media-line"><svg viewBox="0 0 96 68" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">{ART[key] ?? FALLBACK}</svg></span>
                            <span className="tpl-media-text">
                              <span className="tpl-media-title">{c.title}</span>
                              <span className="tpl-media-meta">{c.jobs} jobs{c.ai > 0 ? ` · ${c.ai} by Pantara AI` : ""}</span>
                            </span>
                            <span aria-hidden className="tpl-media-go">Start<Icon name="arrow" size={13} /></span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
              {shown.length > 0 && (
                <section aria-label="Templates by field" className="grid gap-3">
                  <h3 className="text-[12px] uppercase tracking-[0.12em] font-semibold text-ink-3">{field ? fields.find((f) => f.id === field)?.name : "By field"}</h3>
                  <ul className="tpl-grid">
                    {shown.map((c, i) => (
                      <li key={c.label} className="tpl-media-wrap" style={{ "--i": i, "--h": c.field.solid, "--h-deep": c.field.deep } as React.CSSProperties}>
                        <button type="button" onClick={() => setFlow(c)} className="tpl-media" aria-label={`${c.title}, ${c.field.name}. Cost ${c.cost.say}, ${c.weeks.say}. Open its questions`}>
                          <span aria-hidden className="tpl-media-art"><TemplateScene kind={c.scene} solid={c.field.solid} deep={c.field.deep} /></span>
                          <span className="tpl-media-text">
                            <span className="tpl-media-kicker">{c.field.name}</span>
                            <span className="tpl-media-title">{c.title}</span>
                            <span className="tpl-media-meta">{c.cost.say} · {c.weeks.say} · {priceWords(price)}</span>
                          </span>
                          <span aria-hidden className="tpl-media-go">Use<Icon name="arrow" size={13} /></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {starters.length === 0 && shown.length === 0 && <p className="text-[14px] text-ink-2 py-10 text-center">Nothing matches &ldquo;{q}&rdquo;. Try a business, like café, or a field, like Design.</p>}
            </div>
          </div>
        </dialog>
      )}
      {flow && <TemplateFlow key={flow.label} card={flow} price={price} ai={ai} why={why} onClose={() => setFlow(null)} onBuild={(brief) => { const label = flow.label; setFlow(null); close(); onBuild?.(brief, label); }} />}
    </section>
  );
}
