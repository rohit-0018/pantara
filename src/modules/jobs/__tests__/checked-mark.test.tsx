// A raise in Capital is marked as checked (Capital Tab: raises inside the tab marked as checked); other jobs are not.
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { JobMarks } from "../ui/market/MarketCard";

describe("Checked by Pantara", () => {
  it("is on a raise, says what was checked and that it is not advice, and is on no other job", () => {
    // @spec docs/Pantara-Capital-Tab.pdf · raises inside the tab marked as checked
    const html = renderToStaticMarkup(<JobMarks funded={false} raise />);
    expect(html).toContain("Checked by Pantara"); expect(html).toContain("Not advice and not a rating");
    expect(renderToStaticMarkup(<JobMarks funded={false} />)).toBe("");
  });
});
