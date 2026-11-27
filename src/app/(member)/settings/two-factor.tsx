"use client";
import { useState } from "react";
import type { Outcome } from "@/core/act";
import { ActForm } from "@/ui/ActForm";
import { Button, Field, Input, Meta } from "@/ui/prim";
import { enable2faAction, confirm2faAction, disable2faAction, recoveryCodesAction } from "@/app/_actions/settings";

export function TwoFactor({ enabled, codesLeft = 0 }: { enabled: boolean; /** unused recovery codes (25 T-29) */ codesLeft?: number }) {
  const [setup, setSetup] = useState<{ qr: string; secret: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  if (codes) {
    return (
      <div>
        <Meta>Recovery codes</Meta>
        <p className="text-[13px] text-ink-2 mt-2">Shown once. Each works one time if you lose the authenticator.</p>
        <ul aria-label="Recovery codes" className="text-[13.5px] font-semibold tabular-nums tracking-[0.06em] grid grid-cols-2 gap-1 mt-3 max-w-[320px]">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
      </div>
    );
  }
  if (enabled) {
    return (
      <div className="grid gap-5">
        <div className="grid gap-2 max-w-[420px]">
          <Meta>Second factor · on</Meta>
          {/* how many recovery codes are left, and new ones without turning the factor off and on (25 T-29) */}
          <p className={`text-[13px] ${codesLeft <= 2 ? "text-disputed-deep font-semibold" : "text-ink-2"}`}>{codesLeft === 0 ? "No recovery codes left: make new ones, or a lost authenticator locks you out." : `${codesLeft} of 10 recovery codes left${codesLeft <= 2 ? ": make new ones soon" : ""}.`}</p>
          <ActForm action={recoveryCodesAction} submit="Make new recovery codes" tone="line" follow={false} onDone={(o) => { if (o.ok && o.shows) setCodes((o.shows as { recoveryCodes: string[] }).recoveryCodes); }}
            confirm={codesLeft ? `Make ten new codes? The ${codesLeft} you have stop working.` : undefined}>
            <Field label="Your password"><Input name="password" type="password" autoComplete="current-password" /></Field>
          </ActForm>
        </div>
        <ActForm action={disable2faAction} submit="Turn the second factor off" tone="line" className="max-w-[320px]">
          <div><Field label="Your password"><Input name="password" type="password" autoComplete="current-password" /></Field></div>
        </ActForm>
      </div>
    );
  }
  if (!setup) {
    return (
      <div>
        <Button type="button" tone="brand" onClick={async () => { const o: Outcome = await enable2faAction(); if (o.ok && o.shows) setSetup(o.shows as { qr: string; secret: string }); }}>Turn on a second factor</Button>
      </div>
    );
  }
  return (
    <div className="grid gap-3 max-w-[480px]">
      <Meta>Scan this in your authenticator</Meta>
      {/* drawn on the server as SVG, dark on white so it scans in either theme; the key below is the fallback (design/22 A14) */}
      {/* eslint-disable-next-line @next/next/no-img-element -- an inline SVG data address, nothing for next/image to optimise */}
      <img src={`data:image/svg+xml;utf8,${encodeURIComponent(setup.qr)}`} alt="QR code to add Pantara to your authenticator app" width={200} height={200} className="rounded-[10px] bg-white" />
      <p className="text-[12.5px] text-ink-3">Cannot scan it? Type this key into the app instead: <span className="font-semibold tabular-nums tracking-[0.06em] break-all select-all">{setup.secret}</span></p>
      <ActForm action={confirm2faAction} submit="Confirm" onDone={(o) => { if (o.ok && o.shows) setCodes((o.shows as { recoveryCodes: string[] }).recoveryCodes); }} follow={false}>
        <Field label="Six digits it shows"><Input name="code" inputMode="numeric" maxLength={6} /></Field>
        <Field label="Your password"><Input name="password" type="password" autoComplete="current-password" /></Field>
      </ActForm>
    </div>
  );
}
