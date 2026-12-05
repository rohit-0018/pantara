"use client";
// Gmail beside the composer as a pill like the model's, its account and Disconnect in a menu (owner 2026-12-05; client chat 2026-12-02).
import { useEffect, useId, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { disconnectGoogleAction } from "@/app/_actions/connectors";
import { ProviderMark } from "@/modules/accounts/ui/ProviderButtons";

export type ChipState = { state: "none" } | { state: "live" | "reconnect"; email: string };
const pill = "tap-44 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[12px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const Mark = ({ dot }: { dot?: string }) => (
  <span className="relative grid place-items-center size-4 [&>svg]:size-4">
    <ProviderMark id="google" />
    {dot && <span aria-hidden className={`absolute -right-0.5 -bottom-0.5 size-[7px] rounded-full ring-2 ring-surface ${dot}`} />}
  </span>
);

export function GoogleChip({ c, to = "/studio" }: { c: ChipState; to?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const wrap = useRef<HTMLDivElement>(null), shut = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = () => { clearTimeout(shut.current); setOpen(true); };
  const hide = () => { clearTimeout(shut.current); shut.current = setTimeout(() => setOpen(false), 200); }; // time to cross the gap to the card
  useEffect(() => () => clearTimeout(shut.current), []);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); wrap.current?.querySelector<HTMLButtonElement>("button")?.focus(); } };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const connect = `/api/connectors/google?to=${encodeURIComponent(to)}`;
  if (c.state === "none") return <a href={connect} className={pill} aria-label="Connect Gmail"><Mark /><span className="max-sm:sr-only">Connect Gmail</span></a>;
  if (c.state === "reconnect") return <a href={connect} className={pill.replace("text-ink-2", "text-delivered-deep")} aria-label={`Reconnect Gmail for ${c.email}`}><Mark dot="bg-delivered" /><span>Reconnect</span></a>;
  const off = () => start(async () => {
    const out = await disconnectGoogleAction(null, new FormData());
    setSaid(out.ok ? null : out.says); if (out.ok) setOpen(false); router.refresh();
  });
  return (
    <div ref={wrap} className="sm:relative shrink-0" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={(e) => { if (!wrap.current?.contains(e.relatedTarget as Node)) hide(); }}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={`${id}-menu`} aria-label={`Gmail connected as ${c.email}`} className={`${pill} ${open ? "bg-sunk text-ink" : ""}`}>
        <Mark dot="bg-d-gr" /><span className="max-sm:sr-only">Gmail</span>
      </button>
      {open && (
        <div id={`${id}-menu`} className="arrive absolute bottom-full inset-x-0 sm:inset-x-auto sm:left-0 z-30 mb-2 sm:w-[300px] rounded-[18px] border border-line bg-paper p-4 shadow-[0_12px_40px_-12px_rgba(29,19,32,0.35)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="grid place-items-center size-9 shrink-0 rounded-full bg-surface border border-line"><ProviderMark id="google" /></span>
            <span className="grid min-w-0"><b className="truncate text-[13.5px] font-semibold text-ink" title={c.email}>{c.email}</b><span className="text-[12px] font-semibold text-d-gr-deep">Gmail connected</span></span>
          </div>
          <ul className="mt-2.5 grid gap-1 text-[12.5px] text-ink-2">
            <li className="flex items-center gap-2"><span aria-hidden className="size-1.5 shrink-0 rounded-full bg-d-gr" />Reads mail only when you ask</li>
            <li className="flex items-center gap-2"><span aria-hidden className="size-1.5 shrink-0 rounded-full bg-d-gr" />Sends only when you press Send</li>
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link href="/settings#connectors" className="h-9 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink grid place-items-center hover:bg-sunk focus-visible:outline-2 focus-visible:outline-brand">Settings</Link>
            <button type="button" disabled={pending} onClick={off} className="h-9 inline-flex items-center justify-center rounded-full border border-line text-[12.5px] font-semibold text-disputed-deep hover:bg-sunk disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand">{pending ? "Disconnecting…" : "Disconnect"}</button>
          </div>
          {said && <p role="alert" className="mt-2 text-[12px] text-disputed-deep">{said}</p>}
        </div>
      )}
    </div>
  );
}
