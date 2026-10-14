// trace — regenerates design/TRACE.tsv from the `@spec` tags in tests (design/01 §The spec as a checklist, design/06 §27).
// One row per tag: the SPEC section, the lines it names, the test file and the test's title. A section that no test
// names is a gap, and the summary prints it, so the table is proof of coverage rather than a claim of it.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p, out); else if (/\.(test|spec)\.ts$/.test(p)) out.push(p);
  }
  return out;
}
const files = [...walk(join(ROOT, "tests")), ...walk(join(ROOT, "src"))].sort();

// The SPEC's 27 section headings; tags may use the short form on the left, the table carries the heading.
const SECTIONS = ["Account and access", "People inside a company", "A company record", "How a record looks to other people", "Vouches", "Posting work", "The Studio", "The market", "Finding a company", "A job", "The work list", "Projects", "Societies", "Messages", "The feed", "The network", "Two companies together", "The assistant", "Prices and market data", "Notifications", "Search", "Security and access control", "The platform underneath", "Signed out", "What every screen owes", "Help and support", "Terms and consent"];
const ALIAS: Record<string, string> = { "Account": "Account and access", "People": "People inside a company", "Company record": "A company record", "How a record looks": "How a record looks to other people", "Posting": "Posting work", "Prices": "Prices and market data", "Security": "Security and access control", "Platform": "The platform underneath", "Terms": "Terms and consent", "Settings": "The platform underneath", "Administration": "The platform underneath", "Every screen": "What every screen owes" };
const canon = (s: string) => { const name = s.replace(/^§\s*/, "").trim(); return "§" + (ALIAS[name] ?? name); };

type Row = { section: string; lines: string; file: string; test: string };
const rows: Row[] = [];
for (const f of files) {
  const src = readFileSync(f, "utf8").split("\n");
  src.forEach((line, i) => {
    const m = /@spec\s+(.+?)\s*$/.exec(line);
    if (!m) return;
    // the tag sits inside the test body; the title is on the nearest `it(` / `test(` above it
    let title = "";
    for (let k = i; k >= Math.max(0, i - 6) && !title; k--) {
      const t = /\b(?:it|test)\(\s*(["'`])(.+?)\1/.exec(src[k]!);
      if (t) title = t[2]!;
    }
    for (const part of m[1]!.split(";")) {
      const s = /^\s*(§[^·]+?)\s*(?:·\s*(.+))?$/.exec(part);
      if (!s) continue;
      rows.push({ section: canon(s[1]!), lines: (s[2] ?? "").trim(), file: relative(ROOT, f), test: title });
    }
  });
}

const header = "section\tlines\tfile\ttest";
writeFileSync(join(ROOT, "design", "TRACE.tsv"), [header, ...rows.map((r) => [r.section, r.lines, r.file, r.test].join("\t"))].join("\n") + "\n");

const bySection = new Map<string, number>();
for (const r of rows) bySection.set(r.section, (bySection.get(r.section) ?? 0) + 1);
console.log(`trace: ${rows.length} tags across ${files.length} test files → design/TRACE.tsv`);
for (const [s, n] of [...bySection].sort((a, b) => a[0].localeCompare(b[0]))) console.log(`  ${String(n).padStart(3)}  ${s}`);
const unknown = [...bySection.keys()].filter((s) => !SECTIONS.includes(s.slice(1)));
if (unknown.length) console.log(`  not a SPEC heading (fix the tag): ${unknown.join(", ")}`);
const missing = SECTIONS.filter((s) => !bySection.has("§" + s));
if (missing.length) console.log(`  no test names: ${missing.map((s) => "§" + s).join(", ")}`);
