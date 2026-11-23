import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MODELS, ModelPick } from "../ui/ModelPick";

describe("Studio model picker", () => {
  // @spec Kirill review 2026-11-22 · Model selection: Opus beside Sonnet, ordered by credit use, suggested and lower cost marked
  it("lists Opus beside Sonnet, cheapest first, with one Suggested and the cheapest marked Lower cost", () => {
    expect(MODELS.map((m) => m.name)).toContain("Claude Opus");
    expect(MODELS.map((m) => m.use)).toEqual([...MODELS.map((m) => m.use)].sort((a, z) => a - z));
    expect(MODELS.filter((m) => m.tag === "Suggested").map((m) => m.key)).toEqual(["sonnet"]);
    expect(MODELS[0]!.tag).toBe("Lower cost");
  });

  it("shows the suggested model closed by default and never a model's id", () => {
    const html = renderToStaticMarkup(<ModelPick />);
    expect(html).toContain("Model: Claude Sonnet");
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toMatch(/claude-[a-z]+-\d/);
  });
});
