// The pages whose sections and cards come in (the owner 2026-12-08: the client "hates when the page is absolutely static"), and the ones
// that keep their own motion. The motion itself runs in the browser on the Web Animations API, so the server's markup is never changed.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { movesOn } from "../PageMotion";

describe("page motion", () => {
  it("runs on every page restyled or trimmed on 2026-12-08", () => {
    for (const p of ["/projects", "/projects/P-RJAAAAH", "/seo/ai", "/seo/site", "/studio/01a21cd2", "/studio/templates", "/prices", "/money/owed",
      "/money/pending", "/premium", "/capital/pipeline", "/inbox/requests", "/societies/new", "/jobs/new", "/jobs/J-FEAAACF", "/market/saved",
      "/directory"]) expect(movesOn(p), p).toBe(true);
  });
  it("leaves the pages with their own motion alone", () => {
    for (const p of ["/", "/market", "/money", "/studio", "/inbox", "/societies", "/wire", "/welcome"]) expect(movesOn(p), p).toBe(false);
  });
  it("never writes a class or an attribute, so hydration and React's renders are untouched", () => {
    const src = readFileSync(join(__dirname, "../PageMotion.tsx"), "utf8").replace(/\/\/.*$/gm, "");
    expect(src).not.toMatch(/classList|setAttribute|dataset|\.style\./);
    expect(src).toMatch(/\.animate\(/);
  });
});
