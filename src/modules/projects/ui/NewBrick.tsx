"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Select } from "@/ui/prim";
import { addProjectBrickAction } from "@/app/_actions/project-map";

/** A new job written straight onto the project's map (user 2026-11-27): it lands as a brick to post or hand to Pantara AI. */
export function NewBrick({ projectId, fields }: { projectId: string; fields: { id: string; name: string }[] }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [says, setSays] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form aria-label="A new brick" className="grid gap-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget, f = new FormData(form);
        start(async () => {
          const o = await addProjectBrickAction({ projectId, title: String(f.get("title") ?? ""), fieldId: String(f.get("fieldId") ?? ""), price: String(f.get("price") ?? "") });
          setSays({ ok: o.ok, text: o.says });
          if (o.ok) { form.reset(); router.refresh(); }
        });
      }}>
      <label className="grid gap-1 text-[12.5px] font-semibold">A new brick<input name="title" required minLength={3} maxLength={160} placeholder="What needs doing" className="h-10 rounded-[10px] border border-line bg-paper px-3 text-[14px] font-normal" /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="grid gap-1 text-[12.5px] font-semibold">Field<Select name="fieldId" className="py-1.5" defaultValue={(fields.find((x) => x.id === "GN") ?? fields[0])?.id}>{fields.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></label>
        <label className="grid gap-1 text-[12.5px] font-semibold">Price (optional)<input name="price" inputMode="decimal" placeholder="Suggested if empty" className="h-10 rounded-[10px] border border-line bg-paper px-3 text-[14px] font-normal" /></label>
      </div>
      <button type="submit" disabled={busy} className="btn-depth btn-dark h-10 inline-flex items-center justify-center rounded-full bg-ink text-paper text-[13.5px] font-semibold disabled:opacity-60">{busy ? "Adding" : "Add the brick"}</button>
      {says && <p role={says.ok ? "status" : "alert"} className={`text-[12.5px] ${says.ok ? "text-ink-2" : "text-disputed-deep"}`}>{says.text}</p>}
    </form>
  );
}
