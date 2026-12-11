"use client";
// The standard pieces of a business, on its project (client call 2026-11-24, 01:22:35, Jamie: "the standard stuff that every business
// needs ... website, legal, company set-up, branding, security"; and the project shows them greyed with Add). A piece the project already
// has (a brick whose title names it) is not shown; one it lacks is greyed with Add, which puts an unposted brick on the project's plan
// (studio.addBrick, the same act as Add a brick). "We have it" hides one for this browser, for a piece done outside Pantara.
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addProjectBrickAction } from "@/app/_actions/project-map";

/** Jamie's exact list is still to come (OPEN-ASKS); these are the Studio's standard pieces (agent/loop.ts STANDARD_LINE). */
export const STANDARD_PIECES = [
  { key: "company", title: "Company set-up: incorporation and registration", fieldId: "GN", match: /\b(incorporat\w*|company (set-?up|registration|formation)|register(ing|ed)? (the |a |your |my )?(limited )?company|company (is )?(registered|formed)|formation|companies house)\b/i, label: "Company set-up" },
  { key: "legal", title: "Legal and compliance: terms, privacy policy and contracts", fieldId: "LE", match: /\b(legal|terms of (service|use)|terms and conditions|privacy|compliance|lawyer|solicitor)\b/i, label: "Legal and compliance" },
  { key: "brand", title: "Branding: name, logo and brand guide", fieldId: "DS", match: /\b(brand|logo|identity)\b/i, label: "Branding" },
  { key: "website", title: "Website: the site people find you on", fieldId: "FE", match: /\b(website|landing page|web ?site|site)\b/i, label: "Website" },
  { key: "money", title: "Accounts and taking payments: bookkeeping, bank and checkout", fieldId: "GN", match: /\b(accounts?|bookkeep|payments?|checkout|stripe|invoic)\b/i, label: "Accounts and payments" },
  { key: "security", title: "Security: a review of what holds customers' data or money", fieldId: "SC", match: /\b(security|audit|pen ?test|penetration)\b/i, label: "Security" },
] as const;

/** The standard pieces a project does not have yet, by its bricks' titles. */
export const missingPieces = (titles: string[]) => STANDARD_PIECES.filter((p) => !titles.some((t) => p.match.test(t)));

export function StandardPieces({ projectId, titles, omit = [] }: { projectId: string; titles: string[]; /** shown by the business checks instead (client 2026-12-04) */ omit?: string[] }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [had, setHad] = useState<string[]>([]);
  const [says, setSays] = useState<string | null>(null);
  const key = `pantara.standard.${projectId}`;
  useEffect(() => { const t = setTimeout(() => { try { setHad(JSON.parse(localStorage.getItem(key) ?? "[]")); } catch { /* a private window */ } }, 0); return () => clearTimeout(t); }, [key]);
  const left = missingPieces(titles).filter((p) => !had.includes(p.key) && !omit.includes(p.key));
  if (!left.length) return null;
  const haveIt = (k: string) => { const next = [...had, k]; setHad(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* not kept */ } };
  const add = (p: (typeof STANDARD_PIECES)[number]) => start(async () => {
    const o = await addProjectBrickAction({ projectId, title: p.title, fieldId: p.fieldId });
    if (!o.ok) { setSays(o.says); return; }
    setSays(`${p.label} is on the project's plan.`); router.refresh();
  });
  return (
    <section aria-labelledby="standard-h" className="grid gap-2 rounded-[18px] border border-dashed border-line p-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 id="standard-h" className="text-[14px] font-semibold text-ink">Every business needs these</h3>
        <p className="text-[12.5px] text-ink-3">Not on this project yet. Add one as a brick, or say you have it already.</p>
      </div>
      <ul className="flex flex-wrap gap-2">
        {left.map((p) => (
          <li key={p.key} className="inline-flex items-center gap-1 rounded-full bg-sunk pl-3 pr-1 h-9 text-[13px] text-ink-2">
            <span className="opacity-80">{p.label}</span>
            <button type="button" disabled={busy} onClick={() => add(p)} aria-label={`Add ${p.label}`} className="ml-1 h-7 px-2.5 rounded-full bg-surface border border-line text-[12px] font-semibold text-ink hover:border-ink/30 disabled:opacity-60">Add</button>
            <button type="button" onClick={() => haveIt(p.key)} aria-label={`We have ${p.label} already`} title="We have it already" className="h-7 px-2 rounded-full text-[12px] text-ink-3 hover:text-ink">We have it</button>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="text-[12.5px] text-ink-2 min-h-[1em]">{says}</p>
    </section>
  );
}
