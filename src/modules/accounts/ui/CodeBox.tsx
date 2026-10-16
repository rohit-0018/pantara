"use client";
// The six-digit code as the one obvious thing to type into: large, spaced, centred, focused on arrival, digits only. On a test
// host, where no mail is sent, the code shown above can be dropped in with one press.
import { useState } from "react";
import { Field, Input } from "@/ui/prim";

export function CodeBox({ given }: { given?: string | null }) {
  const [v, setV] = useState("");
  return (
    <div className="grid gap-3">
      {given && (
        <div className="rounded-[14px] bg-brand-soft text-brand-deep px-4 py-3 text-[13.5px] flex items-center justify-between gap-3 flex-wrap">
          <span>A test host sends no email. Your code is <b className="font-mono text-[16px]">{given}</b>.</span>
          <button type="button" onClick={() => setV(given)} className="rounded-full bg-surface text-ink px-3.5 h-8 text-[13px] font-semibold hover:bg-line">Fill it in</button>
        </div>
      )}
      <Field label="Code">
        <Input name="code" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" pattern="\d{6}" maxLength={6} required autoFocus
          autoComplete="one-time-code" placeholder="······" /* dots, not digits: zeros read as a code already filled in */ className="font-mono text-[30px] tracking-[0.5em] text-center py-4 pl-[0.5em]" />
      </Field>
    </div>
  );
}
