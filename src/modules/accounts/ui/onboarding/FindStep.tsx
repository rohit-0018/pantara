// "A company that's already on Pantara": find it and ask to join, or type its details when it is not here yet (Kirill 2026-10-21)
import type { Actor } from "@/core/session";
import { ActForm } from "@/ui/ActForm";
import { Field, Input } from "@/ui/prim";
import { directory } from "@/modules/public/queries";
import { onboardFindAction } from "@/app/_actions/onboarding-who";

export async function FindStep({ q, actor }: { q?: string; actor: Actor }) {
  const found = q ? (await directory({ q, limit: 8 }, actor)).filter((c) => c.kind === "company") : [];
  return (
    <div className="grid gap-5">
      <form method="get" action="/start" className="flex gap-2 items-end">
        <input type="hidden" name="step" value="find" />
        <div className="flex-1"><Field label="Find your company"><Input name="q" defaultValue={q ?? ""} maxLength={120} placeholder="Its name" /></Field></div>
        <button className="rounded-full h-11 px-5 bg-ink text-[light-dark(#fdfbff,#0a060f)] font-semibold text-[14px]">Search</button>
      </form>
      {found.length > 0 && (
        <ul className="grid gap-2">
          {found.map((c) => (
            <li key={c.id} className="rounded-[14px] bg-sunk px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
              <span className="text-[14px]"><b>{c.name}</b> · @{c.handle}{c.trade ? ` · ${c.trade}` : ""}</span>
              <ActForm action={onboardFindAction} submit="Ask to join" tone="dark" className="[&>div]:mt-0"><input type="hidden" name="companyId" value={c.id} /></ActForm>
            </li>
          ))}
        </ul>
      )}
      {q && !found.length && <p className="text-[13.5px] text-ink-2">No company called “{q}” on Pantara yet.</p>}
      <details open={!!q && !found.length} className="grid gap-3">
        <summary className="cursor-pointer font-semibold text-[14px]">Not listed? Type its details</summary>
        <ActForm action={onboardFindAction} submit="Save and go on as myself" tone="dark" className="grid gap-4 mt-3">
          <Field label="Company name"><Input name="typedName" required maxLength={120} defaultValue={q ?? ""} /></Field>
          <Field label="Website" hint="Helps Pantara find it."><Input name="typedWebsite" type="url" maxLength={300} placeholder="https://" /></Field>
        </ActForm>
      </details>
    </div>
  );
}
