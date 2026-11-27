"use client";
// The head's project switcher: the house dropdown, and picking a project opens its analytics (or its Insights).
import { useRouter } from "next/navigation";
import { Select } from "@/ui/Select";

export function ProjectSwitch({ current, projects, base = "/studio/analytics" }: { current: string; projects: { id: string; code: string; title: string }[]; /** the page it opens: Analytics or Insights */ base?: string }) {
  const router = useRouter();
  if (projects.length < 2) return null;
  return (
    <Select aria-label="Switch project" value={current} onChange={(e) => router.push(`${base}?project=${e.target.value}`)}
      className="!w-auto max-w-[240px] !h-9 !py-0 !rounded-full !text-[13px]">
      {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
    </Select>
  );
}
