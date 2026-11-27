import { describe, it, expect } from "vitest";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { TEMPLATE_PHOTOS, photoOf } from "../ui/templates/photos";

const DIR = path.join(process.cwd(), "public", "templates");

describe("every template's photo (user 2026-11-27: \"make it look real\")", () => {
  it("each of the forty is on disk, a real picture, and credited to its Unsplash page", () => {
    // @spec §Studio · Templates (client call 2026-11-24: picture cards; user 2026-11-27: real photos of each business)
    expect(TEMPLATE_PHOTOS.size).toBe(40);
    const credits = readFileSync(path.join(DIR, "CREDITS.txt"), "utf8");
    for (const label of TEMPLATE_PHOTOS) {
      const file = path.join(DIR, `${label}.jpg`);
      expect(existsSync(file), label).toBe(true);
      expect(statSync(file).size, label).toBeGreaterThan(20_000);
      expect(credits, label).toMatch(new RegExp(`^${label}\\.jpg  https://unsplash\\.com/photos/`, "m"));
    }
  });

  it("a template without a photo yet keeps its drawing", () => {
    expect(photoOf("starter-bakery")).toBe("/templates/starter-bakery.jpg");
    expect(photoOf("a-template-added-later")).toBeNull();
  });
});
