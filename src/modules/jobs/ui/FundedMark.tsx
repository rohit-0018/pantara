// Funded (Take-Rate §6): the poster paid the whole job in at posting and Pantara holds it, so the money is there before anyone starts.
// A mark workers can filter on; it never moves a job up the list.
export function FundedMark({ size = "sm" }: { size?: "sm" | "md" }) {
  return (
    <span title="The poster paid the whole job in; Pantara holds it until both sides confirm the work"
      className={`funded-mark justify-self-start inline-flex items-center gap-1.5 rounded-full font-bold ${size === "md" ? "h-8 px-3.5 text-[13px]" : "h-6 px-2.5 text-[11.5px]"}`}
      style={{ background: "var(--color-verified-room)", color: "var(--color-verified-deep)" }}>
      <svg aria-hidden viewBox="0 0 16 16" width={size === "md" ? 14 : 12} height={size === "md" ? 14 : 12}><circle cx="8" cy="8" r="7" fill="var(--color-verified)" /><path d="M4.6 8.3 7 10.6l4.4-5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      Funded
    </span>
  );
}

/** A raise in Capital, posted by a raiser Pantara has checked: the company, the founder's identity and its documents (Capital Tab: "raises
 *  inside the tab marked as checked", against pitches sent outside it, which are the sender's own). Not advice and not a rating. */
export function CheckedMark({ size = "sm" }: { size?: "sm" | "md" }) {
  return (
    <span title="Posted by an accepted raiser: Pantara checked the company, the founder's identity and its documents. Not advice and not a rating."
      className={`justify-self-start inline-flex items-center gap-1.5 rounded-full font-bold bg-sunk text-ink ${size === "md" ? "h-8 px-3.5 text-[13px]" : "h-6 px-2.5 text-[11.5px]"}`}>
      <svg aria-hidden viewBox="0 0 16 16" width={size === "md" ? 14 : 12} height={size === "md" ? 14 : 12} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M8 1.5 13.5 3.5v4c0 3.5-2.4 6-5.5 7-3.1-1-5.5-3.5-5.5-7v-4L8 1.5Z" /><path d="m5.6 8.1 1.7 1.7 3.2-3.4" /></svg>
      Checked by Pantara
    </span>
  );
}

