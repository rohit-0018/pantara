// @spec QA 17 Dec P145-15 · opening the Dock reads its Studio once, after the page's own conversation is known
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const dock = readFileSync(path.resolve(__dirname, "../ui/Dock.tsx"), "utf8");

describe("the Dock's Studio read (QA 17 Dec P145-15)", () => {
  it("waits for the page to be read and never asks twice for the same conversation", () => {
    expect(dock).toMatch(/useState<\{ id: string \| null; name: string \} \| null \| undefined>\(undefined\)/);
    expect(dock).toMatch(/bound === undefined \|\| asked\.current === want\) return;\s+asked\.current = want;/);
    expect(dock).toMatch(/\}, \[open, record, bound\]\);/);
  });
});
