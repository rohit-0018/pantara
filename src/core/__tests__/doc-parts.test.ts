// A long text file read in parts (user 2026-11-29): split at paragraphs and pages, a map in place of the whole, parts and matches on ask.
import { describe, it, expect } from "vitest";
import { partsOf, mapOf, readParts, findParts, opening, PART_CHARS, INLINE_CHARS, READ_CHARS } from "../doc-parts";
import { docContent } from "../documents";
import { readText } from "@/modules/agent/general/files";

const book = Array.from({ length: 120 }, (_, i) => `[Page ${i + 1}]\n${i % 20 === 0 ? `# Chapter ${i / 20 + 1}\n` : ""}${`Paragraph about ordinary things on page ${i + 1}. `.repeat(40)}${i === 77 ? "\nThe vault code is 4417 and only the night manager holds it." : ""}\n`).join("\n");

describe("a long file in parts", () => {
  it("splits at paragraphs and pages, keeps every character once, and knows each part's page and heading", () => {
    const parts = partsOf(book);
    expect(parts.length).toBeGreaterThan(30);
    expect(parts.map((p) => book.slice(p.from, p.to)).join("")).toBe(book);
    expect(parts.every((p) => p.to - p.from <= PART_CHARS)).toBe(true);
    expect(parts[0]).toMatchObject({ page: 1, title: "Chapter 1" });
    expect(parts.find((p) => book.slice(p.from, p.to).includes("[Page 41]"))!.title).toMatch(/Chapter [23]/);
    const map = mapOf("book.txt", book, parts);
    expect(map).toMatch(/^book\.txt is long: [\d,]+ characters in \d+ parts/); expect(map).toMatch(/parts 1-\d+ \(pages 1-\d+\): Chapter 1/);
  });

  it("reads a part or a range within the read limit, and finds the part with the words asked", () => {
    const parts = partsOf(book);
    const one = readParts(book, parts, "3");
    expect(one.read).toEqual([3]); expect(one.text).toMatch(/^<part n="3" of="\d+" pages="\d+(-\d+)?">/);
    expect(readParts(book, parts, "2-4").read).toEqual([2, 3, 4]);
    expect(readParts(book, parts, "1-20").text.length).toBeLessThanOrEqual(READ_CHARS + 2000);
    expect(readParts(book, parts, "999").read).toEqual([]);
    const hit = findParts(book, parts, "vault code night manager");
    expect(hit.length).toBeGreaterThan(0);
    expect(readParts(book, parts, hit).text).toContain("The vault code is 4417");
    expect(findParts(book, parts, "zzqx")).toEqual([]);
  });

  it("sends a long file as its opening and map, a short one whole; files_read answers part and find", () => {
    expect(opening("short.txt", "hello")).toBeNull();
    const blocks = docContent([{ name: "book.txt", kind: "text", data: book, bytes: book.length }]);
    expect(blocks).toHaveLength(2);
    expect(((blocks[0] as { source: { data: string } }).source.data.length)).toBeLessThanOrEqual(INLINE_CHARS);
    expect((blocks[1] as { text: string }).text).toContain('files_read (name "book.txt", part "7"');
    expect(docContent([{ name: "a.txt", kind: "text", data: "short", bytes: 5 }])).toHaveLength(1);
    expect(readText("book.txt", book, { find: "vault code" })).toContain("4417");
    expect(readText("book.txt", book, { part: "2" })).toMatch(/part 2 of \d+/);
    expect(readText("book.txt", book, {})).toContain("Its map:");
    expect(readText("a.txt", "short", {})).toBe("<record>File a.txt\n\nshort</record>");
  });
});
