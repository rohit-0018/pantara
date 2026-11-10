"use client";
// Suggestion chips under the question box (the prototype's Analyst): a press puts the words in the box, it does not send them.
import "./assistant.css";

export function Suggest({ items, dark }: { items: string[]; dark?: boolean }) {
  const fill = (q: string) => {
    const box = document.querySelector<HTMLInputElement | HTMLTextAreaElement>('[name="question"]');
    if (!box) return;
    box.value = q; box.focus(); box.setSelectionRange(q.length, q.length);
  };
  return (
    <div className="flex gap-2 flex-wrap">
      {items.map((q) => (
        <button key={q} type="button" onClick={() => fill(q)}
          className={dark ? "suggest-chip rounded-full px-3.5 min-h-8 text-[12.5px] font-semibold bg-[#2a1f40] text-oink hover:bg-[#33254d]" : "suggest-chip on-paper rounded-full px-3.5 min-h-8 text-[12.5px] font-semibold bg-sunk text-ink-2 hover:bg-line"}>
          {q}
        </button>
      ))}
    </div>
  );
}
