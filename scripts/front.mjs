/* ─── ROUND 32 · P1 · NOTHING ON THE DOOR SENDS A STRANGER BACK TO THE DOOR ──

   ⛔ **THE ROW'S CHECKER: "a cookieless `GET /welcome` yields no anchor whose
   destination answers a `307` — press every one of the 88 and read the status,
   DO NOT READ THE LIST."**

   > # ⛔ **78 OF 91 ANCHORS BOUNCED, DRIVEN BEFORE THE FIX.**
   > *Twelve field tiles · twenty-four canvas blocks (both faces are in the
   > HTML) · fourteen settled rows · twenty places · the rail's own Pantara
   > mark.* **`lib/way.ts` carries the answer taken and the two it refused.**

   ⚑ **THE TEST IS THE STATUS CODE, NEVER THE HREF.** *Four anchors point at
   `/welcome` on purpose and answer 200 — the header wordmark and the two side
   switches, whose own comment explains they re-read rather than navigate.*

   ⛔ **AND IT PRESSES EVERY PUBLIC PAGE, NOT JUST `/welcome`** — *the rail is
   mounted by `app/layout.tsx` on all forty routes, so a bad mark in the visitor
   chrome is on six pages and not one.*

     npm run front                                                          */
import { BASE, aim, budget } from "./_base.mjs";
import "./_ts.mjs";
await aim();
const { PUBLIC } = await import("../src/lib/public.ts");

const B = budget({ seconds: 300, label: "front", every: 20 });
const findings = [];
const rows = [];

for (const page of PUBLIC) {
  /* ⚑ AN API ROUTE IS NOT A PAGE AND HAS NO ANCHORS BY DESIGN. *`PUBLIC` is the
     list of paths the middleware lets through, which is the right list to walk
     and the wrong list to hold to a page's standard.* */
  if (page.startsWith("/api/")) continue;
  B.spend(page);
  const r = await fetch(`${BASE}${page}`, { redirect: "manual" });
  if (r.status >= 300 && r.status < 400) { rows.push({ page, anchors: 0, bounced: 0, note: `the page itself answers ${r.status}` }); continue; }
  const html = await r.text();
  const hrefs = [...html.matchAll(/href="(\/[^"]*)"/g)]
    .map((m) => m[1].replace(/&amp;/g, "&"))
    .filter((h) => !h.startsWith("/_next/") && !h.startsWith("/icon"));
  const status = new Map();
  for (const h of new Set(hrefs)) {
    const q = await fetch(`${BASE}${h}`, { redirect: "manual" });
    status.set(h, { s: q.status, to: q.headers.get("location") });
  }
  let bounced = 0;
  const worst = [];
  for (const h of hrefs) {
    const v = status.get(h);
    if (v.s >= 300 && v.s < 400) { bounced++; if (!worst.includes(h)) worst.push(h); }
  }
  rows.push({ page, anchors: hrefs.length, bounced, worst });
  /* ⛔ A PAGE WITH NO ANCHORS IS NOT A PAGE THAT PASSED. *Driven the hard way:
     a syntax error in `Canvas.tsx` broke the build, every public page served an
     error with no links in it, and this gate printed "0 of 0 anchors land" and
     a ✓ on all twelve — a perfect score on a product that would not compile.*
     ⛑ **The blind-spot-wearing-a-tick fault, and the most dangerous shape of
     it: the check was keyed to a RATIO, and 0/0 is not a ratio.** */
  if (!hrefs.length) findings.push(`⛔ \`${page}\` serves no anchors at all — a public page with nothing to press is a page that did not render`);
  if (bounced) findings.push(`⛔ \`${page}\` — ${bounced} of ${hrefs.length} anchors answer a redirect to a stranger: ${worst.slice(0, 6).join(" · ")}${worst.length > 6 ? ` … and ${worst.length - 6} more` : ""}`);
}

/* ⛔ AND `?to=` MUST STILL WORK — round 29 paid for that chain and this row must
   not break it while removing what fed it. */
B.spend("the ?to= chain");
const bounce = await fetch(`${BASE}/work`, { redirect: "manual" });
const keptTo = (bounce.headers.get("location") ?? "").includes("to=%2Fwork");
if (!keptTo) findings.push(`⛔ the ?to= chain is broken — GET /work redirected to ${bounce.headers.get("location")}`);

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  FRONT — every anchor a stranger can press, by STATUS\n`);
for (const r of rows) console.log(`    ${t(!r.bounced && (r.anchors > 0 || r.note))}  ${r.page.padEnd(13)} ${r.note ?? `${r.anchors - r.bounced} of ${r.anchors} anchors land`}`);
console.log(`    ${t(keptTo)}  ⛔ and \`?to=\` still carries the destination — GET /work → ${bounce.headers.get("location")}\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A stranger can press anything on the door and something happens.\n");
process.exit(0);
