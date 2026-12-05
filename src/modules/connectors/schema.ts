// A Studio mail: plain text, at most ten checked addresses (client chat 2026-12-02: Notion-style integrations).
import { z } from "zod";

export const MAX_TO = 10;
const ADDRESS = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/;

/** "a@x.com, b@y.org" or a list: each trimmed, lower-cased, checked, at most ten. */
export const Recipients = z.preprocess(
  (v) => (typeof v === "string" ? v.split(/[,;\s]+/) : v),
  z.array(z.string().trim().toLowerCase().max(254)).transform((xs) => [...new Set(xs.filter(Boolean))])
    .refine((xs) => xs.length > 0, "Add who it goes to.")
    .refine((xs) => xs.length <= MAX_TO, `At most ${MAX_TO} addresses.`)
    .refine((xs) => xs.every((x) => ADDRESS.test(x)), "One of the addresses is not an email address."),
);

export const MailDraft = z.object({
  to: Recipients,
  subject: z.string().trim().min(1, "Add a subject.").max(200).refine((s) => !/[\r\n]/.test(s), "The subject is one line."),
  body: z.string().trim().min(1, "Write the message.").max(20_000),
});
export type MailDraft = z.infer<typeof MailDraft>;

export const DriveAs = z.enum(["doc", "sheet", "slides", "file"]);
export type DriveAs = z.infer<typeof DriveAs>;
export const DriveId = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);

/** The side panel's Doc editor (Tiptap's JSON), only what a Google Doc keeps here: paragraphs, headings 1 to 6, title, subtitle, lists, bold, italic, links. */
export type EdMark = { type: "bold" } | { type: "italic" } | { type: "link"; attrs: { href: string } };
export type EdText = { type: "text"; text: string; marks?: EdMark[] };
export type EdPara = { type: "paragraph"; content?: EdText[] };
/** `named` keeps a Title or Subtitle as Google has it; it goes when the member picks another style. */
export type EdHead = { type: "heading"; attrs: { level: 1 | 2 | 3 | 4 | 5 | 6; named?: "TITLE" | "SUBTITLE" | null }; content?: EdText[] };
/** `attrs.start`: an ordered list's first number, kept by a piece's text and ignored by a Google Doc. */
export type EdList = { type: "bulletList" | "orderedList"; attrs?: { start?: number | null } | null; content: EdItem[] };
export type EdItem = { type: "listItem"; content: EdBlock[] };
/** A table or picture kept as it is in Google; only its place (`id`, in reading order) comes back. */
export type EdLocked = { type: "locked"; attrs: { id: number } };
export type EdBlock = EdPara | EdHead | EdList | EdLocked;
export type EdDoc = { type: "doc"; content: EdBlock[] };

const MAX_NODES = 10_000, MAX_DEPTH = 20, MAX_JSON = 600_000;
const EdMark: z.ZodType<EdMark> = z.discriminatedUnion("type", [
  z.object({ type: z.literal("bold") }), z.object({ type: z.literal("italic") }),
  z.object({ type: z.literal("link"), attrs: z.object({ href: z.string().max(2000).regex(/^(https?:|mailto:)/i, "A link opens a web page or an email address.") }) }),
]);
const EdText: z.ZodType<EdText> = z.object({ type: z.literal("text"), text: z.string().min(1).max(20_000).regex(/^[^\u0000-\u001f\u007f]*$/, "A line holds no control characters."), marks: z.array(EdMark).max(3).optional() });
const runs = z.array(EdText).max(2000).optional();
const EdBlock: z.ZodType<EdBlock> = z.lazy(() => z.union([
  z.object({ type: z.literal("paragraph"), content: runs }),
  z.object({ type: z.literal("heading"), attrs: z.object({ level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]), named: z.enum(["TITLE", "SUBTITLE"]).nullish() }), content: runs }),
  z.object({ type: z.literal("locked"), attrs: z.object({ id: z.number().int().min(0).max(999) }) }),
  z.object({ type: z.enum(["bulletList", "orderedList"]), attrs: z.object({ start: z.number().int().min(0).max(999_999).nullish() }).nullish(), content: z.array(z.object({ type: z.literal("listItem"), content: z.array(EdBlock).min(1).max(50) })).min(1).max(2000) }),
]));
// checked before zod walks it, so a deeply nested payload is refused instead of overflowing the stack
function bounded(v: unknown): boolean {
  let nodes = 0;
  const walk = (x: unknown, depth: number): boolean => {
    if (depth > MAX_DEPTH || ++nodes > MAX_NODES) return false;
    const c = (x as { content?: unknown } | null)?.content;
    return !Array.isArray(c) || c.every((y) => walk(y, depth + 1));
  };
  return walk(v, 0);
}
export const EdDoc: z.ZodType<EdDoc, z.ZodTypeDef, unknown> = z.custom<unknown>(bounded, "This Doc is too long or too deeply nested to save here.")
  .pipe(z.object({ type: z.literal("doc"), content: z.array(EdBlock).max(MAX_NODES) }))
  .refine((d) => JSON.stringify(d).length <= MAX_JSON, "This Doc is too long to save here.");
