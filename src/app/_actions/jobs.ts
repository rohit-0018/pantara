"use server";
import type { Outcome } from "@/core/act";
import { toMinor } from "@/core/money";
import { bodyFrom } from "@/modules/jobs/form";
import { post, saveDraft, deleteDraft, edit, withdraw, repost, saveTemplate, deleteTemplate, postFromTemplate } from "@/modules/jobs/acts/post";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };

export async function postAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  const body = bodyFrom(d);
  if (body.price === "x") return { ok: false, refused: true, says: "price: write a number with up to two decimals, like 1250 or 1250.50", code: "input" };
  return post({ ...body, draftId: opt(d, "draftId"), templateId: opt(d, "templateId"), projectId: opt(d, "projectId") });
}
export async function saveDraftAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  const body = bodyFrom(d);
  return saveDraft({ draftId: opt(d, "draftId"), body: { ...body, price: str(d, "price") ?? "" } });
}
export async function deleteDraftAction(_: Outcome | null, d: FormData): Promise<Outcome> { return deleteDraft({ draftId: str(d, "draftId") }); }
export async function editAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  const body = bodyFrom(d);
  if (body.price === "x") return { ok: false, refused: true, says: "price: write a number with up to two decimals", code: "input" };
  return edit({ ...body, jobId: str(d, "jobId") });
}
export async function withdrawAction(_: Outcome | null, d: FormData): Promise<Outcome> { return withdraw({ jobId: str(d, "jobId"), reason: str(d, "reason") }); }
export async function repostAction(_: Outcome | null, d: FormData): Promise<Outcome> { return repost({ jobId: str(d, "jobId"), deadline: opt(d, "deadline") ?? null }); }
export async function saveTemplateAction(_: Outcome | null, d: FormData): Promise<Outcome> { return saveTemplate({ jobId: str(d, "jobId"), name: str(d, "name") }); }
export async function deleteTemplateAction(_: Outcome | null, d: FormData): Promise<Outcome> { return deleteTemplate({ templateId: str(d, "templateId") }); }
export async function postFromTemplateAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  const price = opt(d, "price"); const minor = price ? toMinor(price) : undefined;
  return postFromTemplate({ templateId: str(d, "templateId"), deadline: opt(d, "deadline") ?? null, price: minor === null ? "x" : minor?.toString() });
}
