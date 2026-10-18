"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { toMinor } from "@/core/money";
import { scan, postProposed } from "@/modules/seo/acts/scan";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
export async function scanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return scan({ site: str(d, "site"), markets: (str(d, "markets") ?? "").split(",").map((s) => s.trim()).filter(Boolean) }); }
export async function postProposedAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const minor = toMinor(str(d, "price") ?? "");
  if (minor === null) return { ok: false, refused: true, says: "price: write a number with up to two decimals", code: "input", field: "price" };
  return postProposed({ scanId: str(d, "scanId"), seqs: d.getAll("seqs").map(Number).filter(Number.isInteger), price: minor.toString() });
}
