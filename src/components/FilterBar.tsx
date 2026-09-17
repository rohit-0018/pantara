"use client";
import * as React from "react";
import Link from "next/link";
import { Icon } from "./icons";

/* ONE ROW, NOT FIVE.

   Measured before it was changed: the Market put 38 controls in five labelled
   rows — Field 11, State 9, Paid in 8, Your rooms 6, Sort 4 — between the door
   and the first job. That is a control panel, and it is most of what "the
   market still looks like Bloomberg" means.

   Reference, image opened: Care.com (refero screen 3a058cb8, and the same shape
   across 32c8a987, 61c004ec, 55e76855, flow 12230). Its search results carry a
   SINGLE row:
     · a dark Filters (3) pill on the left, carrying the count of what is on;
     · each ACTIVE filter as its own dark pill with an × to clear it;
     · each INACTIVE filter as an outlined pill with a ▾ that opens a POPOVER
       holding only that filter's own options;
     · results immediately beneath, with no second row.
   Faire and fal put the same controls in a left sidebar; rejected, because the
   Market's door already owns the first screen and a sidebar would put the same
   38 controls back on the same page.

   ⛔ A closed popover is REMOVED from the DOM rather than hidden at opacity 0,
   because the at-rest gate is right to count a hidden control as content that
   cannot be read. */

export interface Opt { id: string; label: string; count?: number; hue?: string }
export interface Group {
  key: string;               /* the query parameter */
  label: string;             /* what the pill says when nothing is chosen */
  all: string;               /* what "no filter" is called */
  opts: Opt[];
  /** the value that means "not filtering", if it is not undefined */
  none?: string;
}

export function FilterBar({
  groups, active, hrefFor, sort, sortOpts, total,
}: {
  groups: Group[];
  active: Record<string, string | undefined>;
  /** the server builds every URL; this component only decides which one to show */
  hrefFor: Record<string, Record<string, string>>;
  sort: string;
  sortOpts: Opt[];
  total: number;
}) {
  const [open, setOpen] = React.useState<string | null>(null);
  const box = React.useRef<HTMLDivElement>(null);
  /* §11 · Escape returns focus to the control that opened the menu, which is
     the half of the contract that matters most: without it, closing a menu
     drops a keyboard user at the top of the document. */
  const triggers = React.useRef<Record<string, HTMLButtonElement | null>>({});
  /* ⛔ ROUND THREE §12 · THE BAR TOOK 17.5% OF THE PHONE VIEWPORT FOR 29 397
     PIXELS. At 390 it is 130px — four wrapped rows of the same 21 controls —
     inside a 148px sticky well, and it never collapses, so on a 29 000px page
     it costs a sixth of every screen. Against 6.2% at 1440.

     The filters you have SET stay visible, because they are the ones that
     change what you are reading and hiding them would hide the state of the
     page. The ones you have not set fold behind one control that says how many
     there are. Below 560 only; above it nothing moves, because there the bar
     costs a sixteenth of the screen and folding it would be a worse trade. */
  const [more, setMore] = React.useState(false);
  const shut = (k: string) => { setOpen(null); triggers.current[k]?.focus(); };

  React.useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const on = groups.filter((g) => active[g.key] && active[g.key] !== g.none);
  const off = groups.filter((g) => !active[g.key] || active[g.key] === g.none);
  const sortLabel = sortOpts.find((o) => o.id === sort)?.label ?? sortOpts[0].label;

  return (
    <div ref={box} className="fb" style={{ position: "relative", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>

      <span style={{
        display: "inline-flex", alignItems: "center", gap: 8, height: 38, padding: "0 15px",
        borderRadius: "var(--r-pill)", background: on.length ? "var(--color-ink)" : "var(--color-sunk)",
        color: on.length ? "var(--color-paper)" : "var(--color-ink-2)", fontSize: 13, fontWeight: 650,
      }}>
        <Icon name="filter" size={14} />
        Filters {on.length > 0 && <span className="fig">({on.length})</span>}
      </span>

      {/* what is on, each with a way off */}
      {on.map((g) => {
        const cur = g.opts.find((o) => o.id === active[g.key]);
        return (
          <Link key={g.key} href={hrefFor[g.key][g.none ?? "__clear"]} className="fb-on" style={{
            display: "inline-flex", alignItems: "center", gap: 9, height: 38, padding: "0 12px 0 14px",
            borderRadius: "var(--r-pill)", background: "var(--color-ink)", color: "var(--color-paper)",
            fontSize: 13, fontWeight: 650,
          }} aria-label={`Clear ${g.label}`}>
            {cur?.hue && <span aria-hidden style={{ width: 8, height: 8, borderRadius: 2, background: cur.hue }} />}
            {cur?.label ?? active[g.key]}
            <span aria-hidden style={{ fontSize: 15, lineHeight: 1, opacity: 0.7 }}>×</span>
          </Link>
        );
      })}

      {/* §12 · at 390 the unset filters fold behind one control */}
      <button type="button" className="fb-toggle" onClick={() => setMore((v) => !v)} aria-expanded={more}
        style={{
          display: "inline-flex", alignItems: "center", gap: 8, minHeight: 38, padding: "0 14px",
          borderRadius: "var(--r-pill)", background: "var(--color-sunk)", color: "var(--color-ink-2)",
          fontSize: 13, fontWeight: 600,
        }}>
        {more ? "Fewer filters" : "Filter"}
        <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{off.length}</span>
      </button>

      {/* what is off, each opening only its own options */}
      <span className="fb-more" data-open={more ? "true" : "false"}
        style={{ display: "contents" }}>
      {off.map((g) => (
        <span key={g.key} style={{ position: "relative", display: "inline-flex" }}>
          <button type="button" ref={(el) => { triggers.current[g.key] = el; }}
            onClick={() => setOpen(open === g.key ? null : g.key)}
            aria-expanded={open === g.key} aria-haspopup="menu"
            style={{
              display: "inline-flex", alignItems: "center", gap: 8, height: 38, padding: "0 14px",
              borderRadius: "var(--r-pill)", background: "transparent", color: "var(--color-ink-2)",
              border: "1px solid var(--color-line)", fontSize: 13, fontWeight: 600, cursor: "pointer",
            }}>
            {g.label}
            <span aria-hidden style={{ fontSize: 10, opacity: 0.65 }}>▾</span>
          </button>
          {open === g.key && (
            <Pop opts={g.opts} href={hrefFor[g.key]} onDone={() => setOpen(null)} onEscape={() => shut(g.key)} />
          )}
        </span>
      ))}
      </span>

      <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 10 }}>
        <span className="fig" style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>{total} jobs</span>
        <span style={{ position: "relative", display: "inline-flex" }}>
          <button type="button" ref={(el) => { triggers.current.sort = el; }}
            onClick={() => setOpen(open === "sort" ? null : "sort")}
            aria-expanded={open === "sort"} aria-haspopup="menu"
            style={{
              display: "inline-flex", alignItems: "center", gap: 8, height: 38, padding: "0 14px",
              borderRadius: "var(--r-pill)", background: "var(--color-sunk)", color: "var(--color-ink-2)",
              fontSize: 13, fontWeight: 600, cursor: "pointer",
            }}>
            {sortLabel}
            <span aria-hidden style={{ fontSize: 10, opacity: 0.65 }}>▾</span>
          </button>
          {open === "sort" && <Pop opts={sortOpts} href={hrefFor.sort} onDone={() => setOpen(null)} onEscape={() => shut("sort")} right />}
        </span>
      </span>
    </div>
  );
}

/* ⛔ ROUND THREE §11 · A `role="menu"` THAT IMPLEMENTED NONE OF THE CONTRACT.
   Reproduce, before: open Field and press ArrowDown — focus stays on the
   trigger. No arrow-key handler, no roving tabindex, no focus move on open, no
   focus return on close. Escape worked and the outside click worked, and that
   was all of it. A menu role that does not respond to arrow keys is WORSE than
   no role: a screen-reader user is told to expect navigation that is not there,
   and then it is not there.

   Either implement the contract or drop the claim. It is implemented: focus
   moves to the first item on open, Up and Down walk the list and wrap, Home and
   End jump the ends, a letter jumps to the next item starting with it, Escape
   returns focus to the trigger, and tabindex roves so the menu is one tab stop
   and not thirteen.

   ⛔ AND THE THIRTEEN-ITEM FIELD POPOVER SCROLLED WITH NO AFFORDANCE —
   scrollHeight 466 against clientHeight 320. The bar is drawn now, thin, in the
   line ramp, the same correction the Wire's flank took. */
function Pop({ opts, href, onDone, right, onEscape }: { opts: Opt[]; href: Record<string, string>; onDone: () => void; right?: boolean; onEscape?: () => void }) {
  const list = React.useRef<HTMLDivElement>(null);
  const [at, setAt] = React.useState(0);

  React.useEffect(() => {
    list.current?.querySelector<HTMLElement>("[role='menuitem']")?.focus();
  }, []);

  const move = (next: number) => {
    const items = [...(list.current?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])];
    if (!items.length) return;
    const i = ((next % items.length) + items.length) % items.length;
    setAt(i);
    items[i].focus();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(at + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(at - 1); }
    else if (e.key === "Home") { e.preventDefault(); move(0); }
    else if (e.key === "End") { e.preventDefault(); move(opts.length - 1); }
    else if (e.key === "Escape") { e.preventDefault(); onEscape?.(); }
    else if (/^[a-z0-9]$/i.test(e.key)) {
      const k = e.key.toLowerCase();
      const after = opts.findIndex((o, i) => i > at && o.label.toLowerCase().startsWith(k));
      const wrap = opts.findIndex((o) => o.label.toLowerCase().startsWith(k));
      const hit = after >= 0 ? after : wrap;
      if (hit >= 0) { e.preventDefault(); move(hit); }
    }
  };

  return (
    <div ref={list} className="fb-pop" role="menu" onKeyDown={onKey} style={{
      position: "absolute", top: 44, [right ? "right" : "left"]: 0, zIndex: 40,
      minWidth: 222, maxHeight: 320, overflowY: "auto",
      background: "var(--color-surface)", borderRadius: "var(--r-sm)",
      boxShadow: "0 18px 44px rgba(20,16,32,.16), 0 2px 8px rgba(20,16,32,.08)",
      padding: 6, display: "grid", gap: 1,
    }}>
      {opts.map((o, i) => (
        <Link key={o.id} href={href[o.id]} onClick={onDone} role="menuitem" tabIndex={i === at ? 0 : -1} className="fb-opt" style={{
          display: "flex", alignItems: "center", gap: 9, minHeight: 34, padding: "0 10px",
          borderRadius: "var(--r-xs)", fontSize: 13, fontWeight: 550, color: "var(--color-ink)",
        }}>
          {o.hue && <span aria-hidden style={{ width: 8, height: 8, borderRadius: 2, background: o.hue, flex: "0 0 auto" }} />}
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{o.label}</span>
          {o.count !== undefined && <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{o.count}</span>}
        </Link>
      ))}
    </div>
  );
}
