// A file's link opened signed out goes to sign in and back; signed in, a file the viewer may not see is a 404 (design/07 §Files).
import { describe, it, expect, vi, beforeEach } from "vitest";

const state = vi.hoisted(() => ({ viewer: null as unknown, file: null as unknown }));
vi.mock("@/core/session", () => ({ viewer: async () => state.viewer }));
vi.mock("@/core/files", () => ({
  fileForViewer: async () => state.file, fileCachePolicy: async () => "private",
  fileCaching: () => ({ notModified: false, headers: {} }), readStored: async () => Buffer.from("{}"),
}));
const { GET } = await import("@/app/f/[id]/route");
const ask = (id: string) => GET(new Request(`http://localhost/f/${id}`), { params: Promise.resolve({ id }) });

describe("/f/[id]", () => {
  beforeEach(() => { state.viewer = null; state.file = null; });
  it("signed out, sends to sign in and back to the file, whether or not the file exists", async () => {
    const r = await ask("01a16e57-5ce8-7b4b-9c55-d45579f521cf");
    expect(r.status).toBe(307);
    expect(new URL(r.headers.get("location")!).pathname + new URL(r.headers.get("location")!).search).toBe("/enter?to=%2Ff%2F01a16e57-5ce8-7b4b-9c55-d45579f521cf");
  });
  it("signed in, a file the viewer may not see is not found", async () => {
    state.viewer = { personId: "p" };
    expect((await ask("x")).status).toBe(404);
  });
  it("a file the viewer may see is served, signed in or not (a public logo)", async () => {
    state.file = { id: "01a16e57-5ce8-7b4b-9c55-d45579f521cf", mime: "image/png", kind: "logo", scan_result: "clean" };
    const r = await ask("01a16e57-5ce8-7b4b-9c55-d45579f521cf");
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("image/png");
  });
});
