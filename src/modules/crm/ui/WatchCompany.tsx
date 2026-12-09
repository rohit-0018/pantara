"use client";
// Watch a company by name (design/42 C4): a search over active companies; picking one starts its 14-day watch.
import { useState, useTransition } from "react";
import { ActForm } from "@/ui/ActForm";
import { findCompaniesAction, watchAction } from "@/app/_actions/crm";

export function WatchCompany() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<{ id: string; name: string; handle: string }[]>([]);
  const [, start] = useTransition();
  const look = (v: string) => { setQ(v); if (v.trim().length < 2) { setHits([]); return; } start(async () => setHits(await findCompaniesAction(v))); };
  return (
    <div className="grid gap-2 max-w-[560px]">
      <label className="crm-field">A company on Pantara<input className="crm-input" value={q} onChange={(e) => look(e.target.value)} placeholder="Type its name" maxLength={60} autoComplete="off" /></label>
      {q.trim().length >= 2 && hits.length === 0 && <p className="text-[13px] text-ink-3">No company by that name.</p>}
      <ul className="grid gap-1">
        {hits.map((h) => <li key={h.id}><ActForm action={watchAction} submit={`Watch ${h.name}`} tone="line" className="[&>div]:mt-0"><input type="hidden" name="companyId" value={h.id} /></ActForm></li>)}
      </ul>
    </div>
  );
}
