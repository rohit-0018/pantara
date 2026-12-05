// @spec owner 2026-12-05: one download menu, edit a document piece
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { getSchema } from "@tiptap/core";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { setBlockType } from "@tiptap/pm/commands";
import { history, undo } from "@tiptap/pm/history";
import { EXTENSIONS, styleAttrs } from "../ui/DocEditor";
import { EdDoc } from "@/modules/connectors/schema";
import { fromEditor } from "@/modules/connectors/doc-json";
import { mdToEditor } from "@/modules/studio/piece-text";

const MD = "Intro with **bold**.\n\n## Options\n\n| # | Line |\n|---|---|\n| 1 | Good bread |\n\n- one\n  - two";
const key = (s: EditorState) => JSON.stringify(s.doc.toJSON());

describe("the editor's dirty mark (owner 2026-12-05)", () => {
  const schema = getSchema(EXTENSIONS);
  const open = () => EditorState.create({ doc: schema.nodeFromJSON(mdToEditor(MD)), plugins: [history()] });
  it("is clean as opened, dirty once typed in, clean again after undo", () => {
    const s0 = open(); const base = key(s0);
    expect(key(open())).toBe(base);
    const s1 = s0.apply(s0.tr.insertText("New ", 1));
    expect(key(s1)).not.toBe(base);
    let s2 = s1; undo(s1, (tr) => { s2 = s1.apply(tr); });
    expect(key(s2)).toBe(base);
  });
});

describe("the paragraph style menu (review 2026-12-05)", () => {
  const schema = getSchema(EXTENSIONS);
  const style = (doc: object, v: string) => {
    const s = EditorState.create({ doc: schema.nodeFromJSON(doc) });
    let out = s; setBlockType(schema.nodes.heading!, styleAttrs(v))(s.apply(s.tr.setSelection(TextSelection.atStart(s.doc))), (tr) => { out = s.apply(tr); });
    return out.doc.toJSON();
  };
  const title = { type: "doc", content: [{ type: "heading", attrs: { level: 1, named: "TITLE" }, content: [{ type: "text", text: "T" }] }] };
  it("turns a Title into a plain Heading 1, which a save writes as h1", () => {
    const j = style(title, "1");
    expect(j.content[0].attrs.named).toBeNull();
    expect(fromEditor(EdDoc.parse(j)).parts[0]![0]!.style).toBe("h1");
  });
  it("turns a Heading 2 into a Subtitle and a Subtitle into a Heading 2", () => {
    const sub = style({ type: "doc", content: [{ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "S" }] }] }, "subtitle");
    expect(fromEditor(EdDoc.parse(sub)).parts[0]![0]!.style).toBe("subtitle");
    expect(fromEditor(EdDoc.parse(style(sub, "2"))).parts[0]![0]!.style).toBe("h2");
  });
});

describe("no browser dialogs in the product (owner 2026-12-05)", () => {
  const walk = (d: string, out: string[] = []): string[] => { for (const e of readdirSync(d)) { const p = join(d, e); if (statSync(p).isDirectory()) { if (e !== "__tests__") walk(p, out); } else if (/\.tsx?$/.test(e)) out.push(p); } return out; };
  it("never calls window.confirm, alert or prompt in the Studio's panels", () => {
    for (const f of walk(join(process.cwd(), "src", "modules", "agent", "ui"))) expect(readFileSync(f, "utf8"), f).not.toMatch(/\b(window\.)?(confirm|alert|prompt)\(/);
  });
});
