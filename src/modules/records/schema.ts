import { z } from "zod";
import { untilDate } from "@/modules/jobs/schema";
import { HIDEABLE_FIELDS } from "@/core/visibility";

export const UploadDocumentInput = z.object({ kind: z.enum(["licence", "certificate", "insurance", "other"]), title: z.string().trim().min(2).max(160), issuedBy: z.string().trim().max(160).optional(), validUntil: untilDate("The valid-until date").optional().nullable() }); // an expired document is not attached as current (25 I-8)
export const UploadImageInput = z.object({ kind: z.enum(["logo", "photo"]) });
export const DeclareLicenceInput = z.object({ kind: z.string().trim().min(2).max(60), number: z.string().trim().min(2).max(120), documentId: z.string().uuid().optional().nullable() });
export const LicenceIdInput = z.object({ licenceId: z.string().uuid() });
export const DocumentIdInput = z.object({ documentId: z.string().uuid() });
export const SetVisibilityInput = z.object({ field: z.enum(HIDEABLE_FIELDS), audience: z.enum(["public", "members", "counterparties", "nobody"]) });
/** The record's sections in the order a member may set. The score is not one of them: it always sits under the hero, so an order
 *  position for it meant nothing (walkthrough B7). */
export const SECTIONS = ["about", "deliveries", "documents", "vouches", "people"] as const;
export type Section = (typeof SECTIONS)[number];
/** Computed by Pantara, so never hidden selectively to flatter (SPEC §How a record looks · 11, U6): the delivery history with its
 *  figures and concentration. A member may move it, never hide it; a stored "hidden" for it is ignored on every read. */
export const COMPUTED_SECTIONS: readonly Section[] = ["deliveries"];
export const SECTION_WORDS: Record<Section, string> = { about: "About", deliveries: "Delivered work", documents: "Attached documents", vouches: "Vouches", people: "People" };
/** Stored order, read back: unknown sections dropped (an old "score" row), missing ones added shown, computed ones always shown. */
export function sectionOrder(stored: { section: string; position: number; shown: boolean }[]): { section: Section; position: number; shown: boolean }[] {
  const known = stored.filter((s): s is { section: Section; position: number; shown: boolean } => (SECTIONS as readonly string[]).includes(s.section));
  const all = [...known, ...SECTIONS.filter((s) => !known.some((k) => k.section === s)).map((section) => ({ section, position: 99, shown: true }))];
  return all.map((s, i) => ({ section: s.section, position: i, shown: s.shown || COMPUTED_SECTIONS.includes(s.section) }));
}
/** The sections a record draws for a viewer, in the member's order; one switched off is left out for all but the company itself (SPEC §How a record looks · 1, U1; QA W3-4). */
export const drawnSections = (order: { section: Section; shown: boolean }[], self: boolean): Section[] => order.filter((s) => self || s.shown).map((s) => s.section);
/** Who confirmed a licence, in words: "Ada Okafor of Heron Audit Ltd", or the company alone for a person who never gave a name. */
export function confirmerWords(person: string | null | undefined, company: string | null | undefined): string | null {
  const p = person?.trim(); const c = company?.trim();
  return p && c && p !== c ? `${p} of ${c}` : p || c || null;
}
export const SetSectionsInput = z.object({ sections: z.array(z.object({ section: z.enum(SECTIONS), shown: z.boolean() })).min(1) });
export const SetHeadlineInput = z.object({ headline: z.string().trim().max(160), summary: z.string().trim().max(600) });
export const JobIdInput = z.object({ jobId: z.string().uuid() });
export const SetScoreAudienceInput = z.object({ audience: z.enum(["public", "members", "counterparties"]) });
/** What others read of the Trust Score: the figure with how it is made, or the figure alone (0047). */
export const SetScoreDetailInput = z.object({ detail: z.enum(["full", "score"]) });
export const ToggleInput = z.object({ on: z.boolean() });
export const MakeCredentialInput = z.object({ fields: z.array(z.enum(["name", "score", "deliveries", "fields", "licences", "identity"])).min(1), expiresInDays: z.coerce.number().int().min(1).max(365).optional() });
export const CredentialIdInput = z.object({ credentialId: z.string().uuid() });
