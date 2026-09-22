/* ─── drive-calendar.mjs — THE WORKROOM'S §12, BOTH HALVES, DRIVEN ──────────

   "Busy time is imported from Google, Microsoft and Apple calendars so a
   PROPOSED SLOT CAN BE TESTED AGAINST COMMITMENTS ELSEWHERE, and an accepted
   call is WRITTEN BACK to the member's calendar."

   Two halves, and both are files, so both can be driven for real:

     ① a genuine `.ics` goes in through the file control. The events in it are
        written to overlap this account's own proposed calls — which is what a
        busy person's calendar does — and the panel has to find them and NAME
        them. An import that reports a count and no collision is the black box
        again.
     ② an accepted call comes out as a `.ics`, and the BYTES are checked: a
        VEVENT with a start, an end, a summary and CRLF line endings, which is
        what decides whether Outlook opens it or silently skips it.

   ⚑ AND ① IS DRIVEN TWICE — once with a calendar that clashes and once with
   one that does not — because "no clash" is an answer this panel has to give
   out loud, and a probe that only ever sees the red case never checks it.

   Run with the dev server up:  node scripts/drive-calendar.mjs
*/
import { chromium } from "playwright";
import { writeFileSync, readFileSync, rmSync } from "node:fs";
import { createJiti } from "jiti";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();

const jiti = createJiti(import.meta.url, { interopDefault: true });
const { CALLS } = await jiti.import("../src/lib/content.ts");
const { ME } = await jiti.import("../src/lib/seed.ts");
const { NOW } = await jiti.import("../src/lib/taxonomy.ts");

const mine = CALLS.filter((c) => (c.requester === ME || c.recipient === ME) && c.start > NOW
  && ["accepted", "requested", "proposed"].includes(c.state)).sort((a, z) => a.start - z.start);
console.log(`\n  ${mine.length} calls proposed or accepted ahead of ${ME}`);

const pad = (n) => String(n).padStart(2, "0");
const utc = (t) => { const d = new Date(t);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`; };

/* ⛔ A REAL FILE, IN THE THREE SHAPES THE THREE EXPORTERS WRITE: a UTC stamp
   (Google), a folded SUMMARY over 75 octets (all of them, eventually), and a
   recurring event, so the panel's "this reads the first of each" line has
   something to be true about. */
const clashing = [
  "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Test//EN",
  ...mine.slice(0, 2).flatMap((c, i) => [
    "BEGIN:VEVENT", `UID:x${i}@test`, `DTSTART:${utc(c.start + 5 * 60_000)}`, `DTEND:${utc(c.end - 5 * 60_000)}`,
    i === 0
      ? "SUMMARY:Quarterly board review with the whole investment committee an\r\n d two observers"
      : "SUMMARY:Dentist",
    ...(i === 1 ? ["RRULE:FREQ=WEEKLY;COUNT=6"] : []),
    "END:VEVENT",
  ]),
  "END:VCALENDAR",
].join("\r\n") + "\r\n";

/* the same file, moved a fortnight clear of everything */
const clear = clashing.replace(/DTSTART:(\d{8})/g, (m, d) => `DTSTART:${Number(d) - 200}`)
                      .replace(/DTEND:(\d{8})/g, (m, d) => `DTEND:${Number(d) - 200}`);

const A = "/tmp/pantara-clash.ics", B = "/tmp/pantara-clear.ics";
writeFileSync(A, clashing); writeFileSync(B, clear);

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
const p = await ctx.newPage();

async function drop(file, what) {
  await p.goto(`${BASE}/workroom`, { waitUntil: "networkidle" });
  await p.waitForTimeout(900);
  await p.setInputFiles(".cal-file", file);
  await p.waitForTimeout(700);
  const r = await p.evaluate(() => {
    const el = document.querySelector(".cal-read");
    return el ? {
      count: el.querySelector("b")?.textContent ?? "",
      note: el.querySelector("span")?.textContent ?? "",
      clear: el.querySelector(".cal-clear")?.textContent ?? "",
      hits: [...el.querySelectorAll(".cal-hit")].map((h) => h.innerText.replace(/\n/g, " — ")),
    } : null;
  });
  console.log(`\n  ${what}`);
  if (!r) { console.log("    ✗ nothing was read"); return null; }
  console.log(`    read:    ${r.count} · ${r.note}`);
  if (r.clear) console.log(`    verdict: ${r.clear}`);
  for (const h of r.hits) console.log(`    clash:   ${h}`);
  return r;
}

const hit = await drop(A, "A CALENDAR THAT CLASHES");
const ok = await drop(B, "THE SAME CALENDAR, A FORTNIGHT EARLIER");

console.log(`\n  ①  READING`);
console.log(`    ${hit && hit.hits.length === 2 ? "✓" : "✗"} both overlaps found and named`);
console.log(`    ${hit && /board review/i.test(hit.hits.join(" ")) ? "✓" : "✗"} a folded 75-octet SUMMARY was unfolded and read whole`);
console.log(`    ${hit && /repeat/.test(hit.note) ? "✓" : "✗"} the recurring event is admitted as read-once, not quietly dropped`);
console.log(`    ${ok && ok.hits.length === 0 && ok.clear ? "✓" : "✗"} no clash is said out loud rather than shown as an empty box`);

/* ② the write-back, and the bytes */
const out = await p.evaluate(() => !!document.querySelector(".cal-out"));
if (!out) { console.log("\n  ②  WRITING — ✗ no accepted call offers it\n"); await b.close(); process.exit(1); }
const [dl] = await Promise.all([
  p.waitForEvent("download"),
  p.evaluate(() => document.querySelector(".cal-out").click()),
]);
const path = "/tmp/" + dl.suggestedFilename();
await dl.saveAs(path);
const text = readFileSync(path, "utf8");
console.log(`\n  ②  WRITING — ${dl.suggestedFilename()}, ${text.length} bytes`);
console.log(text.split("\r\n").slice(0, 14).map((l) => "    " + l).join("\n"));
const has = (re) => re.test(text);
console.log(`\n    ${has(/BEGIN:VEVENT[\s\S]*END:VEVENT/) ? "✓" : "✗"} it is a VEVENT`);
console.log(`    ${has(/DTSTART:\d{8}T\d{6}Z/) && has(/DTEND:\d{8}T\d{6}Z/) ? "✓" : "✗"} it carries a start and an end in UTC`);
console.log(`    ${has(/SUMMARY:Pantara call with \S/) ? "✓" : "✗"} it names who the call is with`);
console.log(`    ${!/[^\r]\n/.test(text) ? "✓" : "✗"} every line ends CRLF, which is what decides whether Outlook opens it\n`);

rmSync(A); rmSync(B); rmSync(path);
await b.close();
