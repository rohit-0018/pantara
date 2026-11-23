import { describe, expect, it } from "vitest";
import { sceneOf } from "../ui/templates/scene";

describe("template scenes", () => {
  // @spec Kirill review 2026-11-22 · Templates · imagery or animation varies by industry (cafés, restaurants, fintech, meme coins)
  it("gives a known template its own scene", () => {
    expect(sceneOf("payments-product", "PR")).toBe("fintech");
    expect(sceneOf("swimming-pool", "CT")).toBe("build");
    expect(sceneOf("token-launch", "TK")).toBe("token");
    expect(sceneOf("incident-recovery", "SC")).toBe("alarm");
  });

  it("reads a new template's title for its industry, the first match winning", () => {
    expect(sceneOf("x", "GN", "Opening a café with a small roastery")).toBe("cafe");
    expect(sceneOf("x", "GN", "A restaurant, from lease to first service")).toBe("restaurant");
    expect(sceneOf("x", "TK", "A meme coin with a dog on it")).toBe("meme"); // a meme before a token
    expect(sceneOf("x", "PR", "A fintech app for small businesses")).toBe("fintech");
  });

  it("falls back to the field, then to the app scene", () => {
    expect(sceneOf("x", "LE", "Something new")).toBe("legal");
    expect(sceneOf("x", "ZZ", "Something new")).toBe("app");
  });
});
