"use client";
// Pantara AI in the composer, as Google's "AI Mode" (Kirill 2026-11-27: "a Pantara AI icon in the chat like Gemini on Google"; user:
// "AI mode like this"): a persimmon pill at the box's right end, the mark on a white disc and its name. Once something is written (or a
// file picked) the pill draws itself in to a round button and Send, drawn over it, fades up with its arrow (user 2026-11-27: "Pantara AI
// just becomes the send button, in a smooth animation"; the morph is in thread-depth.css); emptied, it opens out again. Pressed, the box
// is in AI mode until pressed again: the pill turns to ink with a ×, the box asks "Ask Pantara AI", Send turns ink, and what is sent opens
// the assistant with the question instead of going to the room. A message typed as "@pantara …" does the same in either mode. The box
// clears after each question.
import { useEffect, useRef, useState } from "react";
import { Mark } from "@/ui/Mark";
import { OPEN_ASSISTANT } from "@/ui/assistant-event";

const AT = /^@pantara\b[\s:,]*/i;
const ASK = "Ask Pantara AI";

// the words go to the assistant, never to the people in the room; the box clears
function ask(box: HTMLTextAreaElement) {
  window.dispatchEvent(new CustomEvent(OPEN_ASSISTANT, { detail: { ask: box.value.trim().replace(AT, "").trim() } }));
  box.value = ""; box.dispatchEvent(new Event("input", { bubbles: true }));
}

export function AskPantara() {
  const btn = useRef<HTMLButtonElement>(null);
  const [on, setOn] = useState(false);
  const [ready, setReady] = useState(false); // something written or a file picked: the pill has become Send
  const mode = useRef(false);
  const said = useRef<string | null>(null); // the box's own placeholder, put back when the mode ends

  useEffect(() => {
    const form = btn.current?.form;
    const box = form?.querySelector<HTMLTextAreaElement>('textarea[name="body"]');
    if (!form || !box) return;
    // caught before the form's own send runs
    const submit = (e: SubmitEvent) => {
      if (!mode.current && !AT.test(box.value.trim())) return;
      e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
      ask(box);
    };
    // read after the event: a reset clears the fields only once its event has run, and AttachField marks the form in its own handler.
    // The form carries it too (data-ready), for Send's half of the morph.
    const read = () => { setTimeout(() => { const r = box.value !== "" || form.hasAttribute("data-file"); form.toggleAttribute("data-ready", r); setReady(r); }); };
    const marks = new MutationObserver(read);
    marks.observe(form, { attributes: true, attributeFilter: ["data-file"] });
    form.addEventListener("submit", submit, true);
    form.addEventListener("input", read);
    form.addEventListener("reset", read);
    return () => {
      marks.disconnect();
      form.removeEventListener("submit", submit, true);
      form.removeEventListener("input", read);
      form.removeEventListener("reset", read);
    };
  }, []);

  const press = () => {
    const form = btn.current?.form;
    const next = !mode.current;
    mode.current = next; setOn(next);
    form?.toggleAttribute("data-ai", next); // Send turns ink (thread-depth.css) and says where it goes
    const send = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
    send?.setAttribute("aria-label", next ? ASK : "Send"); send?.setAttribute("title", next ? ASK : "Send");
    const box = form?.querySelector<HTMLTextAreaElement>('textarea[name="body"]');
    if (!box) return;
    if (next) { said.current = box.placeholder; box.placeholder = ASK; }
    else box.placeholder = said.current ?? box.placeholder;
    box.focus();
  };

  return (
    // inert once it has become Send: Send, drawn over it, is what is pressed
    <button ref={btn} type="button" onClick={press} inert={ready} aria-pressed={on} title={on ? "Back to the room" : ASK}
      className={`col-start-4 row-start-2 justify-self-end self-end relative z-[1] mb-1 mr-1 inline-flex items-center h-10 pl-1.5 rounded-full transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${on ? "bg-ink text-paper hover:opacity-90" : "bg-brand text-[#1b1420] hover:bg-brand-lo"}`}>
      {/* the disc and its margins are the round it draws in to (40px, Send's size); the disc fades as Send's arrow comes */}
      <span aria-hidden className={`grid place-items-center size-7 mr-1.5 shrink-0 rounded-full bg-white shadow-[0_1px_2px_rgba(27,20,32,.18)] transition-[opacity,scale] motion-reduce:transition-none ${ready ? "opacity-0 scale-75 duration-150" : "opacity-100 scale-100 duration-200 delay-100"}`}><Mark size={16} /></span>
      {/* the words fold away (a 1fr to 0fr column: no width to measure) and fade, a touch blurred so the fold reads as one shape */}
      {/* on a phone the pill is its round mark alone (the words stay its name to a screen reader): beside it "Write a message" broke in two */}
      <span className={`grid max-sm:sr-only transition-[grid-template-columns] duration-[320ms] ease-[cubic-bezier(.32,.72,0,1)] motion-reduce:transition-none ${ready ? "grid-cols-[0fr]" : "grid-cols-[1fr]"}`}>
        <span className="min-w-0 overflow-hidden">
          <span className={`inline-flex items-center gap-2 pl-0.5 pr-4 text-[14px] font-semibold whitespace-nowrap transition-[opacity,filter] ${ready ? "opacity-0 blur-[2px] duration-100" : "opacity-100 blur-0 duration-200 delay-100"}`}>
            Pantara AI
            {on && <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" className="-mr-0.5"><path d="M6 6l12 12M18 6 6 18" /></svg>}
          </span>
        </span>
      </span>
    </button>
  );
}
