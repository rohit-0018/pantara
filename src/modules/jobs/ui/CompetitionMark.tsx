// A competition (0081) on its card and page: entered, with a prize, never accepted.
export function CompetitionMark({ size = "sm" }: { size?: "sm" | "md" }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-gold-lit text-gold-deep ${size === "md" ? "h-7 px-3 text-[12.5px]" : "h-6 px-2.5 text-[11.5px]"}`}><svg aria-hidden width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h8v4a4 4 0 0 1-8 0z" /><path d="M6 5H3.5a2.5 2.5 0 0 0 2.6 3M14 5h2.5a2.5 2.5 0 0 1-2.6 3M10 11v3M7 17h6M8 14h4v3H8z" /></svg>Competition</span>;
}

