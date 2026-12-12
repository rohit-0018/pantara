// The venture brief's shape (design/39): its sections, what a hired worker may be shown, and the text the model reads.
import { z } from "zod";

/** The sections the owner writes and Pantara AI proposes changes to, with their caps (0119). */
export const SECTIONS = { what: 1500, audience: 1500, positioning: 1500, brand_name: 120, voice: 800 } as const;
export type Section = keyof typeof SECTIONS;
export const SECTION_KEYS = ["what", "audience", "positioning", "brand_name", "voice"] as const satisfies readonly Section[];
/** What a company holding one of the project's jobs may be shown, section by section; the owner chooses. */
export const SHAREABLE = ["what", "audience", "positioning", "brand_name", "voice", "decisions", "links"] as const;
export type Shareable = (typeof SHAREABLE)[number];
export const SHARED_BY_DEFAULT: Shareable[] = ["what", "audience", "positioning", "brand_name", "voice", "links"];
export const DECISIONS = 30, DECISION_CHARS = 300;

export const LABEL: Record<Shareable | "decision", string> = {
  what: "What it is", audience: "Audience", positioning: "Positioning", brand_name: "Brand name", voice: "Voice",
  decisions: "Decisions made", decision: "A decision", links: "Links",
};

const text = (max: number) => z.string().trim().max(max).transform((s) => s || null).nullable().optional();

export const EditVentureBriefInput = z.object({
  projectId: z.string().uuid(),
  what: text(SECTIONS.what), audience: text(SECTIONS.audience), positioning: text(SECTIONS.positioning),
  brandName: text(SECTIONS.brand_name), voice: text(SECTIONS.voice),
  decisions: z.array(z.string().trim().max(DECISION_CHARS)).max(DECISIONS).optional(),
  shared: z.array(z.enum(SHAREABLE)).max(SHAREABLE.length).optional(),
});
export type EditVentureBriefInput = z.input<typeof EditVentureBriefInput>;

export const ProposeVentureBriefInput = z.object({
  projectId: z.string().uuid(),
  section: z.enum(["what", "audience", "positioning", "brand_name", "voice", "decision"]),
  body: z.string().trim().min(1).max(1500),
  why: z.string().trim().max(300).optional(),
});

export const DecideVentureBriefInput = z.object({ proposalId: z.string().uuid(), accept: z.boolean() });

/** The project's standing instructions for Pantara AI (0134): the owner's own directions, followed in every conversation about the project and
 *  every piece made for it. Never one of the shareable sections, and set only on the project page, never by the model (agent/tiers). */
export const INSTRUCTIONS_CHARS = 2000;
export const SetProjectInstructionsInput = z.object({ projectId: z.string().uuid(), instructions: text(INSTRUCTIONS_CHARS) });
export type SetProjectInstructionsInput = z.input<typeof SetProjectInstructionsInput>;

export type Decision = { text: string; at: string };
export const decisionsOf = (v: unknown): Decision[] =>
  Array.isArray(v) ? v.flatMap((d) => (d && typeof d === "object" && typeof (d as Decision).text === "string" ? [{ text: (d as Decision).text, at: String((d as Decision).at ?? "") }] : [])) : [];

export type VentureBrief = {
  what: string | null; audience: string | null; positioning: string | null; brandName: string | null; voice: string | null;
  decisions: Decision[]; links: string[]; shared: Shareable[]; updatedAt: Date | null;
  /** the owner's standing instructions for Pantara AI on this project; private to the project's company */
  instructions: string | null;
};

/** The brief as the model reads it: only what is written, each section named; empty when nothing is. */
export function briefText(b: Pick<VentureBrief, "what" | "audience" | "positioning" | "brandName" | "voice" | "decisions" | "links">): string {
  const lines = [
    b.what && `${LABEL.what}: ${b.what}`, b.audience && `${LABEL.audience}: ${b.audience}`, b.positioning && `${LABEL.positioning}: ${b.positioning}`,
    b.brandName && `${LABEL.brand_name}: ${b.brandName}`, b.voice && `${LABEL.voice}: ${b.voice}`,
    b.decisions.length > 0 && `${LABEL.decisions}:\n${b.decisions.map((d) => `- ${d.text}`).join("\n")}`,
    b.links.length > 0 && `${LABEL.links}: ${b.links.join(", ")}`,
  ].filter(Boolean);
  return lines.join("\n");
}
