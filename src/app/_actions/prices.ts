"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { toMinor } from "@/core/money";
import { saveView, deleteView, setAlert, removeAlert } from "@/modules/prices/acts/views";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };

export async function saveViewAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return saveView({ name: str(d, "name"), params: { field: opt(d, "field"), days: opt(d, "days"), sizeMin: opt(d, "min") ? toMinor(opt(d, "min")!)?.toString() : undefined, sizeMax: opt(d, "max") ? toMinor(opt(d, "max")!)?.toString() : undefined, currency: opt(d, "currency") } });
}
export async function deleteViewAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return deleteView({ viewId: str(d, "viewId") }); }
export async function setAlertAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const minor = toMinor(str(d, "threshold") ?? "");
  if (minor === null) return { ok: false, refused: true, says: "threshold: write a number with up to two decimals", code: "input", field: "threshold" };
  return setAlert({ fieldId: str(d, "fieldId"), metric: opt(d, "metric") ?? "p50", direction: str(d, "direction"), threshold: minor.toString(), currency: opt(d, "currency") ?? "GBP" });
}
export async function removeAlertAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeAlert({ alertId: str(d, "alertId") }); }
