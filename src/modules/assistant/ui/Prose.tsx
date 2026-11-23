"use client";
// An answer's text drawn as the few shapes a model writes: paragraphs, bullet and numbered lists, **bold**, and a pipe table. Every
// piece is a React text node, never HTML, so nothing in a model's answer (or in a record it quotes) can become markup.
import { Fragment, useId, useState } from "react";

const MONEY = "[£$€]\\s?\\d[\\d,]*(?:\\.\\d+)?|\\d[\\d,]*(?:\\.\\d+)?\\s?USDC";
const CODE = "\\bJ-[A-Z0-9]{5,}\\b";
const DATE = "\\b\\d{1,2}\\s[A-Z][a-z]{2,8}\\s\\d{4}\\b";
const LINK = "\\[[^\\]\\n]+\\]\\(https?:\\/\\/[^\\s)]+\\)";
const ITALIC = "(?<![\\w*])\\*[^*\\s](?:[^*]*[^*\\s])?\\*(?![\\w*])";
const HEX = "#[0-9A-Fa-f]{6}\\b";
const SPLIT = new RegExp("(\\*\\*[^*]+\\*\\*|`[^`]+`|" + [LINK, ITALIC, HEX, MONEY, CODE, DATE].join("|") + ")", "g");
const AMOUNT = new RegExp(`^(?:${MONEY})$`); const JOB = new RegExp(`^${CODE}$`); const WHEN = new RegExp(`^${DATE}$`);
const ISLINK = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/; const ISITALIC = new RegExp(`^${ITALIC}$`); const ISHEX = new RegExp(`^${HEX}$`);

const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };
/** a label that reads as an address but names another site shows where it goes (security review 2026-11-23) */
const misleads = (label: string, url: string) => /\b[a-z0-9-]+\.[a-z]{2,}\b/i.test(label) && !label.toLowerCase().includes(hostOf(url));

/** **bold**, *italic*, `code` and http(s) links inside one line, with amounts, job codes, dates and colours picked out; anything else, stray asterisks included, stays as typed. */
function Inline({ text }: { text: string }) {
  const parts = text.split(SPLIT);
  return <>{parts.map((p, i) => { const link = ISLINK.exec(p); return link ? <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline underline-offset-2 hover:no-underline">{link[1]}{misleads(link[1]!, link[2]!) && <span className="text-ink-3 font-normal"> ({hostOf(link[2]!)})</span>}</a>
    : ISITALIC.test(p) && !p.startsWith("**") ? <em key={i}>{p.slice(1, -1)}</em>
    : ISHEX.test(p) ? <span key={i} className="inline-flex items-center gap-1 font-mono text-[0.92em] whitespace-nowrap"><span aria-hidden className="inline-block size-3 rounded-[3px] border border-line-2 align-[-1px]" style={{ background: p }} />{p.toUpperCase()}</span>
    : p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith("`") && p.endsWith("`") && p.length > 2 ? <span key={i} className="font-mono text-[0.92em]">{p.slice(1, -1)}</span>
    : AMOUNT.test(p) ? <span key={i} className="font-semibold tabular-nums text-ink whitespace-nowrap">{p}</span> : JOB.test(p) ? <span key={i} className="font-mono text-[0.92em] font-medium text-ink-2 whitespace-nowrap">{p}</span> : WHEN.test(p) ? <span key={i} className="font-medium text-ink whitespace-nowrap">{p}</span> : <Fragment key={i}>{p}</Fragment>; })}</>;
}

type Block = { kind: "p"; lines: string[] } | { kind: "quote"; lines: string[] } | { kind: "ul" | "ol"; items: string[] } | { kind: "table"; head: string[]; rows: string[][] } | { kind: "code"; text: string };

const cells = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const RULE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

/** Pure: text → blocks. Headings lose their hashes and read as bold lines; a table needs its header rule, or it stays text. */
export function blocks(text: string): Block[] {
  const out: Block[] = [];
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (/^\s*```/.test(line)) { // a fenced block is kept as typed, as text (QA 2026-11-14)
      const code: string[] = [];
      while (++i < lines.length && !/^\s*```/.test(lines[i]!)) code.push(lines[i]!);
      out.push({ kind: "code", text: code.join("\n") });
      continue;
    }
    if (!line.trim()) { out.push({ kind: "p", lines: [] }); continue; }
    if (line.includes("|") && RULE.test(lines[i + 1] ?? "")) {
      const head = cells(line); const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i]!.includes("|") && lines[i]!.trim()) rows.push(cells(lines[i++]!));
      i--;
      out.push({ kind: "table", head, rows });
      continue;
    }
    const quote = /^\s*>\s?(.*)$/.exec(line);
    if (quote) { // a quoted line reads as a quote, not "> text" (live Studio 2026-11-23)
      const prev = out.at(-1);
      if (prev && prev.kind === "quote") prev.lines.push(quote[1]!); else out.push({ kind: "quote", lines: [quote[1]!] });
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

/** `lead`: the first paragraph read larger, as the answer; `fold`: past that many blocks the rest waits behind "Show more". */
export function Prose({ text, lead, fold }: { text: string; lead?: boolean; fold?: number }) {
  const [all, setAll] = useState(false);
  const id = useId();
  const bs = blocks(text);
  const shown = fold && !all ? bs.slice(0, fold) : bs;
  return (
    <div className="grid gap-2.5">
      <div id={id} className="grid gap-2.5">
      {shown.map((b, i) => b.kind === "p" ? <p key={i} className={lead && i === 0 ? "text-[16px] leading-[1.5] font-medium text-ink" : undefined}>{b.lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}<Inline text={l} /></Fragment>)}</p>
        : b.kind === "table" ? (
          <div key={i} className="overflow-x-auto"><table className="text-[13px] border-collapse"><thead><tr>{b.head.map((h, j) => <th key={j} className="text-left font-semibold pr-4 pb-1 border-b border-current/20"><Inline text={h} /></th>)}</tr></thead>
            <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k} className="pr-4 py-0.5 align-top"><Inline text={c} /></td>)}</tr>)}</tbody></table></div>
        ) : b.kind === "quote" ? <blockquote key={i} className="border-l-2 border-line-2 pl-3.5 text-ink-2">{b.lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}<Inline text={l} /></Fragment>)}</blockquote>
        : b.kind === "code" ? <pre key={i} className="overflow-x-auto rounded-[12px] bg-sunk px-3.5 py-3 text-[12.5px] leading-[1.55] font-mono text-ink whitespace-pre"><code>{b.text}</code></pre>
        : b.kind === "ul" ? <ul key={i} className="list-disc pl-5 grid gap-1.5 marker:text-ink-3">{b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</ul>
        : <ol key={i} className="list-decimal pl-5 grid gap-1.5 marker:text-ink-3">{b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</ol>)}
      </div>
      {fold && bs.length > fold && <button type="button" aria-expanded={all} aria-controls={id} onClick={() => setAll((x) => !x)} className="justify-self-start text-[12.5px] font-semibold text-ink underline underline-offset-2 hover:no-underline">{all ? "Show less" : "Show more"}</button>}
    </div>
  );
}
