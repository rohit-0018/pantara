import { describe, it, expect, vi } from "vitest";

const added: { projectId: string; name: string; file: Buffer; opId?: string | null }[] = [];
let made: { ok: boolean; says: string; shows?: { id: string } } = { ok: true, says: "Project P-X made with 0 jobs.", shows: { id: "p-1" } };
let doc: { ok: boolean; says: string } = { ok: true, says: "plan.txt is on Cafe." };
vi.mock("@/modules/projects/acts/project", () => ({ create: async () => made, updateBrief: vi.fn(), fromPlan: vi.fn(), respond: vi.fn(), leave: vi.fn() }));
vi.mock("@/modules/projects/acts/documents", () => ({ addDocument: async (i: (typeof added)[number], o?: { opId?: string | null }) => { added.push({ ...i, opId: o?.opId }); return doc; }, removeDocument: vi.fn() }));
const { createProjectAction } = await import("@/app/_actions/projects");
const { OP_FIELD } = await import("@/core/op-field");

const form = (file?: File) => { const d = new FormData(); d.set("title", "Cafe"); if (file) d.set("file", file); return d; };

describe("a document given with a new project goes on that project (client call 2026-11-07, 16:18)", () => {
  it("adds the file to the project just made and says both", async () => {
    const o = await createProjectAction(null, form(new File(["We sell coffee."], "plan.txt", { type: "text/plain" })));
    expect(added.at(-1)).toMatchObject({ projectId: "p-1", name: "plan.txt" });
    expect(added.at(-1)!.file.toString()).toBe("We sell coffee.");
    expect(o).toMatchObject({ ok: true, says: "Project P-X made with 0 jobs. plan.txt is on Cafe." });
  });
  it("gives the document its own op id, the same each time the one form is sent, so a double submit adds it once", async () => {
    const op = "0b6f7c1e-2a3d-4e5f-8a9b-0c1d2e3f4a5b";
    const sent = () => { const d = form(new File(["x"], "x.txt")); d.set(OP_FIELD, op); return d; };
    await createProjectAction(null, sent()); await createProjectAction(null, sent());
    const [a, b] = added.slice(-2).map((x) => x.opId);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(b).toBe(a); expect(a).not.toBe(op);
    await createProjectAction(null, form(new File(["x"], "x.txt")));
    expect(added.at(-1)!.opId).toBeNull();
  });
  it("keeps the project when the document is refused, and says why", async () => {
    doc = { ok: false, says: "Reading a PDF costs 5 credits; you have 0." };
    expect(await createProjectAction(null, form(new File(["%PDF"], "a.pdf", { type: "application/pdf" })))).toMatchObject({ ok: true, says: "Project P-X made with 0 jobs. The document was not added: Reading a PDF costs 5 credits; you have 0." });
  });
  it("adds nothing with no file, an empty one, or when the project was refused", async () => {
    const n = added.length;
    await createProjectAction(null, form());
    await createProjectAction(null, form(new File([], "empty.txt")));
    made = { ok: false, says: "No." };
    expect(await createProjectAction(null, form(new File(["x"], "x.txt")))).toMatchObject({ ok: false });
    expect(added.length).toBe(n);
  });
});
