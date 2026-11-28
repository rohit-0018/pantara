"use client";
// Share a finished piece by link, only when the company says so (owner 2026-11-28, "like Claude's artifacts"): it reads "Private: only
// your company can open it" until Share publicly is pressed; then the link, Copy and Stop sharing, which closes the link at once.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/ui/prim";
import { useFormCompany } from "@/ui/FormCompany";
import { shareWorkAction, unshareWorkAction } from "@/app/_actions/studio-ai";
import { send } from "./ai-send";

export function ShareLink({ workId, href, can }: { workId: string; /** the public address while shared */ href: string | null; can: boolean }) {
  const router = useRouter();
  const as = useFormCompany();
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const full = href && typeof window !== "undefined" ? `${window.location.origin}${href}` : href;
  const go = (share: boolean) => start(async () => {
    setErr(null);
    const out = await send(share ? shareWorkAction : unshareWorkAction, { workId }, as);
    if (!out.ok) setErr(out.says); else router.refresh();
  });
  return (
    <section aria-label="Sharing" className="flex flex-wrap items-center gap-2 rounded-[16px] border border-line bg-surface px-4 py-3">
      {href ? (
        <>
          <span className="text-[13px] font-semibold text-ink">Public</span>
          <a href={href} target="_blank" rel="noopener" className="min-w-0 max-w-full truncate text-[13px] text-ink-2 underline underline-offset-2">{full}</a>
          <Button type="button" size="sm" tone="dark" onClick={() => { void navigator.clipboard?.writeText(full ?? "").then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); }}>{copied ? "Copied" : "Copy link"}</Button>
          {can && <Button type="button" size="sm" tone="quiet" disabled={pending} onClick={() => go(false)}>Stop sharing</Button>}
        </>
      ) : (
        <>
          <span className="text-[13px] text-ink-2 flex-1 min-w-[12rem]"><b className="text-ink">Private:</b> only your company can open it.</span>
          {can && <Button type="button" size="sm" tone="line" disabled={pending} onClick={() => go(true)}>{pending ? "Sharing…" : "Share publicly"}</Button>}
        </>
      )}
      {err && <p role="alert" className="basis-full text-[12.5px] text-disputed-deep">{err}</p>}
    </section>
  );
}
