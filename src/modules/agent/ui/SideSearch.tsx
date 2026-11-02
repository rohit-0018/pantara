"use client";
// The Studio sidebar's one search (design/29 §Search): conversations, projects, jobs and plans together, in place of the lists while typed.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { searchStudioAction, openJobAction } from "@/app/_actions/agent";

type Found = Awaited<ReturnType<typeof searchStudioAction>>;
const NONE: Found = { threads: [], projects: [], jobs: [], plans: [] };
const ROW = "w-full min-w-0 text-left rounded-[10px] px-2 py-1.5 grid gap-0.5 hover:bg-sunk";
const clean = (t: string | null) => t?.replace(/^["“]+|["”]+$/g, "") || "A conversation";

export function useSideSearch() {
  const [q, setQ] = useState("");
  const [got, setGot] = useState<{ q: string; found: Found } | null>(null); // kept with the words it answers, so an older answer never shows
  const on = q.trim().length >= 2;
  useEffect(() => {
    if (!on) return;
    let stale = false;
    const t = setTimeout(() => { searchStudioAction(q).then((r) => { if (!stale) setGot({ q, found: r }); }, () => { if (!stale) setGot({ q, found: NONE }); }); }, 250);
    return () => { stale = true; clearTimeout(t); };
  }, [q, on]);
  return { q, setQ, found: got?.q === q ? got.found : null, on };
}

function Group(p: { title: string; n: number; children: React.ReactNode }) {
  if (!p.n) return null;
  return (
    <section aria-label={p.title} className="mt-3 first:mt-0">
      <h3 className="px-2 pb-1 text-[12px] font-semibold text-ink-3">{p.title}</h3>
      <div className="grid gap-px">{p.children}</div>
    </section>
  );
}

export function SearchResults(p: { found: Found | null; onOpen: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [says, setSays] = useState("");
  const openJob = async (id: string) => {
    setBusy(id); setSays("");
    const out = await openJobAction(id).catch(() => null);
    if (out?.ok) { p.onOpen(); router.push(`/studio?c=${(out.shows as { threadId: string }).threadId}`); } else setSays(out && !out.ok ? out.says : "That did not open. Try again.");
    setBusy(null);
  };
  const f = p.found;
  if (!f) return <p role="status" className="px-2 text-[12.5px] text-ink-3">Searching…</p>;
  const n = f.threads.length + f.projects.length + f.jobs.length + f.plans.length;
  return (
    <div>
      {n === 0 && <p role="status" className="px-2 text-[12.5px] text-ink-3">Nothing matches.</p>}
      <Group title="Projects" n={f.projects.length}>
        {f.projects.map((r) => <Link key={r.id} href={`/studio?project=${r.id}`} onClick={p.onOpen} className={ROW}><span className="text-[13px] truncate">{r.title}</span><span className="text-[11px] text-ink-3">{r.code}</span></Link>)}
      </Group>
      <Group title="Jobs" n={f.jobs.length}>
        {f.jobs.map((j) => {
          const body = <><span className="text-[13px] truncate">{j.title}</span><span className="text-[11px] text-ink-3">{j.code} · {j.held ? "you are working on it" : "you posted it"}</span></>;
          if (j.held) return <button key={j.id} type="button" disabled={busy === j.id} onClick={() => void openJob(j.id)} className={ROW}>{body}</button>;
          return <Link key={j.id} href={j.projectId ? `/studio?project=${j.projectId}` : `/jobs/${j.code}`} onClick={p.onOpen} className={ROW}>{body}</Link>;
        })}
      </Group>
      <Group title="Conversations" n={f.threads.length}>
        {f.threads.map((t) => <Link key={t.id} href={`/studio?c=${t.id}`} onClick={p.onOpen} className={ROW}><span className="text-[13px] truncate">{clean(t.title)}</span><span className="text-[11px] text-ink-3">{t.when}{t.state && ` · ${t.state === "posted" ? "Posted" : "Draft"}`}</span></Link>)}
      </Group>
      <Group title="Earlier plans" n={f.plans.length}>
        {f.plans.map((pl) => <Link key={pl.id} href={`/studio/${pl.id}`} onClick={p.onOpen} className={ROW}><span className="text-[13px] truncate">{pl.objective}</span><span className="text-[11px] text-ink-3">{pl.state}</span></Link>)}
      </Group>
      <p role="status" className="px-2 text-[12px] text-ink-3">{says}</p>
    </div>
  );
}
