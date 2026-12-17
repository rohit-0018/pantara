// A template's job as cut_templates.rows stores it (Checklist 32): the cut's own loose reading (core/engine/cut normaliseCut), so a price is
// whole units with the page it rests on, and Pantara AI's marking is its kind and hours. The seed writes this shape, and so do the operator's
// acts; normaliseCut turns it into a CutRow when a plan is cut.
import type { CutRow } from "@/core/ports/engine";

export type TemplateRow = Omit<CutRow, "estimate" | "ai"> & {
  /** whole units of the plan's currency (GBP for the platform's) */ estimate?: number;
  /** the url it rests on, or "N finished projects on this template" */ estimateSource?: string;
  aiKind?: string; aiWhat?: string | null; aiHours?: number | null; marketWeeks?: number | null;
};

/** A stored price in minor units, as a string, or null. */
export const minorOf = (r: Pick<TemplateRow, "estimate">): string | null => (typeof r.estimate === "number" && r.estimate > 0 ? String(Math.round(r.estimate * 100)) : null);
