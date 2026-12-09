// New features stay built but hidden until switched on (core/features.ts, ui/nav-places HIDDEN_PLACES; Rohit 2026-12-09: "fix what we
// already have, hide what's new").
import { describe, it, expect, vi } from "vitest";
import { shown, FEATURES } from "@/core/features";
import { setGooglePort } from "@/core/ports/google";
import { GUIDE, guideByName, guideFor, anyGuideFor } from "@/modules/assistant/guide";
import { PLACE_GROUPS } from "@/modules/search/ui/places";

vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NEXT_NOT_FOUND"); } }));

describe("hidden features", () => {
  it("shows nothing new by default", () => {
    for (const f of FEATURES) expect(shown(f), f).toBe(false);
  });
  it("the Studio's Google connector is not offered while hidden, whatever keys the host has; its client still revokes", async () => {
    setGooglePort(null);
    vi.resetModules();
    process.env.GOOGLE_CLIENT_ID = "id.apps.googleusercontent.com"; process.env.GOOGLE_CLIENT_SECRET = "secret";
    try {
      const g = await import("@/core/ports/google");
      expect(g.googlePort()).toBeNull();
      expect(g.googleClient()).not.toBeNull();
    } finally { delete process.env.GOOGLE_CLIENT_ID; delete process.env.GOOGLE_CLIENT_SECRET; vi.resetModules(); }
  });
  it("no guide entry, place or name sends anyone to Contacts", () => {
    expect(GUIDE.some((g) => g.path.startsWith("/contacts"))).toBe(false);
    expect(guideByName("contacts")).toBeNull();
    expect(PLACE_GROUPS.flatMap((g) => g.places.map((p) => p.path))).not.toContain("/contacts");
    expect(guideFor("/contacts/all")).toBeNull(); expect(anyGuideFor("/contacts/all")).not.toBeNull();
  });
  it("every page under /contacts is not found", async () => {
    const { default: Layout } = await import("@/app/(member)/contacts/layout");
    expect(() => Layout({ children: null })).toThrow("NEXT_NOT_FOUND");
  });

  it("a Contacts action writes nothing while hidden", async () => {
    const { addTopicAction } = await import("@/app/_actions/crm");
    const d = new FormData(); d.set("topic", "coffee"); d.set("opId", crypto.randomUUID());
    expect(await addTopicAction(null, d)).toMatchObject({ ok: false, code: "closed" });
  });
});
