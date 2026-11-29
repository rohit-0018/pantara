"use client";
// One message box for every place the member writes to the Studio or Pantara AI (user 2026-11-24: "why is there ui ux difference between each
// chat box; the mic button should be there"; 2026-11-28: the project's box "is not the standard input we use consistently"): the Studio
// composer's own box, one line that grows with the words, the mic where the browser can listen, and the Studio's square send, clear until
// there is something to send. Enter sends, Shift+Enter breaks the line. What sits on its left (a note, a price) is the caller's.
import { useEffect, useId, useState } from "react";
import { Icon } from "@/ui/icons";
import { DictateButton } from "./DictateButton";
import { useDictation } from "./useDictation";
import { AttachButton, AttachedFiles, pickFiles, type Picked } from "./Attach";

/** A message box sized to its words, or while it is empty to its placeholder (a narrow column wraps it), up to 220px: the one line that
 *  grows, in the Studio's composer and here alike. The placeholder is measured by lending it to the box for a moment; no input event
 *  fires, so React's value stays as it was. */
export function fitBox(b: HTMLTextAreaElement) {
  b.style.height = "auto";
  let h = b.scrollHeight;
  if (!b.value && b.placeholder) { b.value = b.placeholder; h = b.scrollHeight; b.value = ""; }
  b.style.height = `${Math.min(h, 220)}px`;
}

export function ChatBox({ value, onChange, onSend, placeholder, label, left, disabled = false, busy = false, rows = 1, maxLength = 4000, sendLabel = "Send", serverDictation = false, min = 2, autoFocus, boxRef, attach, attachNote }: {
  value: string; onChange: (v: string) => void; onSend: (files: Picked[]) => void; placeholder: string; /** what a screen reader calls the box */ label: string;
  /** under the words, at the left: a note, a price, a model */ left?: React.ReactNode; disabled?: boolean; /** the send shows it is working */ busy?: boolean;
  rows?: number; maxLength?: number; sendLabel?: string; /** a server takes the recording where the browser cannot listen */ serverDictation?: boolean; /** characters before it can send */ min?: number; autoFocus?: boolean;
  /** the caller's handle on the words, to focus them */ boxRef?: React.Ref<HTMLTextAreaElement>;
  /** the paperclip, the same as the Studio's (Attach.tsx); `cost` is what a message with files costs. The files go with `onSend`. */ attach?: { cost: number };
  /** what is said under attached files, where they do not go to the AI model the way the Studio's do (a made piece's change, studio/ui/AiChange);
   *  left out, the Studio's own note (Attach.tsx ATTACH_NOTE); null says nothing */ attachNote?: React.ReactNode;
}) {
  const id = useId();
  const dict = useDictation(onChange, serverDictation);
  const [files, setFiles] = useState<Picked[]>([]);
  const [fileErr, setFileErr] = useState<string | null>(null);
  const [fileStatus, setFileStatus] = useState<string | null>(null); // a large PDF being read in the browser (pdf-text.ts)
  const can = !disabled && !busy && value.trim().length >= min;
  const send = () => { if (!can) return; dict.cut(); onSend(files); setFiles([]); setFileErr(null); };
  useEffect(() => { const b = document.getElementById(id); if (b instanceof HTMLTextAreaElement) fitBox(b); }, [value, placeholder, id]);
  return (
    <form className="composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <div className="relative rounded-[22px] bg-surface px-4 pt-3 pb-2.5 grid gap-2">
        {attach && <AttachedFiles files={files} error={fileErr} status={fileStatus} onRemove={(i) => setFiles((f) => f.filter((_, j) => j !== i))} note={attachNote} />}
        <label htmlFor={id} className="sr-only">{label}</label>
        <textarea id={id} ref={boxRef} value={value} rows={rows} maxLength={maxLength} disabled={disabled} autoFocus={autoFocus}
          onChange={(e) => { dict.cut(); onChange(e.target.value); }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
          placeholder={placeholder} style={{ outline: "none" }} /* the box around it shows focus */
          className="w-full resize-none bg-transparent text-[15px] leading-[1.5] text-ink outline-none focus-visible:outline-none placeholder:text-ink-3 min-h-[26px]" />
        <div className="flex items-center justify-between gap-3">
          <div className={`min-w-0 text-[12px] text-ink-3 ${typeof left === "string" ? "truncate" : ""}`}>{left}</div>
          <div className="flex items-center gap-2 shrink-0">
            {attach && <AttachButton disabled={disabled || busy} cost={attach.cost} onPick={async (list) => { const r = await pickFiles(list, files, setFileStatus); setFiles(r.files); setFileErr(r.error); }} />}
            {dict.supported && <DictateButton listening={dict.listening} busy={dict.transcribing} error={dict.error} disabled={disabled} onToggle={() => dict.toggle(value)} />}
            {/* the Studio's send exactly (StudioChat): a plain square, clear while there is nothing to send, the arrow sliding on hover and focus */}
            <button type="submit" disabled={!can} aria-label={sendLabel} aria-busy={busy || undefined}
              className="group shrink-0 w-9 h-9 rounded-[12px] grid place-items-center bg-brand text-[#1b1420] cursor-pointer transition-colors duration-200 hover:bg-brand-lo active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none disabled:bg-transparent disabled:text-ink-3 disabled:active:scale-100 disabled:cursor-not-allowed">
              {busy ? <span aria-hidden className="size-3.5 rounded-full border-2 border-current border-t-transparent animate-spin motion-reduce:animate-none" />
                : <Icon name="arrow" size={17} className="transition-transform duration-300 ease-[cubic-bezier(.16,1,.3,1)] motion-safe:group-enabled:group-hover:translate-x-[3px] motion-safe:group-focus-visible:translate-x-[3px] motion-reduce:transition-none" />}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
