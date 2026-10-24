"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { uploadDocument, removeDocument, uploadImage, removeImage, declareLicence, confirmLicence } from "@/modules/records/acts/documents";
import { setVisibility, setSections, setHeadline, pinJob, unpinJob, hideJob, unhideJob, setScoreAudience, setScoreDetail, toggleViewers, attachPersonalProfile } from "@/modules/records/acts/looks";
import { makeCredential, revokeCredential } from "@/modules/records/acts/credentials";
import { SECTIONS } from "@/modules/records/schema";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };
async function fileOf(d: FormData, k: string): Promise<Buffer | undefined> {
  const f = d.get(k);
  if (!f || typeof f === "string" || !("arrayBuffer" in f)) return undefined;
  return Buffer.from(await f.arrayBuffer());
}

export async function uploadDocumentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return uploadDocument({ kind: str(d, "kind"), title: str(d, "title"), issuedBy: opt(d, "issuedBy"), validUntil: opt(d, "validUntil") ?? null, file: await fileOf(d, "file") });
}
export async function removeDocumentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeDocument({ documentId: str(d, "documentId") }); }
export async function removeImageAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeImage({ kind: str(d, "kind") }); }
export async function uploadImageAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return uploadImage({ kind: str(d, "kind"), file: await fileOf(d, "file") }); }
export async function declareLicenceAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return declareLicence({ kind: str(d, "kind"), number: str(d, "number"), documentId: opt(d, "documentId") ?? null }); }
export async function confirmLicenceAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return confirmLicence({ licenceId: str(d, "licenceId") }); }
export async function setVisibilityAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setVisibility({ field: str(d, "field"), audience: str(d, "audience") }); }
export async function setSectionsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const order = (str(d, "order") ?? "").split(",").map((s) => s.trim()).filter((s) => (SECTIONS as readonly string[]).includes(s));
  const shown = new Set(d.getAll("shown").map(String));
  const all = [...order, ...SECTIONS.filter((s) => !order.includes(s))];
  return setSections({ sections: all.map((section) => ({ section, shown: shown.has(section) })) });
}
export async function setHeadlineAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setHeadline({ headline: str(d, "headline") ?? "", summary: str(d, "summary") ?? "" }); }
export async function pinJobAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return pinJob({ jobId: str(d, "jobId") }); }
export async function unpinJobAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return unpinJob({ jobId: str(d, "jobId") }); }
export async function hideJobAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return hideJob({ jobId: str(d, "jobId") }); }
export async function unhideJobAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return unhideJob({ jobId: str(d, "jobId") }); }
export async function setScoreAudienceAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setScoreAudience({ audience: str(d, "audience") }); }
export async function setScoreDetailAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setScoreDetail({ detail: str(d, "detail") }); }
export async function toggleViewersAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return toggleViewers({ on: d.get("on") === "on" }); }
export async function attachProfileAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return attachPersonalProfile({ on: d.get("on") === "on" }); }
export async function makeCredentialAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return makeCredential({ fields: d.getAll("fields").map(String), expiresInDays: opt(d, "expiresInDays") }); }
export async function revokeCredentialAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return revokeCredential({ credentialId: str(d, "credentialId") }); }
