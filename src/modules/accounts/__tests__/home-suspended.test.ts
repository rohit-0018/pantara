// A member suspended mid-session who reloads Home is sent to sign-in, which says why, not to the public front page (QA 2026-12-12 #43).
import { describe, it, expect, vi, beforeEach } from "vitest";

const went: string[] = [];
let stopped: string | null = null;
vi.mock("next/navigation", () => ({ redirect: (to: string) => { went.push(to); throw new Error(`redirect ${to}`); }, notFound: () => { throw new Error("404"); } }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => null, suspendedHere: async () => stopped }));

describe("Home without a session", () => {
  beforeEach(() => { went.length = 0; });
  it("goes to sign-in when the cookie's holder is suspended, else to the front page", async () => {
    const Home = (await import("@/app/(member)/(home)/page")).default as () => Promise<unknown>;
    stopped = "This account is suspended: QA.";
    await expect(Home()).rejects.toThrow("redirect /enter");
    stopped = null;
    await expect(Home()).rejects.toThrow("redirect /welcome");
    expect(went).toEqual(["/enter", "/welcome"]);
  });
});
