// The front door's foot (client 2026-12-01, redrawn the same day): in the close's ink room, the mark and what Pantara is in a line, the
// places a visitor can walk into, the house's own pages, the social links (placeholders until the real addresses come), and the name across
// the whole width, its letters rising in turn.
import Link from "next/link";
import { Mark } from "@/ui/Mark";
import { Wordmark } from "./Bits";

const COLS: { h: string; links: [string, string][] }[] = [
  { h: "Pantara", links: [["The market", "/market"], ["Companies", "/directory"], ["Join", "/join"], ["Sign in", "/enter"]] },
  { h: "The house", links: [["Help", "/help"], ["Terms and data policy", "/promises"]] },
];
const SOCIAL: [string, string, React.ReactNode][] = [
  ["X", "#", <svg key="x" viewBox="0 0 24 24" fill="currentColor" className="size-[40%]"><path d="M17.5 3h3.3l-7.2 8.2L22 21h-6.6l-5.2-6.8L4.3 21H1l7.7-8.8L.9 3h6.8l4.7 6.2L17.5 3Zm-1.2 16h1.8L6.8 4.9H4.9L16.3 19Z" /></svg>],
  ["Discord", "#", <svg key="d" viewBox="0 0 24 24" fill="currentColor" className="size-[44%]"><path d="M19.6 5.3A17 17 0 0 0 15.4 4l-.5 1a15.7 15.7 0 0 0-5.8 0L8.6 4a17 17 0 0 0-4.2 1.3C1.8 9.2 1.1 13 1.4 16.7a17 17 0 0 0 5.2 2.6l1.1-1.8c-.6-.2-1.2-.5-1.7-.9l.4-.3a12.2 12.2 0 0 0 11.2 0l.4.3c-.5.4-1.1.7-1.7.9l1.1 1.8a17 17 0 0 0 5.2-2.6c.4-4.3-.7-8-3-11.4ZM8.7 14.5c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1Zm6.6 0c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1Z" /></svg>],
  ["LinkedIn", "#", <svg key="l" viewBox="0 0 24 24" fill="currentColor" className="size-[40%]"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3V9.5Zm7 0h3.8v1.6h.1c.5-1 1.8-2 3.7-2 4 0 4.7 2.6 4.7 6V21h-4v-5.2c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4V9.5Z" /></svg>],
];

export function Footer() {
  return (
    <footer className="grid gap-[calc(var(--u)*56)] px-[var(--g)] pt-[calc(var(--u)*72)] pb-[calc(var(--u)*28)] border-t border-white/10">
      <div className="grid gap-[calc(var(--u)*40)] md:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,0.6fr))_auto]">
        <div className="grid gap-[calc(var(--u)*16)] content-start justify-items-start">
          <Link href="/welcome" className="lp-d4 inline-flex items-center gap-[calc(var(--u)*12)] font-display font-[800] text-oink"><Mark size={30} className="size-[max(26px,calc(var(--u)*36))] rounded-[31%] shadow-[0_0_0_1px_rgb(255_255_255/.16)]" />Pantara</Link>
          <p className="lp-sm text-oink-2 max-w-[38ch]">We&apos;re building the infrastructure for connectivity, with hyper modular human capital and AI designed to automate business.</p>
        </div>
        {COLS.map((c) => (
          <nav key={c.h} aria-label={c.h} className="grid gap-[calc(var(--u)*12)] content-start justify-items-start">
            <span className="lp-xs font-semibold text-oink-3">{c.h}</span>
            {c.links.map(([l, h]) => <Link key={l} href={h} className="lp-flink lp-body text-oink-2 hover:text-oink">{l}</Link>)}
          </nav>
        ))}
        <div className="flex gap-[calc(var(--u)*10)] content-start">
          {SOCIAL.map(([name, href, icon]) => <a key={name} href={href} aria-label={`Pantara on ${name}`} className="lp-social grid place-items-center size-[max(44px,calc(var(--u)*54))] rounded-full text-oink-2">{icon}</a>)}
        </div>
      </div>
      <Wordmark className="lp-display lp-wordmark text-oink whitespace-nowrap" />
      <p className="lp-xs text-oink-3">© {new Date().getFullYear()} Pantara</p>
    </footer>
  );
}
