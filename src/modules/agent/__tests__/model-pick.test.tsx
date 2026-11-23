import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ModelPick } from "../ui/ModelPick";
const choices = [{ id: "anthropic/claude-sonnet-5.5", label: "Claude Sonnet 5.5", times: 1 }, { id: "anthropic/claude-opus-5", label: "Claude Opus 5", times: 3 }, { id: "anthropic/claude-haiku-5", label: "Claude Haiku 5", times: 0.5 }];
describe("Studio model picker", () => {
  // @spec Kirill review 2026-11-22 · Model selection: Opus beside Sonnet, ordered by credit use, suggested and lower cost marked
  it("shows the server's first model closed by default, with its credit use, and never a model's id", () => {
    const html = renderToStaticMarkup(<ModelPick choices={choices} initial="" />);
    expect(html).toContain("Model: Claude Sonnet 5.5"); expect(html).toContain('aria-expanded="false"'); expect(html).toContain("Credit use 2 of 3");
    expect(html).not.toMatch(/>[^<]*claude-[a-z]+-\d/);
  });
  it("keeps the pick and offers nothing to pick with one model", () => {
    expect(renderToStaticMarkup(<ModelPick choices={choices} initial="anthropic/claude-opus-5" />)).toContain("Model: Claude Opus 5");
    expect(renderToStaticMarkup(<ModelPick choices={choices.slice(0, 1)} initial="" />)).toBe("");
  });
});
