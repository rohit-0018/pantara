"use client";
// The native <select> stays the control (forms, reset, tests); our list opens in place of the OS one from the mouse or the keyboard,
// touch keeps the phone's picker (design/11).
import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { clsx } from "clsx";
import { inputClass } from "./field-class";
import { Icon } from "./icons";

type Opt = { label: string; disabled: boolean; hidden: boolean; group?: string };
type List = { opts: Opt[]; sel: number; at: number; byKey: boolean; q: string; name?: string; box: DOMRect; host: Element };

const GAP = 4, EDGE = 8, MAX_H = 360, MIN_H = 120, SEARCH_FROM = 10, SEARCH_W = 260, ZONE = 28, MAX_SPEED = 480;
const OPENERS = new Set(["ArrowDown", "ArrowUp", " ", "Enter", "F4"]);

const nameOf = (s: HTMLSelectElement) => s.getAttribute("aria-label")
  ?? Array.from(s.labels?.[0]?.childNodes ?? []).filter((n) => !n.contains(s)).map((n) => n.textContent).join(" ").trim();
const fold = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const printable = (e: React.KeyboardEvent) => e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey;

/** The ancestor a transform, filter or backdrop-filter makes the origin of position: fixed, measured from styles, never from the
 *  panel itself, so its own opening animation cannot skew the answer. */
export function fixedOrigin(node: HTMLElement): HTMLElement | null {
  for (let a = node.parentElement; a && a !== document.body; a = a.parentElement) {
    const c = getComputedStyle(a);
    if (c.transform !== "none" || c.filter !== "none" || c.backdropFilter !== "none" || c.perspective !== "none" || /paint|layout|strict|content/.test(c.contain) || /transform|filter/.test(c.willChange)) return a;
  }
  return null;
}

export function place(box: DOMRect, searchable: boolean): React.CSSProperties {
  const vw = window.innerWidth, vh = window.innerHeight;
  const below = vh - box.bottom - EDGE, above = box.top - EDGE;
  const up = below < 240 && above > below;
  const width = Math.min(Math.max(box.width, searchable ? SEARCH_W : 0), vw - 2 * EDGE);
  return {
    position: "fixed", left: Math.max(EDGE, Math.min(box.left, vw - width - EDGE)), minWidth: width, maxWidth: vw - 2 * EDGE,
    maxHeight: Math.max(MIN_H, Math.min(MAX_H, (up ? above : below) - GAP)),
    ...(up ? { bottom: vh - box.top + GAP } : { top: box.bottom + GAP }),
    ["--rise" as string]: up ? "6px" : "-6px", animationDuration: "140ms", // the snap token (design/11); .arrive's shorthand outranks a utility
  };
}


export function Select({ className, onPointerDown, onMouseDown, onKeyDown, onBlur, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  const el = useRef<HTMLSelectElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const listEl = useRef<HTMLUListElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const byMouse = useRef(false);
  const opened = useRef<DOMRect | null>(null);
  const drift = useRef({ speed: 0, frame: 0, x: 0, y: 0 });
  const [list, setList] = useState<List | null>(null);
  const isOpen = list !== null;
  const searchable = (list?.opts.length ?? 0) > SEARCH_FROM;
  const shown = list ? list.opts.flatMap((o, i) => (!o.hidden && (!list.q || fold(o.label).includes(fold(list.q))) ? [i] : [])) : [];
  const optId = (i: number) => `${id}-o${i}`;
  const active = list && shown.includes(list.at) ? optId(list.at) : undefined;

  const show = (s: HTMLSelectElement, q = "") => {
    if (s.matches(":disabled")) return;
    const opts = Array.from(s.options, (o) => ({ label: o.label, disabled: o.matches(":disabled"), hidden: o.hidden, group: o.parentElement instanceof HTMLOptGroupElement ? o.parentElement.label : undefined }));
    const sel = s.selectedIndex;
    const first = (from: number) => opts.findIndex((o, i) => i >= from && !o.disabled && !o.hidden && (!q || fold(o.label).includes(fold(q))));
    const at = q || sel < 0 || opts[sel]!.hidden ? Math.max(0, first(0)) : sel;
    // inside a modal (the joining wizard) the list belongs to it, or a screen reader treats it as hidden page behind
    const host = s.closest("dialog, [role=dialog], [aria-modal=true]") ?? document.body;
    setList({ opts, sel, at, byKey: !byMouse.current, q, name: nameOf(s) || undefined, box: (opened.current = s.getBoundingClientRect()), host });
  };

  const pick = (i: number) => {
    const s = el.current;
    setList(null);
    if (!s) return;
    s.focus();
    if (s.matches(":disabled") || s.selectedIndex === i || s.options[i]?.matches(":disabled")) return;
    s.selectedIndex = i;
    s.dispatchEvent(new Event("input", { bubbles: true }));
    s.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const close = () => { setList(null); el.current?.focus(); };

  // a mouse resting near the list's top or bottom edge scrolls it, faster nearer the edge, as a native menu does
  const stopDrift = () => { cancelAnimationFrame(drift.current.frame); drift.current = { ...drift.current, speed: 0, frame: 0 }; };
  const edge = (e: React.PointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== "mouse") return;
    const ul = e.currentTarget, r = ul.getBoundingClientRect();
    const below = r.bottom - e.clientY, above = e.clientY - r.top;
    const speed = below < ZONE ? ((ZONE - below) / ZONE) * MAX_SPEED : above < ZONE ? -((ZONE - above) / ZONE) * MAX_SPEED : 0; // px a second, so a 120 Hz screen is no faster
    if (!speed || ul.scrollHeight <= ul.clientHeight) { stopDrift(); return; }
    const was = drift.current.speed;
    drift.current = { ...drift.current, speed, x: e.clientX, y: e.clientY };
    if (was) return;
    let last = performance.now(), carry = 0;
    const tick = (now: number) => {
      const d = drift.current;
      if (!d.speed) return;
      carry += (d.speed * Math.min(now - last, 50)) / 1000; // whole pixels only: a slow drift of a fraction a frame would round to nothing
      last = now;
      const px = Math.trunc(carry);
      if (px) { ul.scrollTop += px; carry -= px; }
      // the list moves under a still mouse, which fires no pointer event: the highlight follows the option now under it
      const under = document.elementFromPoint(d.x, d.y)?.closest<HTMLElement>("[role=option]:not([aria-disabled])");
      const i = under ? Number(under.id.slice(under.id.lastIndexOf("-o") + 2)) : NaN;
      if (!Number.isNaN(i)) setList((l) => (l && l.at !== i ? { ...l, at: i, byKey: false } : l));
      d.frame = requestAnimationFrame(tick);
    };
    drift.current.frame = requestAnimationFrame(tick);
  };
  useEffect(() => { if (!isOpen) stopDrift(); return stopDrift; }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const away = (e: Event) => { const t = e.target as Node; if (t !== el.current && !panel.current?.contains(t)) setList(null); };
    // a scroll that leaves the select where it was (a smooth scroll's last frame, another box scrolling) keeps the list under it (design/11)
    const moved = (e: Event) => { const b = el.current?.getBoundingClientRect(), o = opened.current; if (!panel.current?.contains(e.target as Node) && (!b || !o || b.top !== o.top || b.left !== o.left)) setList(null); };
    const shut = () => setList(null);
    document.addEventListener("pointerdown", away, true);
    window.addEventListener("scroll", moved, true);
    window.addEventListener("resize", shut);
    return () => { document.removeEventListener("pointerdown", away, true); window.removeEventListener("scroll", moved, true); window.removeEventListener("resize", shut); };
  }, [isOpen]);

  // focus goes into the list, so a screen reader follows the highlight (aria-activedescendant) and typing reaches the search box
  useEffect(() => { if (isOpen) (searchable ? search.current : listEl.current)?.focus({ preventScroll: true }); }, [isOpen, searchable]);
  // only the list scrolls to keep the highlight in view; scrollIntoView would scroll the page or the wizard too, and that closes the list
  useEffect(() => {
    const ul = listEl.current, li = ul?.querySelector<HTMLElement>("[data-at]");
    if (!ul || !li || drift.current.speed) return;
    const top = li.offsetTop, bottom = top + li.offsetHeight;
    if (top < ul.scrollTop) ul.scrollTop = top;
    else if (bottom > ul.scrollTop + ul.clientHeight) ul.scrollTop = bottom - ul.clientHeight;
  }, [list?.at, list?.q, isOpen]);

  // a transformed or filtered ancestor (the wizard's blurred backdrop) moves the origin of position: fixed; put the panel where it was meant to be
  const openedAt = list?.box;
  useLayoutEffect(() => {
    const node = panel.current;
    if (!node || !openedAt) return;
    const fix = () => {
      const s = el.current;
      if (panel.current !== node || !s) return;
      const want = place(s.getBoundingClientRect(), searchable);
      node.style.left = `${want.left}px`;
      node.style.top = want.top === undefined ? "" : `${want.top}px`;
      node.style.bottom = want.bottom === undefined ? "" : `${want.bottom}px`;
      const cb = fixedOrigin(node);
      const r = cb?.getBoundingClientRect();
      node.style.translate = cb && r ? `${cb.scrollLeft - r.left - cb.clientLeft}px ${cb.scrollTop - r.top - cb.clientTop}px` : "";
    };
    // a wizard step slides its select in; the list is outside the slide, so it follows the select each frame until that settles
    const sliding = () => document.getAnimations().some((a) => a.playState === "running" && a.effect instanceof KeyframeEffect && a.effect.target instanceof Element && a.effect.target !== node && !!el.current && a.effect.target.contains(el.current));
    let frame = 0;
    const follow = () => { fix(); if (sliding()) frame = requestAnimationFrame(follow); };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [openedAt, searchable]); // the list closes on any scroll or resize, so the origin is measured as it opens

  const step = (d: 1 | -1, from?: number) => {
    if (!list) return;
    let k = (from ?? shown.indexOf(list.at)) + d;
    while (shown[k] !== undefined && list.opts[shown[k]!]!.disabled) k += d;
    if (shown[k] !== undefined) setList({ ...list, at: shown[k]!, byKey: true });
  };

  // typing on a short list moves the highlight to the next option starting with that letter, as the native list does; it never commits
  const typeTo = (ch: string) => {
    if (!list) return;
    const n = list.opts.length, c = fold(ch);
    for (let k = 1; k <= n; k++) {
      const i = (list.at + k) % n;
      if (!list.opts[i]!.disabled && !list.opts[i]!.hidden && fold(list.opts[i]!.label).startsWith(c)) { setList({ ...list, at: i, byKey: true }); return; }
    }
  };

  // the keys the open list answers, from the list or its search box; true when the key was the list's
  const nav = (e: React.KeyboardEvent, inSearch: boolean) => {
    if (!list) return false;
    const k = e.key;
    if (k === "Tab") { close(); return false; } // focus back on the select first, so Tab goes on from there, inside the page and the wizard
    if (k === "ArrowDown") step(1);
    else if (k === "ArrowUp") step(-1);
    else if ((k === "Home" || k === "PageUp") && !inSearch) step(1, -1);
    else if ((k === "End" || k === "PageDown") && !inSearch) step(-1, shown.length);
    else if (k === "Enter" || (k === " " && !inSearch)) { if (shown.includes(list.at)) pick(list.at); }
    else if (k === "Escape") close();
    else if (!inSearch && printable(e)) typeTo(e.key);
    else return false;
    return true;
  };

  const opener = (e: React.KeyboardEvent<HTMLSelectElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || list) return;
    const s = e.currentTarget;
    const many = s.options.length > SEARCH_FROM;
    if (OPENERS.has(e.key) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); show(s); }
    else if (many && printable(e)) { e.preventDefault(); show(s, e.key); } // a long list opens with what was typed in its search box
  };

  const query = (q: string) => {
    if (!list) return;
    const first = list.opts.findIndex((o) => !o.disabled && !o.hidden && fold(o.label).includes(fold(q)));
    setList({ ...list, q, at: first >= 0 ? first : list.at, byKey: true });
  };

  const leave = (e: React.FocusEvent) => { const t = e.relatedTarget as Node | null; if (t !== el.current && !panel.current?.contains(t)) setList(null); };

  return (
    <>
      <select
        {...p}
        ref={el}
        className={clsx(inputClass, "select", className)}
        aria-expanded={isOpen}
        aria-controls={isOpen ? `${id}-list` : undefined}
        onPointerDown={(e) => { byMouse.current = e.pointerType === "mouse"; onPointerDown?.(e); }}
        onMouseDown={(e) => {
          onMouseDown?.(e);
          if (!byMouse.current || e.button !== 0 || e.ctrlKey || e.defaultPrevented) return;
          e.preventDefault();
          e.currentTarget.focus();
          if (isOpen) setList(null); else show(e.currentTarget);
        }}
        onKeyDown={opener}
        onBlur={(e) => { leave(e); onBlur?.(e); }}
      />
      {list && createPortal(
        // events from the portal travel up the React tree; the select's parents (a form's onChange, the wizard's keys) must not hear the search box
        <div ref={panel} style={place(list.box, searchable)} onMouseDown={(e) => { if (e.target !== search.current) e.preventDefault(); }}
          onClick={(e) => e.stopPropagation()} onChange={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key !== "Tab") e.stopPropagation(); }}
          className="arrive z-[90] flex flex-col rounded-[14px] border border-[#9b929f] bg-surface text-ink">
          {searchable && (
            <div className="relative p-1.5 pb-0">
              <span aria-hidden className="absolute left-4 top-1/2 mt-[3px] -translate-y-1/2 text-ink-3"><Icon name="search" size={15} /></span>
              <input ref={search} type="search" role="combobox" aria-expanded aria-autocomplete="list" aria-controls={`${id}-list`} aria-activedescendant={active}
                value={list.q} onChange={(e) => query(e.target.value)} placeholder="Type to search" aria-label={`Search ${list.name ?? "the list"}`} autoComplete="off" spellCheck={false}
                onKeyDown={(e) => { if (nav(e, true)) e.preventDefault(); }} onBlur={leave}
                className="w-full h-9 rounded-[10px] bg-sunk pl-9 pr-3 text-[14px] text-ink placeholder:text-ink-3 focus:ring-2 focus:ring-brand [&::-webkit-search-cancel-button]:appearance-none" style={{ outline: "none" }} />
            </div>
          )}
          <ul ref={listEl} id={`${id}-list`} role="listbox" aria-label={list.name} tabIndex={-1} aria-activedescendant={searchable ? undefined : active}
            onKeyDown={(e) => { if (nav(e, false)) e.preventDefault(); }} onBlur={leave} onPointerMove={edge} onPointerLeave={stopDrift}
            className="relative min-h-0 overflow-auto overscroll-contain p-1.5" style={{ outline: "none" }}>
            {shown.map((i, k) => {
              const o = list.opts[i]!;
              const head = o.group !== undefined && o.group !== list.opts[shown[k - 1] ?? -1]?.group;
              const at = i === list.at && !o.disabled;
              return (
                <Fragment key={i}>
                  {head && <li role="presentation" className="px-3 pt-2.5 pb-1 text-[11px] uppercase tracking-[0.08em] font-semibold text-ink-3">{o.group}</li>}
                  <li
                    id={optId(i)}
                    role="option"
                    aria-selected={i === list.sel}
                    aria-disabled={o.disabled || undefined}
                    data-at={i === list.at ? "" : undefined}
                    onPointerMove={() => { if (!o.disabled && (i !== list.at || list.byKey)) setList({ ...list, at: i, byKey: false }); }}
                    onClick={() => { if (!o.disabled) pick(i); }}
                    className={clsx("flex items-center gap-3 rounded-[10px] px-3 py-2 text-[14px] leading-[1.3]", o.disabled ? "text-ink-3 cursor-not-allowed" : "cursor-pointer",
                      at && "bg-sunk forced-colors:outline-2 forced-colors:-outline-offset-2", at && list.byKey && "shadow-[inset_3px_0_0_var(--color-brand-ink)]" /* the keyboard's mark: a soft fill alone reads 1.15:1 (WCAG 2.4.7) */, i === list.sel && "font-semibold")}
                  >
                    <span className="flex-1">{o.label}</span>
                    {i === list.sel && <Icon name="check" size={14} className="text-brand-ink shrink-0" />}
                  </li>
                </Fragment>
              );
            })}
            {shown.length === 0 && <li role="presentation" aria-live="polite" className="px-3 py-2 text-[13.5px] text-ink-3">Nothing matches &ldquo;{list.q}&rdquo;</li>}
          </ul>
        </div>,
        list.host,
      )}
    </>
  );
}
