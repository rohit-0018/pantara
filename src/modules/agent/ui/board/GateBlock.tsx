"use client";
// A test row's gate on its brick (client feedback 2026-11-29, "kill gates"): what is counted, the figure that says go, and what the member
// recorded; the owner records the result here, which opens the rows after it for posting or keeps them closed.
import { ActForm } from "@/ui/ActForm";
import { decideGateAction } from "@/app/_actions/studio";

export type Gate = { measure: string; pass: string; result?: "passed" | "failed" | null };
const SAYS = { passed: "Passed: the jobs after it can be posted.", failed: "Did not pass: the jobs after it stay closed until the plan changes or a new test passes." } as const;

export function GateBlock({ gate, seq, planId, unlocks }: { gate: Gate; seq: number; /** the owner's plan, when they may record a result */ planId?: string; unlocks: number }) {
  return (
    <section aria-label="Test before spending" className="grid gap-2 rounded-[14px] border border-line p-3">
      <span className="text-[12px] font-semibold text-ink-3">Test before spending{unlocks ? ` · ${unlocks} job${unlocks === 1 ? "" : "s"} wait${unlocks === 1 ? "s" : ""} on it` : ""}</span>
      <p className="text-[13px] text-ink leading-[1.5]"><b className="font-semibold">{gate.measure}</b> · passes at {gate.pass}</p>
      {gate.result && <p className={`text-[12.5px] font-semibold ${gate.result === "passed" ? "text-verified-deep" : "text-disputed-deep"}`} aria-live="polite">{SAYS[gate.result]}</p>}
      {planId && (
        <div className="flex flex-wrap gap-2">
          {gate.result !== "passed" && <ActForm action={decideGateAction} submit="It passed" tone="dark" follow={false} className="[&>div]:mt-0"><input type="hidden" name="planId" value={planId} /><input type="hidden" name="seq" value={seq} /><input type="hidden" name="passed" value="yes" /></ActForm>}
          {gate.result !== "failed" && <ActForm action={decideGateAction} submit="It did not pass" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="planId" value={planId} /><input type="hidden" name="seq" value={seq} /><input type="hidden" name="passed" value="no" /></ActForm>}
        </div>
      )}
    </section>
  );
}
