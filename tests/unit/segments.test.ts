import { describe, it, expect } from "vitest";
import { orderedText, pauseDetector, rms } from "@/modules/agent/ui/segments";

const run = (levels: number[], step = 100) => { const d = pauseDetector(); let at = -1; levels.forEach((l, i) => { if (at < 0 && d.push(l, i * step) === "cut") at = i * step; }); return { at, spoke: d.spoke }; };
const loud = (n: number) => Array(n).fill(0.2), quiet = (n: number) => Array(n).fill(0);

describe("the pause detector", () => {
  it("cuts after 600 ms of quiet that follows a second of speech", () => { expect(run([...loud(12), ...quiet(10)])).toEqual({ at: 1700, spoke: true }); });
  it("does not cut on a short word then quiet", () => { expect(run([...loud(5), ...quiet(10)]).at).toBe(-1); });
  it("cuts at twelve seconds of unbroken speech", () => { expect(run(loud(130)).at).toBe(12000); });
  it("calls a silent phrase silent", () => { expect(run(quiet(50))).toEqual({ at: -1, spoke: false }); });
  it("starts again after reset", () => { const d = pauseDetector(); d.push(0.2, 0); d.push(0.2, 400); d.reset(); expect(d.spoke).toBe(false); });
  it("reads the level from analyser bytes", () => { expect(rms(new Uint8Array(8).fill(128))).toBe(0); expect(rms(new Uint8Array(8).fill(255))).toBeGreaterThan(0.9); });
});

describe("ordered text", () => {
  it("lands phrases in order and waits for one that is late", () => {
    expect(orderedText("Hi", ["one", "two"])).toBe("Hi one two");
    expect(orderedText("Hi", ["one", undefined, "three"])).toBe("Hi one");
    expect(orderedText("", ["", "two"])).toBe("two");
  });
});
