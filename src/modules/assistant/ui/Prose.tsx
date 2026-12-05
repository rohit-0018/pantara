"use client";
// An answer's text drawn as the few shapes a model writes: paragraphs, bullet and numbered lists, **bold**, and a pipe table. Every
// piece is a React text node, never HTML, so nothing in a model's answer (or in a record it quotes) can become markup.
import { Fragment, useId, useState } from "react";

const MONEY = "[£$€]\\s?\\d[\\d,]*(?:\\.\\d+)?|\\d[\\d,]*(?:\\.\\d+)?\\s?USDC";
const CODE = "\\bJ-[A-Z0-9]{5,}\\b";
const DATE = "\\b\\d{1,2}\\s[A-Z][a-z]{2,8}\\s\\d{4}\\b";
const LINK = "!?\\[[^\\]\\n]+\\]\\((?:https?:\\/\\/[^\\s)]*|\\/(?![\\/\\\\])[^\\s)\\\\]*)\\)";
const BARE = "https?:\\/\\/[^\\s<>()]+[^\\s<>().,;:!?'\"]";
const ITALIC = "(?<![\\w*])\\*[^*\\s](?:[^*]*[^*\\s])?\\*(?![\\w*])";
const HEX = "#[0-9A-Fa-f]{6}\\b";
const SPLIT = new RegExp("(\\*\\*[^*]+\\*\\*|`[^`]+`|" + [LINK, BARE, ITALIC, HEX, MONEY, CODE, DATE].join("|") + ")", "g");
const AMOUNT = new RegExp(`^(?:${MONEY})$`); const JOB = new RegExp(`^${CODE}$`); const WHEN = new RegExp(`^${DATE}$`);
// an inside path has no "//" or backslash: "/\\x" is "//x" to a browser (security review 2026-11-27)
const ISLINK = /^!?\[([^\]]+)\]\(((?:https?:\/\/[^\s)]*|\/(?![/\\])[^\s)\\]*))\)$/; const ISBARE = new RegExp(`^${BARE}$`); const ISITALIC = new RegExp(`^${ITALIC}$`); const ISHEX = new RegExp(`^${HEX}$`);

const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };
/** a label that reads as an address but names another site shows where it goes (security review 2026-11-23) */
const misleads = (label: string, url: string) => /\b[a-z0-9-]+\.[a-z]{2,}\b/i.test(label) && !label.toLowerCase().includes(hostOf(url));

/** **bold**, *italic*, `code` and http(s) links inside one line, with amounts, job codes, dates and colours picked out; anything else, stray asterisks included, stays as typed. */
function Inline({ text }: { text: string }) {
  const parts = text.split(SPLIT);
  return <>{parts.map((p, i) => { const link = ISLINK.exec(p) ?? (ISBARE.test(p) ? [p, p, p] : null); const inside = link?.[2]!.startsWith("/"); return link ? <a key={i} href={link[2]} {...(!inside && { target: "_blank", rel: "noopener noreferrer" })} className="font-medium text-ink underline underline-offset-2 hover:no-underline">{link[1]}{!inside && misleads(link[1]!, link[2]!) && <span className="text-ink-3 font-normal"> ({hostOf(link[2]!)})</span>}</a>
    : ISITALIC.test(p) && !p.startsWith("**") ? <em key={i}>{p.slice(1, -1)}</em>
    : ISHEX.test(p) ? <span key={i} className="inline-flex items-center gap-1 font-mono text-[0.92em] whitespace-nowrap"><span aria-hidden className="inline-block size-3 rounded-[3px] border border-line-2 align-[-1px]" style={{ background: p }} />{p.toUpperCase()}</span>
    : p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith("`") && p.endsWith("`") && p.length > 2 ? <span key={i} className="font-mono text-[0.92em]">{p.slice(1, -1)}</span>
    : AMOUNT.test(p) ? <span key={i} className="font-semibold tabular-nums text-ink whitespace-nowrap">{p}</span> : JOB.test(p) ? <span key={i} className="font-mono text-[0.92em] font-medium text-ink-2 whitespace-nowrap">{p}</span> : WHEN.test(p) ? <span key={i} className="font-medium text-ink whitespace-nowrap">{p}</span> : <Fragment key={i}>{p}</Fragment>; })}</>;
}

type List = { kind: "ul" | "ol"; items: string[]; start?: number; nest?: Record<number, List> };
type Tone = "note" | "tip" | "warning" | "danger";
type Block = { kind: "p"; lines: string[] } | { kind: "quote"; lines: string[] } | List | { kind: "table"; head: string[]; rows: string[][] } | { kind: "code"; text: string; lang?: string }
  | { kind: "h"; level: number; text: string } | { kind: "hr" } | { kind: "callout"; tone: Tone; lines: string[] };
const TONES: Record<string, Tone> = { NOTE: "note", INFO: "note", TIP: "tip", SUCCESS: "tip", IMPORTANT: "warning", WARNING: "warning", CAUTION: "danger", DANGER: "danger" };

const cells = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const RULE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

/** Pure: text → blocks: headings, rules, callouts (`> [!NOTE]`), nested lists by indent; a table needs its header rule, or it stays text. */
export function blocks(text: string): Block[] {
  const out: Block[] = [];
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const fence = /^\s*```\s*([\w+#.-]*)/.exec(line);
    if (fence) { // a fenced block is kept as typed, as text (QA 2026-11-14)
      const code: string[] = [];
      while (++i < lines.length && !/^\s*```/.test(lines[i]!)) code.push(lines[i]!);
      out.push({ kind: "code", text: code.join("\n"), ...(fence[1] && { lang: fence[1] }) });
      continue;
    }
    if (!line.trim()) { out.push({ kind: "p", lines: [] }); continue; }
    if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { out.push({ kind: "hr" }); continue; }
    const head = /^\s*(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (head) { out.push({ kind: "h", level: head[1]!.length, text: head[2]! }); continue; }
    if (line.includes("|") && RULE.test(lines[i + 1] ?? "")) {
      const top = cells(line); const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i]!.includes("|") && lines[i]!.trim()) rows.push(cells(lines[i++]!));
      i--;
      out.push({ kind: "table", head: top, rows });
      continue;
    }
    const quote = /^\s*>\s?(.*)$/.exec(line);
    if (quote) { // a quoted line reads as a quote, not "> text" (live Studio 2026-11-23)
      const prev = out.at(-1); const tone = /^\[!(\w+)\]\s*(.*)$/.exec(quote[1]!);
      if (tone && TONES[tone[1]!.toUpperCase()]) out.push({ kind: "callout", tone: TONES[tone[1]!.toUpperCase()]!, lines: tone[2] ? [tone[2]] : [] });
      else if (prev && (prev.kind === "quote" || prev.kind === "callout")) prev.lines.push(quote[1]!); else out.push({ kind: "quote", lines: [quote[1]!] });
      continue;
    }
    const item = /^(\s*)(?:([-*•])|(\d+)[.)])\s+(.*)$/.exec(line);
    const last = out.at(-1);
    if (item) {
      const kind = item[2] ? "ul" : "ol"; const deep = item[1]!.replace(/\t/g, "  ").length >= 2;
      if (deep && last && (last.kind === "ul" || last.kind === "ol") && last.items.length) { // an indented item belongs to the item above
        const at = last.items.length - 1; const nest = (last.nest ??= {}); const sub = nest[at];
        if (sub && sub.kind === kind) sub.items.push(item[4]!); else nest[at] = { kind, items: [item[4]!] };
      } else if (last && last.kind === kind && !deep) last.items.push(item[4]!);
      else out.push({ kind, items: [item[4]!], ...(kind === "ol" && Number(item[3]) > 1 && { start: Number(item[3]) }) });
      continue;
    }
    if (last && last.kind === "p" && last.lines.length) last.lines.push(line); else out.push({ kind: "p", lines: [line] });
  }
  return out.filter((b) => b.kind !== "p" || b.lines.length);
}

const TONE_CLASS: Record<Tone, string> = { note: "bg-open-room text-ink border-open-deep/30", tip: "bg-verified-room text-ink border-verified-deep/30", warning: "bg-held-room text-ink border-held-deep/35", danger: "bg-disputed-room text-ink border-disputed-deep/35" };
const TONE_WORD: Record<Tone, string> = { note: "Note", tip: "Tip", warning: "Important", danger: "Warning" };

function ListBlock({ b }: { b: List }) {
  const items = b.items.map((t, j) => <li key={j}><Inline text={t} />{b.nest?.[j] && <div className="mt-1.5"><ListBlock b={b.nest[j]!} /></div>}</li>);
  return b.kind === "ul" ? <ul className="list-disc pl-5 grid gap-1.5 marker:text-ink-3">{items}</ul> : <ol start={b.start} style={b.start ? { counterReset: `step ${b.start - 1}` } : undefined} className="list-decimal pl-5 grid gap-1.5 marker:text-ink-3">{items}</ol>;
}

/** A code block with its language and a copy button (user 2026-11-26: replies as Claude's). */
function CodeBlock({ text, lang }: { text: string; lang?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }, () => {});
  return (
    <div className="rounded-[12px] bg-sunk overflow-hidden">
      <div className="flex items-center justify-between px-3.5 pt-2 text-[11.5px] font-mono text-ink-3"><span>{lang ?? "text"}</span><button type="button" onClick={copy} className="rounded-full px-2 py-0.5 hover:bg-line hover:text-ink" aria-label="Copy the code">{copied ? "Copied" : "Copy"}</button></div>
      <pre className="overflow-x-auto px-3.5 pb-3 pt-1.5 text-[12.5px] leading-[1.55] font-mono text-ink whitespace-pre"><code>{text}</code></pre>
    </div>
  );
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
        : b.kind === "code" ? <CodeBlock key={i} text={b.text} lang={b.lang} />
        : b.kind === "h" ? <p key={i} role="heading" aria-level={Math.min(6, b.level + 2)} className={`${b.level <= 2 ? "text-[16.5px]" : "text-[15px]"} font-semibold text-ink leading-snug ${i > 0 ? "mt-1.5" : ""}`}><Inline text={b.text} /></p>
        : b.kind === "hr" ? <hr key={i} className="border-line my-1" />
        : b.kind === "callout" ? <div key={i} role="note" className={`rounded-[12px] border px-3.5 py-2.5 ${TONE_CLASS[b.tone]}`}><span className="block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-2 mb-0.5">{TONE_WORD[b.tone]}</span>{b.lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}<Inline text={l} /></Fragment>)}</div>
        : <ListBlock key={i} b={b} />)}
      </div>
      {fold && bs.length > fold && <button type="button" aria-expanded={all} aria-controls={id} onClick={() => setAll((x) => !x)} className="justify-self-start text-[12.5px] font-semibold text-ink underline underline-offset-2 hover:no-underline">{all ? "Show less" : "Show more"}</button>}
    </div>
  );
}
