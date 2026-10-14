"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { read, readAll, setPref } from "@/modules/notifications/acts/read";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function readAction(_: Outcome | null, d: FormData): Promise<Outcome> { return read({ id: str(d, "id") }); }
export async function readAllAction(_: Outcome | null, __: FormData): Promise<Outcome> { return readAll({}); }
export async function prefAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  return setPref({ category: str(d, "category"), product: d.get("product") === "on", email: str(d, "email") });
}
