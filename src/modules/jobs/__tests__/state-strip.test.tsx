import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StateStrip } from "../ui/StateStrip";

describe("the state strip agrees with the terms (27 R-2)", () => {
  it("an open job that holds money on acceptance never says no funds are held, whether or not the reader is shown the money", () => {
    const stranger = renderToStaticMarkup(<StateStrip state="open" holdsFunds={false} noHold={false} />);
    expect(stranger).not.toContain("no funds held");
    expect(stranger).not.toContain("Settled");
    const side = renderToStaticMarkup(<StateStrip state="open" holdsFunds noHold={false} />);
    expect(side).not.toContain("no funds held");
  });

  it("a job whose terms hold nothing says both ticks close it", () => {
    expect(renderToStaticMarkup(<StateStrip state="open" holdsFunds={false} noHold />)).toContain("no funds held: both ticks close it");
    expect(renderToStaticMarkup(<StateStrip state="open" holdsFunds={false} />)).toContain("no funds held"); // the default follows holdsFunds
  });
});
