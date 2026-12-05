// @spec owner 2026-12-05: one download menu, edit a document piece
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { getSchema } from "@tiptap/core";
import { EditorState } from "@tiptap/pm/state";
import { history, undo } from "@tiptap/pm/history";
import { EXTENSIONS } from "../ui/DocEditor";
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

describe("no browser dialogs in the product (owner 2026-12-05)", () => {
  const walk = (d: string, out: string[] = []): string[] => { for (const e of readdirSync(d)) { const p = join(d, e); if (statSync(p).isDirectory()) { if (e !== "__tests__") walk(p, out); } else if (/\.tsx?$/.test(e)) out.push(p); } return out; };
  it("never calls window.confirm, alert or prompt in the Studio's panels", () => {
    for (const f of walk(join(process.cwd(), "src", "modules", "agent", "ui"))) expect(readFileSync(f, "utf8"), f).not.toMatch(/\b(window\.)?(confirm|alert|prompt)\(/);
  });
});
