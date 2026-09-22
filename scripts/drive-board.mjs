/* ─── drive-board.mjs — §② THE BOARD'S ROOM, DRIVEN ──────────────────────────

   ⛔ THE DESK HELD `FB9` FOR THREE ROUNDS ON A MIS-READ — `/premium`'s "no
   board MOVES" is about a board's ORDERING being bought, not about which ROOM
   it lives in — and while it was held, ROUND FOURTEEN MOVED IT ANYWAY. This
   checks the product rather than the record, which is the whole lesson: the
   blocker outlived the thing it was blocking.

   Run with the dev server up:  node scripts/drive-board.mjs
*/
import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });

console.log("\n  §Q5 §Q6 · WHICH ROOM THE BOARD IS IN");
const read = async (r) => {
  await p.goto(BASE + r, { waitUntil: "networkidle" });
  await p.waitForTimeout(900);
  return p.evaluate(() => {
    const board = document.querySelector('section[aria-label="Settlements by field and month"]');
    const links = board ? [...board.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")) : [];
    return {
      here: !!board,
      links: links.length,
      /* ⛔ every cell must lead back into the page the board is ON. Round
         fourteen's finding: a component that hardcodes its own address gives
         the surface it moves to a grid of links OFF it. */
      offPage: links.filter((h) => h && !h.startsWith(location.pathname)).length,
      purpose: /Data across the platform, to read and to decide on/.test(document.body.innerText),
    };
  });
};
const wire = await read("/wire");
const cons = await read("/consensus");
console.log(`    ${!wire.here ? "✓" : "✗"} /wire carries no board`);
console.log(`    ${cons.here ? "✓" : "✗"} /consensus carries it — ${cons.links} links, ${cons.offPage} of them off the page`);
console.log(`    ${cons.offPage === 0 ? "✓" : "✗"} every cell leads back into the room it is in`);

console.log(`\n  §Q7 · THE ROOM'S PURPOSE, IN HIS WORDS`);
console.log(`    ${cons.purpose ? "✓" : "✗"} it is on the page, not only in the record`);

/* ⛔ AND THE HALF THAT HAD NOT TRAVELLED: the arithmetic. A surface owning the
   numbers for a board it does not show is the same fault as showing a board
   that is not its subject, one layer down. */
const { readFileSync } = await import("node:fs");
const wireSrc = readFileSync("src/lib/wire.ts", "utf8");
const boardSrc = readFileSync("src/lib/board.ts", "utf8");
const inWire = /export function board\b/.test(wireSrc);
const inBoard = /export function board\b/.test(boardSrc);
console.log(`\n  §Q5 · AND THE ARITHMETIC TRAVELLED TOO`);
console.log(`    ${!inWire ? "✓" : "✗"} the feed's module no longer builds it`);
console.log(`    ${inBoard ? "✓" : "✗"} lib/board.ts does\n`);

await b.close();
