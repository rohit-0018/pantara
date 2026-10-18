import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Criteria } from "../ui/post/Criteria";

describe("what done means, read by a screen reader (26 C-23; SPEC L631)", () => {
  it("each line has a <label> tied to its input", () => {
    const html = renderToStaticMarkup(<Criteria initial={[]} onChange={() => {}} />);
    const fors = [...html.matchAll(/<label for="([^"]+)"/g)].map((m) => m[1]);
    const ids = [...html.matchAll(/<input[^>]*id="([^"]+)"/g)].map((m) => m[1]);
    expect(fors).toHaveLength(2);
    expect(ids).toEqual(fors);
    expect(html).toContain("What done means, check 1 (required)");
  });
});
