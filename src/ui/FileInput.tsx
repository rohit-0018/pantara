"use client";
// A file picked by mistake can be taken off before anything is sent: the browser's own input only lets you pick another.
import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { inputClass } from "./field-class";
import { Icon } from "./icons";

const size = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

/** `boxed`: drawn inside a field's box, as the joining wizard's CV field always was. */
export function FileInput({ className, onChange, boxed, ...p }: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & { boxed?: boolean }) {
  const el = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    const form = el.current?.form;
    if (!form) return;
    const reset = () => setFile(null);
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, []);

  // the field's name is its label's own words: inside the label, the pill's "Remove …" button would join it
  useEffect(() => {
    const i = el.current, label = i?.labels?.[0];
    if (!i || !label || p["aria-label"]) return;
    const own = Array.from(label.childNodes).filter((n) => !n.contains(i)).map((n) => n.textContent).join(" ").trim();
    if (own) i.setAttribute("aria-label", own);
  }, [p]);

  const clear = () => {
    if (el.current) el.current.value = "";
    setFile(null);
    el.current?.focus();
  };

  return (
    <span className={clsx("relative flex flex-wrap items-center gap-2.5 min-w-0 text-[13px]", boxed && clsx(inputClass, "focus-within:border-ink"), className)}>
      {/* the native input lies over the whole field, transparent, under all but the ×: a click or a dropped file reaches it as before */}
      <input {...p} ref={el} type="file" className="peer absolute inset-0 size-full cursor-pointer opacity-0" onChange={(e) => { setFile(e.target.files?.[0] ?? null); onChange?.(e); }} />
      <span aria-hidden className="rounded-full bg-sunk px-4 py-2 font-semibold text-ink peer-hover:bg-line peer-focus-visible:outline-3 peer-focus-visible:outline-brand peer-focus-visible:outline-offset-2">Choose File</span>
      {file ? (
        <span className={clsx("pointer-events-none relative z-10 inline-flex items-center gap-1 h-8 pl-3 pr-1 rounded-full text-ink max-w-full min-w-0", boxed ? "bg-sunk" : "bg-surface border border-line")}>
          <span aria-hidden className="truncate">{file.name}</span>
          <span aria-hidden className="text-ink-3 shrink-0">· {size(file.size)}</span>
          <button type="button" onClick={clear} aria-label={`Remove ${file.name}`} className="pointer-events-auto grid place-items-center size-6 shrink-0 rounded-full hover:bg-line text-ink-2"><Icon name="x" size={12} /></button>
        </span>
      ) : <span aria-hidden className="text-ink-2">No file chosen</span>}
    </span>
  );
}
