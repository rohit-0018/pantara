"use client";
// Files attached to one Studio message (client call 2026-11-07, 01:45): a paperclip beside the microphone, the files as chips above the
// box, each removable. They go to the model with that message and are kept, sealed, with the conversation (core/documents, design/31 G4).
// A large PDF goes as its text, pulled out here (pdf-text.ts), and a long text is read by the model in parts (core/doc-parts).
import { useRef } from "react";
import { DOC_ACCEPT, DOC_KINDS, DOC_LIMITS, IMAGE_EXT, docName } from "@/core/documents";
import { INLINE_CHARS, partsOf } from "@/core/doc-parts";
import { asText, pageGuess, pdfText } from "./pdf-text";
import "./attach.css";

export type Picked = { name: string; bytes: number; data: string; /** an image's data URL, for its chip */ thumb?: string; /** what the chip says besides its size: "text of 240 pages", "84 parts" */ note?: string };

const b64 = (text: string) => { const u = new TextEncoder().encode(text); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const partsNote = (text: string) => (text.length > INLINE_CHARS ? `${partsOf(text).length} parts` : undefined);

const MB = (n: number) => (n < 1_000_000 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${Math.round(n / 100_000) / 10} MB`);
const OK = /\.(pdf|txt|md|csv|png|jpe?g|webp|gif)$/i;

function dataUrl(f: File): Promise<string> {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsDataURL(f); });
}

/** Reads the chosen files against the same limits the server holds; a file over one is refused in a sentence, the rest are kept. */
export async function pickFiles(list: FileList, had: Picked[], onStatus?: (s: string | null) => void): Promise<{ files: Picked[]; error: string | null }> {
  const files = [...had]; let error: string | null = null;
  for (const f of Array.from(list)) {
    const name = docName(f.name);
    if (files.length >= DOC_LIMITS.files) { error = `Attach at most ${DOC_LIMITS.files} files to one message.`; break; }
    if (!OK.test(name)) { error = `${name}: attach ${DOC_KINDS}.`; continue; }
    if (IMAGE_EXT.test(name) && f.size > DOC_LIMITS.imageBytes) { error = `${name} is ${MB(f.size)}; an image can be at most ${MB(DOC_LIMITS.imageBytes)}.`; continue; }
    if (/\.pdf$/i.test(name)) { // a PDF too large or too long to send as a file goes as its text, read in the browser
      const raw = new Uint8Array(await f.arrayBuffer());
      if (asText(f.size, pageGuess(raw), DOC_LIMITS.fileBytes)) {
        if (f.size > 60_000_000) { error = `${name} is ${MB(f.size)}; a PDF can be at most 60 MB.`; continue; }
        try {
          onStatus?.(`Reading ${name}…`);
          const t = await pdfText(f, (done, of) => onStatus?.(`Reading ${name}: page ${done} of ${of}`));
          if (t.empty > t.pages * 0.6) { error = `${name} is mostly scanned pictures with no text to read; send it under ${MB(DOC_LIMITS.fileBytes)} and 90 pages, or as fewer pages.`; continue; }
          if (t.text.length > DOC_LIMITS.textChars) { error = `${name} has more text than one message reads (${DOC_LIMITS.textChars.toLocaleString("en-GB")} characters); send part of it.`; continue; }
          const text = `${name}, its text read from ${t.pages} pages (pictures and layout left out)\n\n${t.text}`;
          const data = b64(text);
          files.push({ name: `${name.replace(/\.pdf$/i, "")}.pdf.txt`, bytes: Math.ceil((data.length * 3) / 4), data, note: `text of ${t.pages} pages${partsNote(text) ? ` · ${partsNote(text)}` : ""}` });
        } catch { error = `${name} could not be read as a PDF.`; } finally { onStatus?.(null); }
        continue;
      }
    }
    if (f.size > DOC_LIMITS.fileBytes) { error = `${name} is ${MB(f.size)}; a file can be at most ${MB(DOC_LIMITS.fileBytes)}.`; continue; }
    if (files.reduce((t, x) => t + x.bytes, 0) + f.size > DOC_LIMITS.totalBytes) { error = `The files come to more than ${MB(DOC_LIMITS.totalBytes)}; send fewer at once.`; continue; }
    if (files.some((x) => x.name === name && x.bytes === f.size)) continue;
    try {
      const url = await dataUrl(f);
      const note = /\.(txt|md|csv)$/i.test(name) && f.size > INLINE_CHARS ? partsNote(await f.text()) : undefined;
      files.push({ name, bytes: f.size, data: url.replace(/^data:[^,]*,/, ""), ...(note && { note }), ...(IMAGE_EXT.test(name) && /^data:image\/(png|jpeg|webp|gif);base64,/.test(url) && { thumb: url }) });
    } catch { error = `${name} could not be read.`; }
  }
  return { files, error };
}

export function AttachButton({ disabled, onPick, cost }: { disabled?: boolean; onPick: (list: FileList) => void; /** credits a turn with files costs */ cost: number }) {
  const input = useRef<HTMLInputElement>(null);
  const label = `Attach a PDF, image or text file${cost ? ` (a message with files costs ${cost} credit${cost === 1 ? "" : "s"})` : ""}`;
  return (
    <>
      <input ref={input} type="file" accept={DOC_ACCEPT} multiple hidden onChange={(e) => { if (e.target.files?.length) onPick(e.target.files); e.target.value = ""; }} />
      <button type="button" disabled={disabled} onClick={() => input.current?.click()} aria-label={label} title={label}
        className="attach-btn shrink-0 w-9 h-9 rounded-full grid place-items-center text-ink-2 hover:text-ink hover:bg-sunk disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5 12.6 19.9a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.8-7.8" /></svg>
      </button>
    </>
  );
}

/** What happens to the files, said under their chips in the Studio: the model reads them once. */
export const ATTACH_NOTE = "Read by the AI model with this message and kept, sealed, with this conversation so later answers can read them again; never shown to anyone. A long file is read in parts.";

export function AttachedFiles({ files, error, onRemove, note = ATTACH_NOTE, status = null }: { files: Picked[]; error: string | null; onRemove: (i: number) => void; /** a file still being read */ status?: string | null;
  /** what happens to the files, said under them; the caller's own where they go somewhere else (null: nothing said) */ note?: React.ReactNode }) {
  if (!files.length && !error && !status) return null;
  return (
    <div className="grid gap-1.5">
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Attached files">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="inline-flex items-center gap-2 max-w-full rounded-full bg-sunk pl-3 pr-1 h-8 text-[12.5px]">
              {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of the picked image, never stored */}
              {f.thumb ? <img src={f.thumb} alt="" className="w-6 h-6 -ml-2 rounded-full object-cover" /> : <span aria-hidden className="text-[12px] font-semibold text-ink-3">{f.name.split(".").pop()}</span>}
              <span className="truncate max-w-[220px]">{f.name}</span><span className="text-ink-3">{f.note ? `${f.note} · ` : ""}{MB(f.bytes)}</span>
              <button type="button" onClick={() => onRemove(i)} aria-label={`Remove ${f.name}`} className="w-6 h-6 rounded-full grid place-items-center hover:bg-line text-ink-2">×</button>
            </li>
          ))}
        </ul>
      )}
      {files.length > 0 && note != null && note !== false && <p className="text-[11.5px] text-ink-3">{note}</p>}
      {status && <p role="status" className="text-[12px] text-ink-2">{status}</p>}
      {error && <p role="alert" className="text-[12px] font-semibold text-disputed-deep">{error}</p>}
    </div>
  );
}
