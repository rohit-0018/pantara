// The person's Google items a conversation made, saved, edited or drafted, as the panel beside the chat lists them (owner 2026-12-05).
import type { Part } from "@/core/agent/turns";
import type { DriveHere } from "../queries";

type Mail = Extract<Part, { type: "mail" }>;
export type GKind = "doc" | "sheet" | "slides" | "file" | "mail";
export type GItem = { key: string; kind: GKind; name: string; link?: string; work?: string; plan?: string; mail?: Mail; /** the turn part that last saved, edited or drafted it */ touch?: string };

const kindOfLink = (href: string): GKind => (/\/document\//.test(href) ? "doc" : /\/spreadsheets\//.test(href) ? "sheet" : /\/presentation\//.test(href) ? "slides" : "file");
const ACTS = new Set(["connectors.saveToDrive", "connectors.editDoc"]);

/** Saved files first as the server knows them, then each save, edit and draft in the turns in order; the newest touch is `last`. */
export function googleItems(turns: { id: string; parts: Part[] }[], drive: DriveHere[]): { items: GItem[]; last: GItem | null } {
  const byKey = new Map<string, GItem>([...drive].reverse().map((d) => [d.id, { key: d.id, kind: (["doc", "sheet", "slides"].includes(d.as) ? d.as : "file") as GKind, name: d.name, link: d.link, work: d.work, plan: d.plan }]));
  let last: GItem | null = null;
  for (const t of turns) t.parts.forEach((p, i) => {
    const touch = `${t.id}:${i}`;
    if (p.type === "mail") { last = { key: `mail:${p.id}`, kind: "mail", name: `Draft to ${p.to[0] ?? "…"}`, mail: p, touch }; byKey.set(last.key, last); return; }
    if (p.type !== "did" || !p.ok || !ACTS.has(p.act) || !p.href) return;
    const id = /\/d\/([A-Za-z0-9_-]{1,128})/.exec(p.href)?.[1];
    if (!id) return;
    const was = byKey.get(id);
    last = { ...(was ?? { key: id, kind: kindOfLink(p.href), name: /"([^"]+)"/.exec(p.says)?.[1] ?? "Saved to Drive", link: p.href }), touch };
    byKey.set(id, last);
  });
  return { items: [...byKey.values()], last };
}

/** The paragraphs of the new text that were not in the old, each old one matched once. */
export function changedBlocks(before: string[], after: string[]): number[] {
  const left = new Map<string, number>();
  for (const b of before) left.set(b, (left.get(b) ?? 0) + 1);
  return after.flatMap((a, i) => { const n = left.get(a) ?? 0; if (n > 0) { left.set(a, n - 1); return []; } return a.trim() ? [i] : []; });
}
