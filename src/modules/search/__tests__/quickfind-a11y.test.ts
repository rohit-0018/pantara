import { describe, it, expect, vi, afterEach } from "vitest";
import { trapTab } from "../ui/QuickFind";

// Quick find keeps Tab inside itself (25 X-2)
describe("quick find traps the keyboard", () => {
  afterEach(() => vi.unstubAllGlobals());
  const make = () => {
    const els = ["close", "input", "place"].map((n) => ({ n, focus: vi.fn() }));
    const root = { querySelectorAll: () => els, contains: (x: unknown) => els.includes(x as never) } as unknown as HTMLElement;
    return { els, root };
  };
  const key = (shiftKey: boolean, k = "Tab") => ({ key: k, shiftKey, preventDefault: vi.fn() });

  it("Tab on the last stop goes round to the first, Shift+Tab on the first to the last", () => {
    const { els, root } = make();
    vi.stubGlobal("document", { activeElement: els[2] });
    const e = key(false); trapTab(e, root);
    expect(e.preventDefault).toHaveBeenCalled(); expect(els[0]!.focus).toHaveBeenCalled();
    vi.stubGlobal("document", { activeElement: els[0] });
    const s = key(true); trapTab(s, root);
    expect(s.preventDefault).toHaveBeenCalled(); expect(els[2]!.focus).toHaveBeenCalled();
  });
  it("leaves a Tab in the middle, and any other key, alone", () => {
    const { els, root } = make();
    vi.stubGlobal("document", { activeElement: els[1] });
    const e = key(false); trapTab(e, root);
    expect(e.preventDefault).not.toHaveBeenCalled();
    const x = key(false, "a"); trapTab(x, root);
    expect(x.preventDefault).not.toHaveBeenCalled();
  });
  it("pulls focus back in when it has slipped behind the dialog", () => {
    const { els, root } = make();
    vi.stubGlobal("document", { activeElement: { n: "page behind" } });
    const e = key(false); trapTab(e, root);
    expect(e.preventDefault).toHaveBeenCalled(); expect(els[0]!.focus).toHaveBeenCalled();
  });
});
