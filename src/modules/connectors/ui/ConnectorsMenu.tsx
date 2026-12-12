"use client";
// Connectors beside the message box, as in Claude (client 2026-12-12): every app the member can connect, each switched on or off for their
// chats, with whether Pantara AI reads it without asking or asks first. Connecting and removing an app live in Settings → Connected apps.
import { useEffect, useId, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setConnectorPrefsAction } from "@/app/_actions/connectors";
import type { AppView } from "../apps";

const pill = "tap-44 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[12px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const DOT: Record<AppView["state"], string> = { on: "bg-d-gr", setup: "bg-delivered", reconnect: "bg-delivered", off: "bg-line" };

/** A switch that says what it does, for a screen reader as for the eye. */
function Switch({ on, label, onChange, disabled }: { on: boolean; label: string; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors motion-reduce:transition-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${on ? "bg-brand" : "bg-line"}`}>
      <span aria-hidden className={`inline-block size-4 rounded-full bg-surface shadow transition-transform motion-reduce:transition-none ${on ? "translate-x-[18px]" : "translate-x-0.5"}`} />
    </button>
  );
}

export function AppRow({ a, compact }: { a: AppView; compact?: boolean }) {
  const router = useRouter();
  const [prefs, setPrefs] = useState(a.prefs);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const change = (c: { enabled?: boolean; reads?: "auto" | "ask" }) => {
    const before = prefs;
    setPrefs({ ...prefs, ...c }); setErr(null);
    start(async () => { const o = await setConnectorPrefsAction(a.app, c); if (!o.ok) { setPrefs(before); setErr(o.says); } else router.refresh(); });
  };
  const connected = a.state !== "off";
  return (
    <li className={`grid gap-2 ${compact ? "py-2.5" : "rounded-[14px] bg-sunk px-4 py-3"}`}>
      <div className="flex items-center gap-2.5 min-w-0">
        <span aria-hidden className={`size-2 shrink-0 rounded-full ${DOT[a.state]}`} />
        <span className="grid min-w-0 flex-1">
          <b className="text-[13.5px] font-semibold text-ink">{a.name}</b>
          <span className="text-[12px] text-ink-2 [overflow-wrap:anywhere]">{a.says}</span>
        </span>
        {connected
          ? <Switch on={prefs.enabled} label={`Use ${a.name} in chats`} disabled={pending} onChange={(v) => change({ enabled: v })} />
          // a plain link: Connect goes to a server route that leaves for the app's own consent screen
          : a.connect && <a href={a.connect} className="shrink-0 h-8 px-3 rounded-full bg-ink text-paper text-[12.5px] font-semibold inline-flex items-center hover:opacity-90 focus-visible:outline-2 focus-visible:outline-brand">Connect</a>}
        {a.state === "reconnect" && a.connect && <a href={a.connect} className="shrink-0 h-8 px-3 rounded-full border border-line text-[12.5px] font-semibold inline-flex items-center hover:bg-sunk">Reconnect</a>}
      </div>
      {connected && prefs.enabled && (
        <label className="flex items-center justify-between gap-3 pl-[18px] text-[12.5px] text-ink-2">
          <span>Ask before reading {a.name}</span>
          <Switch on={prefs.reads === "ask"} label={`Ask before reading ${a.name}`} disabled={pending} onChange={(v) => change({ reads: v ? "ask" : "auto" })} />
        </label>
      )}
      {err && <p role="alert" className="pl-[18px] text-[12px] text-disputed-deep">{err}</p>}
    </li>
  );
}

export function ConnectorsMenu({ apps }: { apps: AppView[] }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); wrap.current?.querySelector<HTMLButtonElement>("button")?.focus(); } };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  if (!apps.length) return null;
  const on = apps.filter((a) => a.state === "on" && a.prefs.enabled).length;
  const warn = apps.some((a) => a.state === "reconnect" || a.state === "setup");
  return (
    <div ref={wrap} className="sm:relative shrink-0">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={`${id}-menu`} aria-label={`Connectors: ${on} on`} className={`${pill} ${open ? "bg-sunk text-ink" : ""}`}>
        <span className="relative grid place-items-center size-4" aria-hidden>
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M6 10 10 6M5 7.5 3.8 8.7a2.5 2.5 0 0 0 3.5 3.5L8.5 11M11 8.5l1.2-1.2a2.5 2.5 0 0 0-3.5-3.5L7.5 5" /></svg>
          {(on > 0 || warn) && <span className={`absolute -right-0.5 -bottom-0.5 size-[7px] rounded-full ring-2 ring-surface ${warn ? "bg-delivered" : "bg-d-gr"}`} />}
        </span>
        <span className="max-sm:sr-only">Connectors{on ? ` · ${on}` : ""}</span>
      </button>
      {open && (
        <div id={`${id}-menu`} className="arrive absolute bottom-full inset-x-0 sm:inset-x-auto sm:left-0 z-30 mb-2 sm:w-[340px] rounded-[18px] border border-line bg-paper p-4 shadow-[0_12px_40px_-12px_rgba(29,19,32,0.35)]">
          <b className="text-[13.5px] font-semibold text-ink">Connectors</b>
          <p className="mt-0.5 text-[12px] text-ink-3">Pantara AI reads these when it helps. Nothing is sent until you press Send.</p>
          <ul className="mt-1 grid divide-y divide-line">{apps.map((a) => <AppRow key={a.app} a={a} compact />)}</ul>
          <Link href="/settings#connections" className="mt-2 h-9 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink grid place-items-center hover:bg-sunk focus-visible:outline-2 focus-visible:outline-brand">Manage connectors</Link>
        </div>
      )}
    </div>
  );
}
