"use client";
import { useState } from "react";
import type { Outcome } from "@/core/act";
import { ActForm } from "@/ui/ActForm";
import { Button, Field, Input, Meta } from "@/ui/prim";
import { enable2faAction, confirm2faAction, disable2faAction } from "@/app/_actions/settings";

export function TwoFactor({ enabled }: { enabled: boolean }) {
  const [setup, setSetup] = useState<{ qr: string; secret: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  if (codes) {
    return (
      <div>
        <Meta>Second factor on · recovery codes</Meta>
        <p className="text-[13px] text-ink-2 mt-2">Shown once. Each works one time if you lose the authenticator.</p>
        <ul className="font-mono text-[13px] grid grid-cols-2 gap-1 mt-3 max-w-[320px]">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
      </div>
    );
  }
  if (enabled) {
    return (
      <ActForm action={disable2faAction} submit="Turn the second factor off" tone="line" className="max-w-[320px]">
        <Meta>Second factor · on</Meta>
        <div className="mt-2"><Field label="Your password"><Input name="password" type="password" /></Field></div>
      </ActForm>
    );
  }
  if (!setup) {
    return (
      <div>
        <Meta>Second factor · off</Meta>
        <Button type="button" tone="quiet" size="sm" className="mt-2" onClick={async () => { const o: Outcome = await enable2faAction(); if (o.ok && o.shows) setSetup(o.shows as { qr: string; secret: string }); }}>Turn on a second factor</Button>
      </div>
    );
  }
  return (
    <div className="grid gap-3 max-w-[480px]">
      <Meta>Scan this in your authenticator</Meta>
      {/* drawn on the server as SVG, dark on white so it scans in either theme; the key below is the fallback (design/22 A14) */}
      {/* eslint-disable-next-line @next/next/no-img-element -- an inline SVG data address, nothing for next/image to optimise */}
      <img src={`data:image/svg+xml;utf8,${encodeURIComponent(setup.qr)}`} alt="QR code to add Pantara to your authenticator app" width={200} height={200} className="rounded-[10px] bg-white" />
      <p className="text-[12.5px] text-ink-3">Cannot scan it? Type this key into the app instead: <span className="font-mono break-all select-all">{setup.secret}</span></p>
      <ActForm action={confirm2faAction} submit="Confirm" onDone={(o) => { if (o.ok && o.shows) setCodes((o.shows as { recoveryCodes: string[] }).recoveryCodes); }} follow={false}>
        <Field label="Six digits it shows"><Input name="code" inputMode="numeric" maxLength={6} /></Field>
        <Field label="Your password"><Input name="password" type="password" autoComplete="current-password" /></Field>
      </ActForm>
    </div>
  );
}
