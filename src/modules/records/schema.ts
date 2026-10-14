import { z } from "zod";
import { HIDEABLE_FIELDS } from "@/core/visibility";

export const UploadDocumentInput = z.object({ kind: z.enum(["licence", "certificate", "insurance", "other"]), title: z.string().trim().min(2).max(160), issuedBy: z.string().trim().max(160).optional(), validUntil: z.coerce.date().optional().nullable() });
export const UploadImageInput = z.object({ kind: z.enum(["logo", "photo"]) });
export const DeclareLicenceInput = z.object({ kind: z.string().trim().min(2).max(60), number: z.string().trim().min(2).max(120), documentId: z.string().uuid().optional().nullable() });
export const LicenceIdInput = z.object({ licenceId: z.string().uuid() });
export const SetVisibilityInput = z.object({ field: z.enum(HIDEABLE_FIELDS), audience: z.enum(["public", "members", "counterparties", "nobody"]) });
export const SECTIONS = ["about", "deliveries", "score", "documents", "vouches", "people"] as const;
export const SetSectionsInput = z.object({ sections: z.array(z.object({ section: z.enum(SECTIONS), shown: z.boolean() })).min(1) });
export const SetHeadlineInput = z.object({ headline: z.string().trim().max(160), summary: z.string().trim().max(600) });
export const JobIdInput = z.object({ jobId: z.string().uuid() });
export const SetScoreAudienceInput = z.object({ audience: z.enum(["public", "members", "counterparties"]) });
export const ToggleInput = z.object({ on: z.boolean() });
export const MakeCredentialInput = z.object({ fields: z.array(z.enum(["name", "score", "deliveries", "fields", "licences", "identity"])).min(1), expiresInDays: z.coerce.number().int().min(1).max(365).optional() });
export const CredentialIdInput = z.object({ credentialId: z.string().uuid() });
