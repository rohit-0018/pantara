"use client";
// Voice in the inbox's composer, as the Studio's box has it (user 2026-11-27: "voice, send button and then AI mode"): the round mic inside
// the pill, before Pantara AI (or Send), there whether or not anything is written; what is said is written into the box, where it can be read and changed before it goes. The browser's own speech
// service; where the browser has none, no mic shows.
import { useDictation } from "@/modules/agent/ui/useDictation";
import { Icon } from "@/ui/icons";
import { useRef } from "react";

export function ComposerVoice() {
  const el = useRef<HTMLButtonElement>(null);
  const box = () => el.current?.form?.querySelector<HTMLTextAreaElement>('textarea[name="body"]') ?? null;
  const dict = useDictation((t) => { const b = box(); if (!b) return; b.value = t; b.dispatchEvent(new Event("input", { bubbles: true })); });
  if (!dict.supported) return null;
  return (
    <>
      <span className="sr-only" role="status" aria-live="polite">{dict.listening ? "Listening" : dict.transcribing ? "Transcribing" : ""}</span>
      <button ref={el} type="button" onClick={() => dict.toggle(box()?.value ?? "")} aria-pressed={dict.listening} aria-label={dict.listening ? "Stop dictation" : "Speak a message"} title={dict.error ?? (dict.listening ? "Stop" : "Speak a message")}
        className={`col-start-3 row-start-2 self-end relative z-[1] mb-1 grid place-items-center size-10 rounded-full transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-ink ${dict.listening ? "dictate-on bg-brand text-[#1b1420]" : "text-ink hover:bg-line"}`}>
        <Icon name="mic" size={20} />
      </button>
    </>
  );
}
