"use client";
// The composer's attachment as X draws it (user 2026-11-27: "when an attachment is uploaded it's bad"): the round paperclip at the left,
// and the file picked shown inside the message pill, over the words: a picture as its own thumbnail, a PDF as a file tile, each with its
// name, size and a × that takes it off before anything is sent. Two grid items of the composer's form (Composer.tsx places them).
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/ui/icons";

const size = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

export function AttachField({ name, accept, label }: { name: string; accept: string; /** what the button is called, and its hover */ label: string }) {
  const el = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const url = useMemo(() => (file && file.type.startsWith("image/") ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  // the form clears after a message is sent: the file goes with it
  useEffect(() => {
    const form = el.current?.form;
    if (!form) return;
    const reset = () => { setFile(null); form.removeAttribute("data-file"); };
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, []);
  // the form says whether it holds a file, so Send shows with no words (AskPantara reads it)
  const pick = (f: File | null, form: HTMLFormElement | null | undefined) => { setFile(f); form?.toggleAttribute("data-file", !!f); };
  const clear = () => { if (el.current) el.current.value = ""; pick(null, el.current?.form); el.current?.focus(); };

  return (
    <>
      {/* a + inside the pill's left end, as Google's box has it */}
      <label title={label} className="col-start-1 row-start-2 self-end relative z-[1] mb-1 ml-1 grid place-items-center size-10 shrink-0 rounded-full text-ink cursor-pointer transition-colors hover:bg-line has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink motion-reduce:transition-none">
        <input ref={el} type="file" name={name} accept={accept} aria-label={label} className="absolute inset-0 size-full cursor-pointer opacity-0" onChange={(e) => pick(e.target.files?.[0] ?? null, e.target.form)} />
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
      </label>
      {file && (
        // a span, not a div: the composer's form flattens its direct divs ([&>div]:contents), which would drop this one's place in the grid
        <span className="arrive block col-start-1 col-end-5 row-start-1 relative z-[1] px-2.5 pt-2.5" style={{ "--rise": "4px" } as React.CSSProperties}>
          <span className="inline-flex items-center gap-3 max-w-full rounded-[16px] bg-surface p-1.5 pr-2 shadow-[inset_0_0_0_1px_var(--color-line)]">
            {url
              // eslint-disable-next-line @next/next/no-img-element -- a local preview of the file picked, never uploaded until sent
              ? <img src={url} alt="" className="size-14 shrink-0 rounded-[12px] object-cover bg-sunk" />
              : <span aria-hidden className="grid place-items-center size-14 shrink-0 rounded-[12px] bg-brand-soft text-brand-ink text-[11px] font-bold">{file.name.split(".").pop()?.toUpperCase().slice(0, 4) || "FILE"}</span>}
            <span className="grid min-w-0 leading-tight">
              <span className="truncate text-[13.5px] font-semibold text-ink">{file.name}</span>
              <span className="text-[12px] text-ink-3">{size(file.size)} · goes with your message</span>
            </span>
            <button type="button" onClick={clear} aria-label={`Remove ${file.name}`} className="shrink-0 grid place-items-center size-8 rounded-full text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"><Icon name="x" size={14} /></button>
          </span>
        </span>
      )}
    </>
  );
}
