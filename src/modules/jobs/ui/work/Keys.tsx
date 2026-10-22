"use client";
// My Work from the keyboard (legacy WorkKeys): j/k walk the cards, o opens the one under the cursor, 1–9 pick a band, s swaps sides,
// esc drops the cursor, ? shows this. Keys typed into a field are left alone.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function Keys({ bands, swap }: { bands: { label: string; href: string }[]; swap: string }) {
  const router = useRouter();
  const at = useRef(-1);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const cards = () => [...document.querySelectorAll<HTMLElement>("[data-job]")];
    const paint = (i: number) => {
      cards().forEach((e, k) => { e.style.outline = k === i ? "2px solid var(--color-ink)" : ""; e.style.outlineOffset = k === i ? "2px" : ""; });
      cards()[i]?.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      const n = cards().length;
      if (e.key === "j" || e.key === "k") {
        if (!n) return;
        e.preventDefault();
        at.current = e.key === "j" ? Math.min(n - 1, at.current + 1) : Math.max(0, at.current - 1);
        paint(at.current);
      } else if (e.key === "o") {
        const href = cards()[at.current]?.dataset.href;
        if (href) { e.preventDefault(); router.push(href); }
      } else if (e.key === "Escape") {
        setHelp(false); at.current = -1; paint(-1);
      } else if (e.key === "?") {
        e.preventDefault(); setHelp((v) => !v);
      } else if (e.key === "s") {
        e.preventDefault(); router.push(swap, { scroll: false });
      } else if (/^[1-9]$/.test(e.key)) {
        const b = bands[Number(e.key) - 1];
        if (b) { e.preventDefault(); router.push(b.href, { scroll: false }); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bands, swap, router]);
  const kbd = "font-mono text-[10.5px] font-bold px-1.5 py-px rounded-[4px] bg-sunk text-center";
  return (
    <>
      <button type="button" onClick={() => setHelp((v) => !v)} aria-expanded={help} className="hidden md:inline-flex items-center gap-1.5 min-h-8 px-3 rounded-full bg-surface text-[12.5px] font-semibold text-ink-2 hover:bg-line">
        <kbd className={kbd}>?</kbd>Keys
      </button>
      {help && (
        <div role="dialog" aria-label="Keys on My Work" className="fixed right-5 bottom-5 z-[80] w-[min(340px,calc(100vw-40px))] rounded-[20px] bg-surface p-4 grid gap-2 border border-line">
          <span className="text-[13.5px] font-bold">Hands on the keys</span>
          {([["j / k", "down and up the cards"], ["o", "open the card under the cursor"], [`1 – ${bands.length}`, bands.map((b) => b.label.toLowerCase()).join(", ")], ["s", "swap sides: what you are doing, what you are waiting on"], ["esc", "drop the cursor"], ["?", "show or hide this"]] as const).map(([k, w]) => (
            <span key={k} className="grid grid-cols-[62px_minmax(0,1fr)] gap-2.5 items-baseline">
              <kbd className={kbd}>{k}</kbd><span className="text-[12px] text-ink-2 leading-[1.4]">{w}</span>
            </span>
          ))}
          <button type="button" onClick={() => setHelp(false)} className="justify-self-start text-[12px] text-ink-3 min-h-8 underline">Close</button>
        </div>
      )}
    </>
  );
}
