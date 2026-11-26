"use client";
// The composer's small icon buttons, as X's row under "What's happening?": a field, a topic, one of your open jobs. Each opens its one
// control above the row; what is picked shows as a pill under the words, with a × that takes it off. The controls stay mounted while
// shut, so they post with the words; a sent post resets the form and these with it.
import { useEffect, useRef, useState } from "react";
import { Field, Input, Select } from "@/ui/prim";

type Tool = "fieldId" | "topic" | "jobId";
type Picked = Record<Tool, string>;
const NONE: Picked = { fieldId: "", topic: "", jobId: "" };

const SVG = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const TOOLS: { id: Tool; label: string; icon: React.ReactNode }[] = [
  { id: "fieldId", label: "Add a field", icon: <svg {...SVG}><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" /></svg> },
  { id: "topic", label: "Add a topic", icon: <svg {...SVG}><path d="M9.5 4 8 20M16 4l-1.5 16M4.5 9h15M4 15h15" /></svg> },
  { id: "jobId", label: "Add one of your open jobs", icon: <svg {...SVG}><rect x="3.5" y="7.5" width="17" height="12" rx="2.5" /><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17" /></svg> },
];

export function ComposerTools({ fields, jobs }: { fields: { id: string; name: string }[]; jobs: { id: string; title: string }[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Tool | null>(null);
  const [picked, setPicked] = useState<Picked>(NONE);
  const form = () => box.current?.closest("form") ?? null;

  useEffect(() => {
    const f = box.current?.closest("form");
    if (!f) return;
    const reset = () => { setPicked(NONE); setOpen(null); };
    f.addEventListener("reset", reset);
    return () => f.removeEventListener("reset", reset);
  }, []);

  const read = (e: React.FormEvent<HTMLDivElement>) => {
    const t = e.target;
    if ((t instanceof HTMLSelectElement || t instanceof HTMLInputElement) && t.name in NONE) setPicked((p) => ({ ...p, [t.name]: t.value.trim() }));
  };
  const drop = (id: Tool) => {
    const el = form()?.elements.namedItem(id);
    if (el instanceof HTMLSelectElement || el instanceof HTMLInputElement) { el.value = ""; el.dispatchEvent(new Event("change", { bubbles: true })); }
    setPicked((p) => ({ ...p, [id]: "" }));
  };
  const said: Record<Tool, string> = {
    fieldId: fields.find((f) => f.id === picked.fieldId)?.name ?? "",
    topic: picked.topic ? `#${picked.topic.toLowerCase()}` : "",
    jobId: jobs.find((j) => j.id === picked.jobId)?.title ?? "",
  };
  const pills = TOOLS.filter((t) => said[t.id]);

  return (
    <>
      <div ref={box} onChange={read} onInput={read} hidden={!open && pills.length === 0} className="col-span-2 row-start-2 grid gap-2 pb-2 min-w-0">
        {pills.length > 0 && (
          <ul className="flex gap-1.5 flex-wrap" aria-label="Added to the post">
            {pills.map((t) => (
              <li key={t.id} className="inline-flex items-center gap-1 h-7 pl-3 pr-1 rounded-full bg-brand-soft text-brand-ink text-[13px] font-semibold max-w-full">
                <span className="truncate">{t.id === "jobId" ? `Job: ${said[t.id]}` : said[t.id]}</span>
                <button type="button" onClick={() => drop(t.id)} aria-label={`Take off ${said[t.id]}`} className="grid place-items-center size-5 rounded-full cursor-pointer hover:bg-[color-mix(in_srgb,var(--color-brand)_18%,transparent)]"><svg {...SVG} width={12} height={12} strokeWidth={2.4}><path d="M6 6l12 12M18 6 6 18" /></svg></button>
              </li>
            ))}
          </ul>
        )}
        <div hidden={open !== "fieldId"}><Field label="Field"><Select name="fieldId" defaultValue=""><option value="">None</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></Field></div>
        <div hidden={open !== "topic"}><Field label="Topic"><Input name="topic" placeholder="e.g. indexers" pattern="[a-z0-9\-]{2,40}" /* escaped for the v flag (25 T-5) */ /></Field></div>
        <div hidden={open !== "jobId"}><Field label="One of your open, public jobs"><Select name="jobId" defaultValue=""><option value="">None</option>{jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}</Select></Field></div>
      </div>
      <div role="group" aria-label="Add a field, topic or job" className="col-start-1 row-start-3 flex items-center -ml-2">
        {TOOLS.map((t) => (
          <button key={t.id} type="button" aria-label={t.label} title={t.label} aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)}
            className={`grid place-items-center size-[34px] rounded-full text-brand-ink cursor-pointer ${said[t.id] ? "bg-brand-soft" : ""} transition-colors hover:bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] aria-expanded:bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)]`}>{t.icon}</button>
        ))}
      </div>
    </>
  );
}
