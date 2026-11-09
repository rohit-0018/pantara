"use client";
// Running one Pantara AI act from a button (not a form), and handing the browser a file (client feedback 2026-11-08).
import type { Outcome } from "@/core/act";
import type { FormAction } from "@/ui/ActForm";
import { newOp } from "@/ui/ActForm";
import { OP_FIELD, AS_FIELD } from "@/core/op-field";

export async function send(action: FormAction, fields: Record<string, string | string[]>, as: string): Promise<Outcome> {
  const d = new FormData();
  for (const [k, v] of Object.entries(fields)) for (const x of Array.isArray(v) ? v : [v]) d.append(k, x);
  d.set(OP_FIELD, newOp()); d.set(AS_FIELD, as);
  return action(null, d).catch(() => ({ ok: false as const, refused: true as const, says: "That did not go through. Check your connection and try again.", code: "network" }));
}

export function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.rel = "noopener";
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A file name from a title: letters, digits and dashes. */
export const fileName = (title: string, ext: string) => `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "pantara-ai"}.${ext}`;
