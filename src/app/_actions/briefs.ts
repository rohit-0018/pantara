"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { toMinor } from "@/core/money";
import { opFrom } from "@/core/op";
import { setBriefs, setAlert } from "@/modules/projects/acts/briefs";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function setBriefsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const which = str(d, "which"), on = str(d, "on") === "on";
  return setBriefs({ projectId: str(d, "projectId"), ...(which === "daily" ? { daily: on } : { weekly: on }) });
}
export async function setAlertAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const t = (str(d, "threshold") ?? "").trim();
  return setAlert({ projectId: str(d, "projectId"), kind: str(d, "kind"), on: str(d, "on") === "on", thresholdMinor: t === "" ? null : (toMinor(t)?.toString() ?? "x"), currency: str(d, "currency") || null });
}
