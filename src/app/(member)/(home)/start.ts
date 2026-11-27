// What Home tells a company that is just starting (Kirill 2026-11-27: "imagine a new user comes on and gets onboarded: what info would be
// useful for them to see"): the few steps that open Pantara, each in a short line, and the work open in its own fields with the Market's
// address for exactly those jobs. Built from rows the page has already read; nothing here reads the database.
import type { InFields } from "@/modules/companies/ui/Overview";

export type Step = { done: boolean; what: string; why: string; href: string; act: string; alt?: { href: string; act: string } };
type Checks = { identity: "passed" | "started" | null; description: boolean; location: boolean; fields: boolean };

/** The steps after joining, in order; "Post or take a first job" is left to the Getting around card when it shows (it carries the doors). */
export function firstSteps(c: Checks, o: { onboarded: boolean; verified: boolean; solo: boolean; canPost: boolean; gettingAround: boolean }): Step[] {
  const missing = [!c.description && "a description", !c.location && "where you are", !c.fields && "your fields"].filter(Boolean).join(", ");
  return [
    // the few questions after joining come first: they fill the record and start the social card (client call 2026-10-19, items 16, 24)
    ...(!o.onboarded && o.verified ? [{ done: false, what: "Finish getting started", why: "What you came for and your sectors. Skip any.", href: "/start", act: "Start" }] : []),
    { done: o.verified, what: "Confirm your email", why: "Posting and messaging open with the code.", href: "/verify", act: "Enter the code" },
    { done: c.identity === "passed", what: "Get your identity checked", why: c.identity === "started" ? "Under review. You hear by email." : "Taking work needs it.", href: "/settings#verification", act: c.identity === "started" ? "See where it is" : "Start the check" },
    { done: c.description && c.location && c.fields, what: o.solo ? "Fill in your record" : "Fill in the company's record", why: `Add ${missing}. Each adds 5 to your score.`, href: "/settings#company", act: "Fill it in" },
    ...(o.gettingAround ? [] : [{ done: false, what: "Post or take a first job", why: "Your record starts with the first job both sides tick.", href: o.canPost ? "/jobs/new" : "/market", act: o.canPost ? "Post a job" : "Find work", alt: o.canPost ? { href: "/market", act: "Find work" } : undefined }]),
  ];
}

type Field = { id: string; name: string; hue_solid: string };

/** The work open in the company's fields: its worked and wanted fields and the sectors the person picked when joining (Capital has its own
 *  tab). `counts` is the Market's own count per field over the open market (marketFieldCounts), so the figure and the list it opens agree. */
export function inFieldsOf(fields: Field[], mine: string[], counts: Map<string, number>): InFields {
  const ids = [...new Set(mine)].filter((f) => f !== "CP" && fields.some((x) => x.id === f));
  const parts = fields.filter((f) => ids.includes(f.id) && (counts.get(f.id) ?? 0) > 0).map((f) => ({ id: f.id, name: f.name, solid: f.hue_solid, n: counts.get(f.id)! }))
    .sort((a, z) => z.n - a.n || a.name.localeCompare(z.name));
  return { picked: ids.length > 0, parts, n: parts.reduce((t, p) => t + p.n, 0), href: `/market?${new URLSearchParams({ field: parts.map((p) => p.id).join(",") })}` };
}
