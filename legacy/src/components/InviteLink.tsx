"use client";
/* ─── ROUND 32 · P6 · SOMETHING THAT CAN ACTUALLY BE FORWARDED ──────────────

   ⛔ **THE PAGE PRINTED THE TOKEN AS TEXT.** *`The link is /onboarding?i=CODE`,
   a relative path in a `<span className="fig">` — not a link, not a full URL,
   nothing to copy.* **The row it was built for asks for "a link somebody
   forwards", and his ruling is a thousand beta members on a forwardable invite
   link.**

   ⚑ **THE ABSOLUTE URL IS COMPUTED IN THE BROWSER, FROM `location.origin`.**
   *The server cannot know it: behind a proxy `host` is whatever the last hop
   set, and a preview URL, a staging URL and the local dev server are three
   different origins for the same row.* **The one machine that always knows
   where this page was served from is the one displaying it.**
   ⛔ **SO IT RENDERS THE RELATIVE PATH AT REST AND THE ABSOLUTE ONE ONCE
   MOUNTED** — *rule 1: the control is complete and correct before any effect
   fires, and what it shows before mount is true, just shorter.*

   ⚑ **COPY IS PROGRESSIVE, NOT REQUIRED.** *`navigator.clipboard` needs a
   secure context; where there is none the text is selectable and the anchor is
   a real link, which is the whole job.*                                    */
import * as React from "react";

export function InviteLink({ code }: { code: string }) {
  const path = `/onboarding?i=${code}`;
  const [origin, setOrigin] = React.useState("");
  const [said, setSaid] = React.useState<string | null>(null);
  React.useEffect(() => { try { setOrigin(window.location.origin); } catch { /* no window */ } }, []);
  const full = origin ? `${origin}${path}` : path;

  return (
    <span className="iv-link">
      <a href={path} className="iv-url">{full}</a>
      <button type="button" className="iv-copy"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(full);
            setSaid("Copied");
          } catch {
            /* ⛔ IT SAYS WHAT HAPPENED RATHER THAN NOTHING. *A control that
               reports success it did not have is the optimistic lie this
               product deletes everywhere else.* */
            setSaid("Select it and copy — this browser would not let the page do it");
          }
          window.setTimeout(() => setSaid(null), 4000);
        }}>
        Copy the link
      </button>
      {said && <span className="iv-said">{said}</span>}
    </span>
  );
}
