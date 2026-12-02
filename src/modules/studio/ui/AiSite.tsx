"use client";
// A website preview Pantara AI made for the developer (user decision 2026-11-08). Shown only in <iframe sandbox=""> of its own address (the
// preview route, ?still=1: no runtime, the live page opens in its own tab): no scripts, no same origin, no forms; its anchors stay inside it, and its CSP loads nothing. Full screen is the same frame.
import { useEffect, useRef, useState } from "react";
import { Button } from "@/ui/prim";
import { download, fileName } from "./ai-send";

export function AiSite({ title, html, src }: { title: string; /** the page itself, for the download */ html: string; /** the preview route */ src: string }) {
  const [full, setFull] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!full) return;
    box.current?.querySelector("button")?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFull(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [full]);
  const frame = (h: string) => <iframe sandbox="" src={`${src}?still=1`} title={`Preview: ${title}`} referrerPolicy="no-referrer" className={`w-full ${h} rounded-[16px] border border-line bg-white`} />;

  return (
    <section aria-label="The preview" className="grid gap-3">
      {frame("h-[520px]")}
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" tone="dark" onClick={() => setFull(true)}>Open full screen</Button>
        <a href={src} target="_blank" rel="noopener noreferrer" className="tap-44 inline-flex items-center h-11 px-3.5 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Open the live site (new tab)</a>
        <Button type="button" size="sm" tone="line" onClick={() => download(fileName(title, "html"), new Blob([html], { type: "text/html" }))}>Download .html</Button>
      </div>
      <p className="text-[12px] text-ink-2">A clickable preview to show your developer: the pages and how they look, with no code behind them. The build itself is a job on the market.</p>
      {full && (
        <div role="dialog" aria-modal="true" aria-label={`Preview: ${title}`} className="fixed inset-0 z-50 bg-ink/70 p-3 sm:p-6 grid grid-rows-[auto_1fr] gap-3" style={{ paddingTop: "max(12px, env(safe-area-inset-top))" }}>
          <div ref={box} className="flex justify-end"><Button type="button" size="sm" tone="line" onClick={() => setFull(false)}>Close</Button></div>
          {frame("h-full")}
        </div>
      )}
    </section>
  );
}
