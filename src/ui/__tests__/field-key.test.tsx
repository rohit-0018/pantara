// A Field's control keeps one identity whether a note (hint or error) is shown or not (2026-11-23): with no hint, it was the bare child
// until an error came and then a keyed clone, so React remounted the input as the error appeared or cleared and the caret was lost.
import { describe, it, expect } from "vitest";
import { isValidElement, type ReactElement } from "react";
import { described } from "../prim";

const el = (n: React.ReactNode): ReactElement => { if (!isValidElement(n)) throw new Error("not an element"); return n; };

describe("a field's control", () => {
  it("keeps its key when an error appears and clears, with or without a hint, and is described and marked only with a note", () => {
    const quiet = el(described(<input name="site" />, undefined, false));
    const hinted = el(described(<input name="site" />, "f-hint", false));
    const wrong = el(described(<input name="site" />, "f-err", true));
    expect(hinted.key).toBe(quiet.key);
    expect(wrong.key).toBe(quiet.key);
    const props = (e: ReactElement) => e.props as Record<string, unknown>;
    expect(props(quiet)["aria-describedby"]).toBeUndefined();
    expect(props(quiet)["aria-invalid"]).toBeUndefined();
    expect(props(hinted)["aria-describedby"]).toBe("f-hint");
    expect(props(wrong)).toMatchObject({ "aria-describedby": "f-err", "aria-invalid": true });
  });
});
