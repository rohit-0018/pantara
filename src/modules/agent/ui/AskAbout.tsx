"use client";
// A brick's question for the Studio: it fills the composer, never sends it, because a turn costs a credit (design/29 §The screen).
export const STUDIO_SAY = "pantara:studio-say";

export function AskAbout({ say, children }: { say: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: say }))}
      className="btn-depth tap-44 inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-line bg-surface text-[12px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink active:scale-[0.97] transition-[transform,background-color] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
      {children}
    </button>
  );
}
