// Where you fit (design/42 C9): what you and their company could do together, read from both companies' fields and who they have worked
// with. Drawn on a contact's page and on a person's profile.
import Link from "next/link";
import type { Fit } from "../verticals";
import "./crm.css";

const GLYPH: Record<Fit["kind"], React.ReactNode> = {
  "you-supply": <path d="M5 12h12m-4-5 5 5-5 5" />, "they-supply": <path d="M19 12H7m4-5-5 5 5 5" />, overflow: <path d="M4 9h16M4 15h16" />,
  through: <><circle cx="5" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /><circle cx="12" cy="6" r="2.2" /><path d="M6.7 10.6 10.3 7.4M13.7 7.4l3.6 3.2" /></>,
  new: <path d="M12 4v4M12 16v4M4 12h4M16 12h4M6.5 6.5l2.5 2.5M15 15l2.5 2.5M6.5 17.5 9 15M15 9l2.5-2.5" />,
};

export function Fits({ fits, name, empty }: { fits: Fit[]; name: string; empty: string }) {
  return (
    <section className="crm-block" aria-labelledby="crm-fits">
      <h2 id="crm-fits">Where you fit<small>with {name}</small></h2>
      {fits.length === 0 ? <p className="text-[14px] text-ink-2 pb-3 leading-[1.5]">{empty}</p> : (
        <ul className="crm-list">
          {fits.map((f) => (
            <li key={`${f.kind}:${f.field}:${f.href ?? ""}`} className="crm-row">
              <span aria-hidden className="grid place-items-center size-8 rounded-[10px] shrink-0 bg-[color:var(--tint-brand)] text-ink">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{GLYPH[f.kind]}</svg>
              </span>
              <div className="grid gap-0.5 min-w-0">
                <b className="text-[14px]">{f.title}</b>
                <p className="text-[13.5px] text-ink-2 leading-[1.45]">{f.line}</p>
                {f.href && <Link href={f.href} className="text-[13px] font-semibold underline underline-offset-4 w-fit hover:text-ink text-ink-2">Open their record</Link>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
