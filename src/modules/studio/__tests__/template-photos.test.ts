import { describe, it, expect } from "vitest";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { TEMPLATE_PHOTOS, photoOf, photoFile } from "../ui/templates/photos";

const DIR = path.join(process.cwd(), "public", "templates");

describe("every template's photo (user 2026-11-27: \"make it look real\")", () => {
  it("each of the forty is on disk, a real picture, and credited to its Unsplash page or to the team that sent it", () => {
    // @spec §Studio · Templates (client call 2026-11-24: picture cards; user 2026-11-27: real photos of each business)
    expect(TEMPLATE_PHOTOS.size).toBe(40);
    const credits = readFileSync(path.join(DIR, "CREDITS.txt"), "utf8");
    for (const label of TEMPLATE_PHOTOS) {
      const file = path.join(DIR, photoFile(label));
      expect(existsSync(file), label).toBe(true);
      expect(statSync(file).size, label).toBeGreaterThan(20_000);
      // user 2026-11-27: three photos the team sent ("in downloads I've placed 3 images, use them")
      expect(credits, label).toMatch(new RegExp(`^${photoFile(label).replace(".", "\\.")}  (https://unsplash\\.com/photos/|supplied by the team, )`, "m"));
    }
  });

  it("a template without a photo yet keeps its drawing", () => {
    expect(photoOf("starter-bakery")).toBe("/templates/starter-bakery.jpg");
    expect(photoOf("a-template-added-later")).toBeNull();
    // a photo replaced later is at a new name, so a picture cached at the old address is never shown for it (user 2026-12-01)
    expect(photoOf("payments-product")).toBe("/templates/payments-product-2.jpg");
  });
});
