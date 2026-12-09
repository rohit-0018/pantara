"use client";
// Link a contact to their company on Pantara (design/42 C1): a search over active companies by name; picking one links them, so their news
// reaches Today, Pantara messages join their timeline, and Where you fit can be read.
import { useState, useTransition } from "react";
import { ActForm } from "@/ui/ActForm";
import { findCompaniesAction, linkAction } from "@/app/_actions/crm";

export function LinkCompany({ contactId, linked }: { contactId: string; linked: { name: string; handle: string } | null }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<{ id: string; name: string; handle: string }[]>([]);
  const [, start] = useTransition();
  const look = (v: string) => { setQ(v); if (v.trim().length < 2) { setHits([]); return; } start(async () => setHits(await findCompaniesAction(v))); };
  if (linked) return (
    <ActForm action={linkAction} submit="Unlink" tone="line" className="flex items-center gap-3 [&>div]:mt-0">
      <input type="hidden" name="contactId" value={contactId} />
      <span className="text-[14px] min-w-0">Linked to <a href={`/record/${linked.handle}`} className="font-semibold underline underline-offset-4">{linked.name}</a></span>
    </ActForm>
  );
  return (
    <div className="grid gap-2">
      <label className="crm-field">Their company on Pantara
        <input className="crm-input" value={q} onChange={(e) => look(e.target.value)} placeholder="Type a company's name" maxLength={60} autoComplete="off" />
      </label>
      {hits.length > 0 && (
        <ul className="grid gap-1" aria-label="Companies">
          {hits.map((h) => (
            <li key={h.id}>
              <ActForm action={linkAction} submit={`Link to ${h.name}`} tone="line" className="[&>div]:mt-0"><input type="hidden" name="contactId" value={contactId} /><input type="hidden" name="companyId" value={h.id} /></ActForm>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
