// An answer's text drawn as the few shapes a model writes: paragraphs, bullet and numbered lists, **bold**, and a pipe table. Every
// piece is a React text node, never HTML, so nothing in a model's answer (or in a record it quotes) can become markup.
import { Fragment } from "react";

/** **bold** and `code` inside one line; anything else, stray asterisks included, stays as typed. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return <>{parts.map((p, i) => p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith("`") && p.endsWith("`") && p.length > 2 ? <span key={i} className="font-mono text-[0.92em]">{p.slice(1, -1)}</span> : <Fragment key={i}>{p}</Fragment>)}</>;
}

type Block = { kind: "p"; lines: string[] } | { kind: "ul" | "ol"; items: string[] } | { kind: "table"; head: string[]; rows: string[][] };

const cells = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const RULE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

/** Pure: text → blocks. Headings lose their hashes and read as bold lines; a table needs its header rule, or it stays text. */
export function blocks(text: string): Block[] {
  const out: Block[] = [];
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (!line.trim()) { out.push({ kind: "p", lines: [] }); continue; }
    if (line.includes("|") && RULE.test(lines[i + 1] ?? "")) {
      const head = cells(line); const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i]!.includes("|") && lines[i]!.trim()) rows.push(cells(lines[i++]!));
      i--;
      out.push({ kind: "table", head, rows });
      continue;
    }
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    const number = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    const kind = bullet ? "ul" : number ? "ol" : null;
    const last = out.at(-1);
    if (kind) {
      const item = (bullet ?? number)![1]!;
      if (last && last.kind === kind) last.items.push(item); else out.push({ kind, items: [item] });
      continue;
    }
    const plain = line.replace(/^\s*#{1,6}\s+(.*)$/, "**$1**");
    if (last && last.kind === "p" && last.lines.length) last.lines.push(plain); else out.push({ kind: "p", lines: [plain] });
  }
  return out.filter((b) => b.kind !== "p" || b.lines.length);
}

export function Prose({ text }: { text: string }) {
  return (
    <div className="grid gap-2">
      {blocks(text).map((b, i) => b.kind === "p" ? <p key={i}>{b.lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}<Inline text={l} /></Fragment>)}</p>
        : b.kind === "table" ? (
          <div key={i} className="overflow-x-auto"><table className="text-[13px] border-collapse"><thead><tr>{b.head.map((h, j) => <th key={j} className="text-left font-semibold pr-4 pb-1 border-b border-current/20"><Inline text={h} /></th>)}</tr></thead>
            <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k} className="pr-4 py-0.5 align-top"><Inline text={c} /></td>)}</tr>)}</tbody></table></div>
        ) : b.kind === "ul" ? <ul key={i} className="list-disc pl-5 grid gap-0.5">{b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</ul>
        : <ol key={i} className="list-decimal pl-5 grid gap-0.5">{b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</ol>)}
    </div>
  );
}
