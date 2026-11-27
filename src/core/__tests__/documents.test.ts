// Files attached to a Studio message (client call 2026-11-07, 01:45; design/09 §Attachments): what is read, what is refused, and how the
// model receives them: as document blocks on that one message, with a line telling it only this turn sees them.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { readDocuments, attachedLine, docName, DOC_LIMITS } from "../documents";
import { converseWithClaude } from "../engine/converse";

const b64 = (s: string | Uint8Array) => Buffer.from(s).toString("base64");
const PDF = b64("%PDF-1.7\n1 0 obj << >> endobj\n%%EOF");
const PNG = b64(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49, 0x48, 0x44, 0x52]));
const JPEG = b64(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46]));

describe("attached files", () => {
  it("reads a PDF by its bytes and a text file as UTF-8, and says nothing is kept", () => {
    const r = readDocuments([{ name: "C:\\fakepath\\pitch.pdf", data: PDF }, { name: "costs.csv", data: b64("\uFEFFitem,cost\nrent,2400\n") }]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.docs.map((d) => [d.name, d.kind])).toEqual([["pitch.pdf", "pdf"], ["costs.csv", "text"]]);
    expect(r.docs[1]!.data).toBe("item,cost\nrent,2400\n"); // the byte-order mark is dropped
    expect(attachedLine(r.docs)).toContain("(Attached to this message: pitch.pdf, costs.csv)");
    expect(readDocuments(undefined)).toEqual({ ok: true, docs: [] });
  });

  // @spec Studio as Claude 2026-11-26 · images
  it("reads an image by its signature bytes and refuses one whose bytes are not an image", () => {
    const ok = readDocuments([{ name: "shop.png", data: PNG }, { name: "logo.JPG", data: JPEG }, { name: "photo.webp", data: b64("RIFF\x10\0\0\0WEBPVP8 ") }]);
    if (!ok.ok) throw new Error(ok.says);
    expect(ok.docs.map((d) => [d.kind, d.media])).toEqual([["image", "image/png"], ["image", "image/jpeg"], ["image", "image/webp"]]);
    expect(readDocuments([{ name: "a.gif", data: b64("GIF89a\x01\0") }])).toMatchObject({ ok: true, docs: [{ media: "image/gif" }] });
    expect(readDocuments([{ name: "shop.png", data: PDF }])).toMatchObject({ ok: false, says: "shop.png is not a PNG, JPEG, WebP or GIF image, whatever its name says." });
    expect(readDocuments([{ name: "shop.webp", data: b64("RIFF\x10\0\0\0WAVEfmt ") }])).toMatchObject({ ok: false });
    const big = new Uint8Array(DOC_LIMITS.imageBytes + 1); big.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(readDocuments([{ name: "big.png", data: b64(big) }])).toMatchObject({ ok: false, says: expect.stringContaining("an image can be at most") });
  });

  it("refuses a file that is not what its name says, a kind it does not read, too many files, and files too big", () => {
    expect(readDocuments([{ name: "pitch.pdf", data: b64("MZ\x90\x00 not a pdf") }])).toMatchObject({ ok: false, says: "pitch.pdf is not a PDF, whatever its name says." });
    expect(readDocuments([{ name: "notes.txt", data: b64(new Uint8Array([0x68, 0x00, 0x69])) }])).toMatchObject({ ok: false, says: "notes.txt is not a text file, whatever its name says." });
    expect(readDocuments([{ name: "notes.txt", data: b64(new Uint8Array([0xff, 0xfe, 0xfd])) }])).toMatchObject({ ok: false, says: "notes.txt is not UTF-8 text." });
    expect(readDocuments([{ name: "run.exe", data: PDF }])).toMatchObject({ ok: false, says: "run.exe: attach a PDF, an image (PNG, JPEG, WebP, GIF) or a text file (.txt, .md, .csv)." });
    expect(readDocuments([{ name: "x.pdf", data: "not base64!" }])).toMatchObject({ ok: false });
    expect(readDocuments([{ name: "empty.txt", data: "" }])).toMatchObject({ ok: false });
    expect(readDocuments(Array.from({ length: DOC_LIMITS.files + 1 }, (_, i) => ({ name: `${i}.pdf`, data: PDF })))).toMatchObject({ ok: false, says: `Attach at most ${DOC_LIMITS.files} files to one message.` });
    const big = b64(new Uint8Array(DOC_LIMITS.fileBytes + 1).fill(0x41));
    expect(readDocuments([{ name: "big.txt", data: big }])).toMatchObject({ ok: false });
    expect(readDocuments("files")).toMatchObject({ ok: false });
  });

  it("names a file by its last path part, printable and short", () => {
    expect(docName("C:\\Users\\me\\deck <v2>.pdf")).toBe("deck v2.pdf");
    expect(docName("a\u0000b.txt")).toBe("ab.txt");
    expect(docName(`${"x".repeat(200)}.pdf`).length).toBe(120);
  });
});

describe("the model reads them with that message only", () => {
  beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); _resetEnvForTests(); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

  it("puts each file as a document block before the member's words, and tells the model later turns will not see them", async () => {
    const sse = new Response([
      { type: "message_start", message: { usage: { input_tokens: 10 } } },
      { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
      { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "pitch.pdf: a seed deck." } },
      { type: "content_block_stop", index: 0 },
      { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 5 } },
    ].map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`).join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
    const fetch = vi.fn(async () => sse); vi.stubGlobal("fetch", fetch);
    const r = readDocuments([{ name: "pitch.pdf", data: PDF }, { name: "costs.csv", data: b64("rent,2400") }]);
    if (!r.ok) throw new Error(r.says);
    const out = await converseWithClaude({ system: "s", history: [{ role: "member", body: "earlier" }, { role: "assistant", body: "ok" }], message: "what does this change?", documents: r.docs, tools: [{ name: "my_jobs", description: "d", input_schema: { type: "object" } }], call: async () => "", onText: () => {} });
    expect(out.outcome).toBe("answered");
    const body = JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    const last = body.messages.at(-1);
    expect(last.role).toBe("user");
    expect(last.content.map((b: { type: string }) => b.type)).toEqual(["document", "document", "text"]);
    expect(last.content[0]).toMatchObject({ title: "pitch.pdf", source: { type: "base64", media_type: "application/pdf", data: PDF } });
    expect(last.content[1]).toMatchObject({ title: "costs.csv", source: { type: "text", media_type: "text/plain", data: "rent,2400" } });
    expect(last.content[2].text).toBe("what does this change?");
    expect(body.messages[0].content).toBe("earlier"); // earlier turns carry no files
    expect(body.system[0].text).toContain("Only this turn sees the files");
  });

  const sse = () => new Response([
    { type: "message_start", message: { usage: { input_tokens: 10 } } },
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "A shop front." } },
    { type: "content_block_stop", index: 0 },
    { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 5 } },
  ].map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`).join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
  const req = (documents: NonNullable<Parameters<typeof converseWithClaude>[0]["documents"]>, onText: (d: string) => void = () => {}) => ({ system: "s", history: [], message: "what is this?", documents, tools: [{ name: "my_jobs", description: "d", input_schema: { type: "object" } }], call: async () => "", onText });

  // @spec Studio as Claude 2026-11-26 · images
  it("sends an image as an image block with the type its bytes say, before the words", async () => {
    const fetch = vi.fn(async () => sse()); vi.stubGlobal("fetch", fetch);
    const r = readDocuments([{ name: "shop.png", data: PNG }]);
    if (!r.ok) throw new Error(r.says);
    expect((await converseWithClaude(req(r.docs))).outcome).toBe("answered");
    const last = JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body)).messages.at(-1);
    expect(last.content).toMatchObject([{ type: "image", source: { type: "base64", media_type: "image/png", data: PNG } }, { type: "text", text: "what is this?" }]);
  });

  it("a model that will not take the image is said in a sentence, refused, not thrown", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: { message: "No endpoints found that support image input" } }), { status: 404 })));
    const r = readDocuments([{ name: "shop.png", data: PNG }]);
    if (!r.ok) throw new Error(r.says);
    let said = "";
    const out = await converseWithClaude(req(r.docs, (d) => { said += d; }));
    expect(out).toMatchObject({ outcome: "refused", reason: expect.stringContaining("could not read the attached image") });
    expect(said).toContain("pick a Claude model");
  });
});
