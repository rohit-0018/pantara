// Primitives on the design lock: rooms (40px), cards (20px), panels (14px), pills (9999px), no shadows.
import Link from "next/link";
import { clsx } from "clsx";
import { Children, cloneElement, isValidElement, useId } from "react";
import { inputClass } from "./field-class"; // a leaf, so Select reads it without importing prim back

type Tone = "paper" | "dark" | "brand" | "soft" | "sunk" | "deep";
const TONE: Record<Tone, string> = {
  paper: "bg-surface text-ink",
  dark: "bg-brand-deep text-oink",
  deep: "bg-brand-deep2 text-oink",
  brand: "bg-brand text-[#1b1420]",
  soft: "bg-brand-soft text-ink",
  sunk: "bg-sunk text-ink",
};

export function Room({ tone = "paper", className, children, as: Tag = "section", id }: { tone?: Tone; className?: string; children: React.ReactNode; as?: "section" | "div" | "article" | "header"; id?: string }) {
  return <Tag id={id} className={clsx("rounded-[40px] px-6 py-7 md:px-10 md:py-9", TONE[tone], className)}>{children}</Tag>;
}

export function Card({ className, children, tone = "paper", id }: { className?: string; children: React.ReactNode; tone?: Tone; id?: string }) {
  return <div id={id} className={clsx("rounded-[20px] p-5", TONE[tone], className)}>{children}</div>;
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={clsx("rounded-[14px] bg-sunk p-4", className)}>{children}</div>;
}

export function Display({ children, className, size = "display" }: { children: React.ReactNode; className?: string; size?: "hero" | "display" | "room" | "head" }) {
  const s = { hero: "text-[44px] md:text-[56px]", display: "text-[32px] md:text-[40px]", room: "text-[24px]", head: "text-[20px]" }[size];
  return <h1 className={clsx("font-display font-[800] leading-[0.92] tracking-[-0.035em]", s, className)}>{children}</h1>;
}

export function Lead({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={clsx("text-[15px] leading-[1.45] text-ink-2 max-w-[60ch]", className)}>{children}</p>;
}

export function Meta({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={clsx("text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3", className)}>{children}</p>;
}

export function Mono({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={clsx("font-mono text-[12.5px]", className)}>{children}</span>;
}

type BtnProps = { tone?: "brand" | "dark" | "quiet" | "line" | "danger"; size?: "md" | "sm" | "lg"; className?: string; children: React.ReactNode };
const BTN: Record<NonNullable<BtnProps["tone"]>, string> = {
  brand: "bg-brand text-[#1b1420] hover:bg-brand-lo", // ink on persimmon reads at 6:1; white read at 3.2:1 (design/11 amended) — the literal, because the night room flips --color-ink to white
  dark: "btn-dark bg-brand-deep text-oink hover:bg-brand-deep2",
  // quiet and line light up in the brand's own tint (2026-10-28): a hover that reads as the house colour, not a shade of grey
  quiet: "bg-sunk text-ink hover:bg-[color:var(--tint-brand)]",
  line: "outline outline-1 -outline-offset-1 outline-line text-ink hover:bg-[color:var(--tint-brand)]",
  danger: "bg-disputed-deep text-paper hover:bg-disputed-deep/90", // the deep and the paper turn over together at night, so the words stay read on it
};
const btnClass = (p: BtnProps) => clsx("btn-depth inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors disabled:opacity-50 aria-disabled:opacity-50 aria-busy:cursor-progress", p.size === "sm" ? "px-3.5 py-1.5 text-[13px]" : p.size === "lg" ? "h-12 px-[26px] text-[15px]" : "px-5 py-2.5 text-[14px]", BTN[p.tone ?? "brand"], p.className);

export function Button(p: BtnProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { tone, size, className, children, ...rest } = p;
  return <button {...rest} className={btnClass({ tone, size, className, children })}>{children}</button>;
}

/** `file`: the href answers with a download (PDF, CSV), so a plain anchor: the client router would fetch it as a page first and can swallow the click. */
export function ButtonLink(p: BtnProps & { href: string; file?: boolean; scroll?: boolean; /** a plain anchor: a #hash the browser itself must follow, so CSS :target sees it (the router's pushState does not set it) */ plain?: boolean }) {
  if (p.file) return <a href={p.href} download className={btnClass(p)}>{p.children}</a>;
  if (p.plain) return <a href={p.href} className={btnClass(p)}>{p.children}</a>;
  return <Link href={p.href} scroll={p.scroll} className={btnClass(p)}>{p.children}</Link>;
}

export function Pill({ children, hue, className }: { children: React.ReactNode; hue?: { room: string; deep: string }; className?: string }) {
  return <span className={clsx("inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold", !hue && "bg-sunk text-ink-2", className)} style={hue ? { background: hue.room, color: hue.deep } : undefined}>{children}</span>;
}

/** A field's one control, described by its note and marked invalid with an error. Always the keyed clone, note or not: the bare child had no
 *  key and the clone ".0", so an error coming or going remounted the input and took the caret with it (2026-11-23). */
export function described(children: React.ReactNode, note: string | undefined, invalid: boolean): React.ReactNode {
  const kids = Children.toArray(children);
  const only = kids.length === 1 && isValidElement<Record<string, unknown>>(kids[0]) ? kids[0] : null;
  if (!only) return children;
  return cloneElement(only, note ? { "aria-describedby": [only.props["aria-describedby"], note].filter(Boolean).join(" "), ...(invalid ? { "aria-invalid": true } : {}) } : {});
}

/** The hint and the error sit outside the <label>, so the field's name is the label alone; they reach the control as its description
 *  through aria-describedby, and an error marks it aria-invalid (25 X-4, X-13). The control is the one element child. */
export function Field({ label, hint, children, error, trail, plain }: { label: string; hint?: string; children: React.ReactNode; error?: string; /** the label in the body face, sentence case (user 2026-11-25) */ plain?: boolean; /** a control over the field's right edge, outside the label so it stays out of the field's name */ trail?: React.ReactNode }) {
  const id = useId(), hintId = `${id}-hint`, errId = `${id}-err`;
  const control = described(children, error ? errId : hint ? hintId : undefined, !!error);
  const box = (
    <label className="block">
      <span className={plain ? "block text-[13px] font-semibold text-ink-2 mb-1.5" : "block text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 mb-1.5"}>{label}</span>
      {control}
    </label>
  );
  return (
    <div>
      {trail ? <div className="relative">{box}<span className="absolute right-1.5 bottom-[3px]">{trail}</span></div> : box}
      {hint && !error && <span id={hintId} className="field-hint block text-[12.5px] text-ink-3 mt-1">{hint}</span>}
      {error && <span id={errId} className="block text-[12.5px] text-disputed-deep mt-1" role="alert">{error}</span>}
    </div>
  );
}

export { inputClass };

// A control outside <Field> must carry its own aria-label; a default here would override the Field label in the accessible name (WCAG 2.5.3).
export function Input(p: React.ComponentProps<"input">) { // ComponentProps carries ref (React 19 passes it as a prop)
  return <input {...p} className={clsx(inputClass, p.className)} />;
}
export function Textarea(p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={clsx(inputClass, "min-h-[120px]", p.className)} />;
}
export { Select } from "./Select";

export function Rule() { return <hr className="border-line my-5" />; }

/** A figure with its source named (SPEC §Every screen · 8). */
export function Figure({ value, label, n, thin, source }: { value: React.ReactNode; label: string; n?: number; thin?: boolean; source?: string }) {
  return (
    <div>
      <div className="font-display font-[800] text-[32px] leading-none tracking-[-0.03em]">{thin ? "—" : value}</div>
      <div className="text-[12.5px] text-ink-2 mt-1">{label}</div>
      <div className="text-[11.5px] text-ink-3">{thin ? "too few to say" : n !== undefined ? `from ${n} ${n === 1 ? (source ?? "rows").replace(/s$/, "") : source ?? "rows"}` : source}</div>
    </div>
  );
}

/** A demo row's mark, quiet: a fact about the row, not a warning (the loud amber pill sat on every Wire post and Race row). */
export function DemoMark() {
  return <span className="ml-1 inline-flex items-center align-middle whitespace-nowrap rounded-full border border-line text-ink-2 px-1.5 text-[10px] font-medium tracking-[0.02em] leading-[16px]" title="A sample row on this build, not counted in any figure">demo</span>;
}
