"use client";
// A project's home in the Studio is the project's own page now, one page per project (client call 2026-11-24, 01:03:21 and 01:25:55): its
// conversation, board and results live there, so the Studio's /studio?project= sends the member on.
import { redirect } from "next/navigation";
import type { ProjectRow } from "./ProjectRows";

export type ProjectThread = { id: string; title: string | null; when: string; said: string | null };

export function ProjectHome(p: { project: ProjectRow & { code: string }; threads: ProjectThread[]; composer: React.ReactNode; pinned: boolean; onPin: () => void }): never {
  redirect(`/projects/${p.project.code}`);
}
