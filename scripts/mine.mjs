/* ─── ROUND 26 · K1 · TWO MEMBERS, ONE ROUTE, THE SAME SECOND ───────────────

   ⛔ **THE ROW'S OWN CHECKER, VERBATIM: "a drive signs in as two different real
   members and reads a different set back from the same route in the same
   second."**

   > # ⛔ **THE SAME SECOND IS NOT DECORATION, AND IT IS WHY THIS GATE EXISTS RATHER THAN A SECOND ASSERTION INSIDE AN EXISTING ONE.**
   > *Every surface here reads a module-level map that `hydrate()` MUTATES —
   > `MEMBER_BY_HANDLE`, `BRICK_BY_CODE`. **A drive that signs in as A, reads,
   > signs out, signs in as B and reads cannot tell "the page answered for the
   > viewer" from "the process changed between the two reads".*** **So both
   > readings are taken from one `Promise.all` against one server.**

   ⚑ **AND THE TWO MEMBERS ARE DIFFERENT PEOPLE, NOT TWO COPIES.** *Eight
   identical answers at the door make two accounts that SHOULD read the same
   market, and an assertion that they differ would then be measuring the join.*
   **A picks one field and posts a job; B picks another and has done nothing.**

   ── ⛔ THE HALF THAT WOULD HAVE BEEN GREEN BEFORE THE ROW, AND IS THE POINT ──

   **A fresh member reading a SEEDED job that the protagonist holds must not be
   offered the holder's controls.** *That is the fault `K1` is named for: the
   page read `ME`, so it showed Ines's side of somebody else's work to whoever
   opened it.* ⚑ **Both members are asserted, because a leak that reaches one
   member reaches every member.**

   Run with the dev server up:  npm run mine                                 */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
import { screens } from "./_screens.mjs";
import "./_ts.mjs";
await aim();

const { BLOCKS, BRICKS, ME } = await import("../src/lib/seed.ts");
const { THREADS, CALLS } = await import("../src/lib/content.ts");
const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 900, label: "mine", every: 20 });
const browser = await chromium.launch();
const findings = [];

/* ─── ROUND 26 · K5 · A READING IS TAKEN WHEN THE TEXT HAS STOPPED MOVING ───
   > # ⛔ **THE SELFTEST CAUGHT THIS AND NOTHING ELSE WOULD HAVE:** with ONE session in both browsers, `/clerk` still differed — *"Depth is 128"* against *"Depth is 1"*.
   > **It is not a leak. It is `ClerkDraft`'s `Typewriter` mid-play**, read at
   > two different characters. *The component is correct — its at-rest fallback
   > IS the finished clause and it only types once in view — and a gate that
   > compares two readings of a surface that is still drawing is comparing
   > noise.*
   ⛔ **SO `settle` WAITS FOR THE TEXT TO STOP CHANGING, not for a fixed
   number of milliseconds.** *Two identical samples 320ms apart, up to a
   ceiling; a typewriter at "fast" changes every frame, so one unequal pair is
   enough to keep waiting.* ⚑ **This is what makes every OTHER assertion in this
   file sound** — each one compares two readings and a fixed sleep would have
   made all of them flaky in exactly this way, silently. */
const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForFunction(() => {
    const t = document.querySelector("main")?.innerText ?? "";
    const w = window;
    const same = w.__pantaraLast === t;
    w.__pantaraLast = t;
    return same;
  }, null, { timeout: 9000, polling: 320 }).catch(() => {});
  await p.evaluate(() => { delete window.__pantaraLast; }).catch(() => {});
};

/* ─── ⓪ THE SUBJECTS COME OUT OF THE RECORD ─────────────────────────────────
   ⛔ *A job the protagonist HOLDS and a block she has work in — the two places
   the constant used to answer for everybody.* **Named, never typed: a code in a
   gate is a code that goes stale on the next re-roll.** */
const hers = BRICKS.find((b) => b.holder === ME && b.state !== "settled");
const herBlock = BLOCKS.find((bl) => BRICKS.some((b) => b.block === bl.id && b.holder === ME));
/* ⛔ ROUND 26 · K3 · A SOCIETY ROOM WITH SOMETHING IN IT, AND ONE OF HER CALLS.
   *The room is the leak the brief named; the call is a refusal that was written
   correctly and tested against the wrong person.* */
const room = THREADS.find((t) => t.kind === "society" && t.messages.length > 0);
const call = CALLS.find((c) => c.requester === ME || c.recipient === ME);
if (!hers || !herBlock) {
  console.log(`\n  ⛔ COULD NOT MEASURE — the record holds no live job for @${ME}${herBlock ? "" : " and no block of hers"}.\n`);
  await browser.close(); process.exit(2);
}

/* ─── ① TWO MEMBERS WHO ARE NOT THE SAME PERSON ─────────────────────────── */
B.spend("A joins and posts a job");
const aCookies = await signIn(browser, "A", { picked: ["SC"], capital: "5-25k" });
const ctxA = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await ctxA.addCookies(aCookies);
const pA = await ctxA.newPage();

/* A posts one job, through the Workshop, which is the only way a member can. */
await pA.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(pA);
const oneBrick = pA.locator("button").filter({ hasText: /^One brick/ }).first();
if (await oneBrick.count()) { await oneBrick.click({ timeout: 8000 }).catch(() => {}); await pA.waitForTimeout(700); }
const post = pA.locator("button").filter({ hasText: /^(Post the brick|Agree it · .*)$/ }).first();
if (await post.count() && !(await post.isDisabled().catch(() => true))) {
  await post.click({ timeout: 8000 }).catch(() => {});
  await pA.waitForTimeout(3500);
}
const said = await pA.locator("main").innerText();
const at = said.indexOf("Posted —");
const code = at === -1 ? null : ([...said.slice(at).matchAll(/\b([A-Z]{2}-\d{4})\b/g)].map((m) => m[1])[0] ?? null);
if (!code) {
  console.log(`\n  ⛔ COULD NOT MEASURE — @${aCookies.handle} could not post a job, so there is nothing that is theirs and not B's.\n`);
  await browser.close(); process.exit(2);
}

B.spend("B joins, a different person");
const bCookies = await signIn(browser, "B", { picked: ["CI"], capital: "none" });
const ctxB = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await ctxB.addCookies(bCookies);
const pB = await ctxB.newPage();

/* ⛔ ROUND 26 · K1 · SELFTEST: POINT B'S BROWSER AT A'S SESSION. *A gate that
   has only ever seen two different readings cannot tell "the page answers for
   the viewer" from "the two browsers happen to differ".* **Given one session,
   every assertion below must go the other way.** */
if (SELFTEST) { await ctxB.clearCookies(); await ctxB.addCookies(aCookies); }

/* ─── ② THE SAME ROUTE, THE SAME SECOND ─────────────────────────────────── */
const both = async (path) => {
  B.spend(path);
  const [a, b] = await Promise.all([
    (async () => { await pA.goto(BASE + path, { waitUntil: "domcontentloaded" }); await settle(pA); return pA.locator("main").innerText(); })(),
    (async () => { await pB.goto(BASE + path, { waitUntil: "domcontentloaded" }); await settle(pB); return pB.locator("main").innerText(); })(),
  ]);
  return { a, b, same: a === b };
};

const job = await both(`/brick/${code}`);
const desk = await both("/make");
const market = await both("/market");
const lens = await both("/market/open");
/* the two reads that would have been Ines's */
const seeded = await both(`/brick/${hers.code}`);
const block = await both(`/block/${herBlock.id}`);

/* ─── ROUND 26 · K2 · THE PLACES A MEMBER READS ABOUT THEMSELVES ──────────
   ⛔ *These do not all differ between two fresh members and MUST NOT be
   asserted to — `BRIEF-26` rules that a fresh member seeing nothing is the
   correct answer. **What is asserted is that the answer is about the reader**,
   which on every one of them has an exact, falsifiable form.* */
const race = await both("/race");
const rooms = await both("/societies");
const net = await both("/network");
const life = await both("/life");

/* ─── ROUND 26 · K3 · THE ROOMS AND THE DIARY ─────────────────────────────── */
const inbox = await both("/inbox");
const byAddress = room ? await both(`/inbox?open=${room.id}`) : null;
const diary = await both("/workroom");
const oneCall = call ? await both(`/call/${call.id}`) : null;

/* ─── ③ WHAT EACH ONE MUST SAY ───────────────────────────────────────────

   ⛔ **THREE OF THE FIRST DRAFT'S ASSERTIONS WERE THE GATE'S FAULT AND NOT THE
   PRODUCT'S, AND THEY ARE WRITTEN DOWN HERE RATHER THAN QUIETLY DELETED.**
   - *"the Workshop must read differently to the two of them"* — **it must not.**
     Both are fresh, neither is running anything, and `BRIEF-26`'s own ruling is
     that **a fresh member seeing nothing is the correct answer**. What is
     asserted instead is whose ALLOWANCE it is.
   - *"the lens must read differently"* — **also no.** Two members in no rooms
     see the same open market, and that is the market working. **What is
     asserted is the figure that was Ines's: "In your rooms".**
   - *`/Yours on this|You hold/`* on the block — **matched the sentence "You
     hold none of these", which is the page answering correctly.** A regex that
     fires on the right answer is the instrument describing itself.           */
const PARTY = /Your side|Your options/;
const aIsParty = PARTY.test(job.a);
const bIsNotParty = !PARTY.test(job.b);
if (!aIsParty) findings.push(`@${aCookies.handle} posted ${code} and is not shown their side of it`);
if (!bIsNotParty) findings.push(`⛔ @${bCookies.handle} is shown the issuer's side of ${code}, which is @${aCookies.handle}'s job`);
if (job.same) findings.push(`⛔ /brick/${code} reads identically to its issuer and to a stranger`);

/* ⛔ THE DOOR. *Two members who declared different fields are offered different
   work — `matchesFor(you, …)` is the whole of it.* */
if (market.same) findings.push("⛔ the Market reads identically to two members who declared different fields");

/* ⛔ THE WORKSHOP — WHOSE PLAN LIMIT IS ON IT. *The protagonist runs blocks in
   this record; a member who joined minutes ago runs none, and the Workshop's
   own line is the figure that says which of the two it is answering for.* */
const RUN = /Running\s+(\d+) of/;
const aRuns = desk.a.match(RUN)?.[1] ?? null, bRuns = desk.b.match(RUN)?.[1] ?? null;
if (aRuns === null || bRuns === null) findings.push("the Workshop does not say how many blocks the member is running");
else for (const [who, n] of [[aCookies.handle, aRuns], [bCookies.handle, bRuns]])
  if (n !== "0") findings.push(`⛔ the Workshop tells @${who}, who joined minutes ago, that they are running ${n} blocks`);

/* ⛔ THE LENS RAIL — THE FIGURE THAT WAS THE PROTAGONIST'S. *Driven before the
   fix: "In your rooms 98", on a rail read by a member who is in none.* */
const ROOMS = /In your rooms\s*\n\s*([\d,]+)/;
const aRooms = lens.a.match(ROOMS)?.[1] ?? null, bRooms = lens.b.match(ROOMS)?.[1] ?? null;
if (aRooms === null || bRooms === null) findings.push("the lens rail has no “In your rooms” figure to read");
else for (const [who, n] of [[aCookies.handle, aRooms], [bCookies.handle, bRooms]])
  if (n !== "0") findings.push(`⛔ the lens rail offers @${who}, who is in no rooms, ${n} jobs “in your rooms”`);

/* ⛔ K2 · THE RACE IS THE SHARP ONE — *"a leaderboard that highlights the wrong
   person is worse than one that highlights nobody."* **A member who has
   finished nothing is unranked, and the doorway says the word.** */
for (const [who, txt] of [[aCookies.handle, race.a], [bCookies.handle, race.b]]) {
  const place = txt.match(/\n([0-9]+(?:st|nd|rd|th)|unranked)\n\s*you, on /);
  if (!place) findings.push(`the Race does not say where @${who} stands — the doorway figure could not be read`);
  else if (place[1] !== "unranked") findings.push(`⛔ the Race puts @${who}, who has finished nothing, at ${place[1]}`);
  if (/Your standing, not your place/.test(txt)) findings.push(`⛔ the Race draws a standing dial for @${who}, who has no standing`);
}

/* ⛔ K2 · THE ROOMS. *Nine rooms were the protagonist's; a member who joined
   minutes ago is in none, and the page says so rather than heading an empty
   grid.* */
for (const [who, txt] of [[aCookies.handle, rooms.a], [bCookies.handle, rooms.b]]) {
  if (!/You are not in any room yet/.test(txt)) findings.push(`⛔ @${who} is shown rooms as theirs, or an empty grid under a heading`);
  const scoped = txt.match(/In your rooms\s*\n\s*([\d,]+)/);
  if (scoped && scoped[1] !== "0") findings.push(`⛔ the Societies counts ${scoped[1]} jobs in @${who}'s rooms, and they are in none`);
}

/* ⛔ K2 · THE NETWORK. *Twenty-six reads of the protagonist on one page. A
   member with no confirmed work has no graph, and "You" must be them.* */
for (const [who, txt] of [[aCookies.handle, net.a], [bCookies.handle, net.b]])
  if (txt.includes("Ines Okonkwo")) findings.push(`⛔ the Network draws @${ME} into @${who}'s own graph`);

/* ⛔ K2 · PANTARA LIFE. *The gate is priced off a tier, and it was hers.* */
for (const [who, txt] of [[aCookies.handle, life.a], [bCookies.handle, life.b]])
  if (/people fit|listed as wanting/.test(txt)) findings.push(`⛔ Pantara Life let @${who} past a gate on somebody else's plan`);

/* ⛔ K3 · THE READ LEAK, DRIVEN WITH A MEMBER WHO IS NOT IN THE ROOM. *The
   filter was `t.members.includes(you) || t.kind === "society"`, and the second
   half let anybody read every society room's whole history.* **Both members are
   a third member here: neither is in any society.** */
if (room) {
  /* ⛔ THE COUNT ON THE TAB IS THE PROBE, AND FINDING THAT OUT COST A PASS.
     *The first version looked for the room's title and its last message in
     `main`'s text; neither is there, because the left column renders under a
     tab and the right pane says "Nothing open" until one is picked.* **What the
     surface DOES state, at rest, in a figure, is how many society rooms it is
     offering — and for a member in no society that is the leak, exact.** */
  const said = room.messages[room.messages.length - 1].body.slice(0, 40);
  for (const [who, list, direct] of [[aCookies.handle, inbox.a, byAddress.a], [bCookies.handle, inbox.b, byAddress.b]]) {
    /* ⚑ THE TAB CARRIES A COUNT ONLY WHEN THERE IS ONE TO CARRY — `count={n ||
       undefined}` — so "Societies" with a figure after it IS the leak, and
       "Societies" bare is the correct answer. */
    const tab = list.match(/Societies\s*\n\s*([0-9,]+)/);
    if (tab) findings.push(`⛔ the Inbox offers @${who} ${tab[1]} society rooms — they are in none`);
    if (list.includes(room.title) || list.includes(said))
      findings.push(`⛔ @${who} sees ${room.id} in their Inbox — a room they are not in`);
    if (direct.includes(said))
      findings.push(`⛔ @${who} opened ${room.id} by its address and READ it — the guard is a kind, not a membership`);
    /* ⛔ AND THE THIRD TAB. *`lib/outside.ts` is one member's connected mailbox
       — four strangers' emails with their bodies written out — and it had no
       owner at all, so every member's Inbox offered it as theirs.* */
    if (/\bOutside\b/.test(list))
      findings.push(`⛔ the Inbox offers @${who} an Outside mailbox — they have connected no account`);
  }
}

/* ⛔ K3 · AND THE REQUESTS. *Every row in `REQUESTS` is addressed to the
   protagonist, and the Inbox counted every open one as "waiting on you".* */
for (const [who, txt] of [[aCookies.handle, inbox.a], [bCookies.handle, inbox.b]]) {
  const wait = txt.match(/([0-9,]+)\s*\n\s*waiting on you/);
  if (wait && wait[1] !== "0") findings.push(`⛔ the Inbox tells @${who} that ${wait[1]} things are waiting on them, addressed to @${ME}`);
}

/* ⛔ K3 · THE DIARY AND ONE CALL. */
for (const [who, txt] of [[aCookies.handle, diary.a], [bCookies.handle, diary.b]])
  if (txt.includes("Ines Okonkwo")) findings.push(`⛔ the Workroom puts @${ME}'s day in front of @${who}`);
if (oneCall) for (const [who, txt] of [[aCookies.handle, oneCall.a], [bCookies.handle, oneCall.b]]) {
  if (!/This call is not yours to read/.test(txt)) findings.push(`⛔ @${who} read a call between two other people`);
  if (txt.includes("Ines Okonkwo")) findings.push(`⛔ the refusal on ${call.id} names a party to it — a refusal that leaks what it refuses is not one`);
}

/* ─── ROUND 26 · K5 · EVERY ROUTE, BOTH MEMBERS, AND ONE OF THEM HAS DONE NOTHING ──

   ⛔ **THE ROW'S OWN SENTENCE: "one of them is a member who has done nothing,
   and the assertion is that they SEE NOTHING, not that they see something
   small."**

   > # ⛔ **THE PROBE IS THE PRODUCT'S OWN IDIOLECT.** *This product marks a
   > figure that belongs to the reader by labelling it with "you" or "your" —
   > `VOICE.md` and twenty-seven surfaces of it. **So a figure under a "your"
   > label, read by a member who has done nothing, must be a zero or an absence
   > — on every route, with no exception that is not written down here.***

   ⚑ **AND THE EXCLUSIONS ARE DECLARED, EACH WITH ITS REASON**, the way
   `scripts/me.mjs` declares its exemptions — *because a label carrying "you"
   is not always a claim about the reader's own rows, and an undeclared
   exception is how a gate quietly stops checking.*

   ⛑ **WHAT IT FOUND ON ITS FIRST RUN, ACROSS 37 ROUTES:** *`/evidence/in` —
   which had no viewer and no gate at all — said **"Named you 145"**, "where you
   land" and "the categories you sell in" to a member who sells nothing; and
   `/seo?preview=1` said **"9 jobs drafted and waiting on you"** under a banner
   that already read "These are a worked example, not your figures."*        */
const YOURS = /\b(you|your)\b/i;
const ZERO = /^(£?0(\.0+)?%?|—|–|0)$/;
const FIGURE = /^(£?-?[\d][\d.,]*\s*[kmb]?%?|—|–)$/i;

/* ⛔ NOT A CLAIM ABOUT THE READER'S OWN ROWS. Each says why. */
const NOT_YOURS = [
  [/^What it cannot tell you$/, "a count of the Consensus's refusals — the room's name, not a figure about the reader"],
  [/you can read, of \d+ open$/, "a VISIBILITY figure: how much of the market this member may read, which is a fact about the market"],
  [/^Nothing here matches what you have set$/, "the result of a filter the reader set on this request"],
  [/^In your rooms$/, "the lens rail renders name-then-count, so the figure above this line belongs to the chip before it"],
  [/^You$/, "a node label on the network graph, not a figure"],
  [/^Rooms you cannot see from here$/, "a count of what is WITHHELD — correct precisely when the reader is in none"],
  [/^Nobody may introduce you\.$/, "a consent reading; its figure is the count it describes"],
];

const routeSet = screens();
B.spend(`every route — ${routeSet.routes.length} of ${routeSet.derived}`);
if (routeSet.missing.length) {
  console.log(`\n  ⛔ COULD NOT MEASURE — ${routeSet.missing.length} route pattern(s) have no example: ${routeSet.missing.join(", ")}\n`);
  await browser.close(); process.exit(2);
}

const sweep = [];
for (const { route } of routeSet.routes) {
  B.spend(route);
  const [ta, tb] = await Promise.all([
    (async () => { await pA.goto(BASE + route, { waitUntil: "domcontentloaded" }).catch(() => {}); await settle(pA); return pA.locator("main").innerText().catch(() => ""); })(),
    (async () => { await pB.goto(BASE + route, { waitUntil: "domcontentloaded" }).catch(() => {}); await settle(pB); return pB.locator("main").innerText().catch(() => ""); })(),
  ]);
  sweep.push({ route, a: ta, b: tb, same: ta === tb });
}

/* ⚑ `--look` DUMPS BOTH READINGS RATHER THAN JUDGING THEM. *An assertion that
   two members differ is only as good as the reason they differ, and a gate
   written from a guess about that reason is a gate about the guess.* */
if (process.argv.includes("--look")) {
  const { writeFileSync, mkdirSync } = await import("node:fs");
  mkdirSync("/tmp/mine", { recursive: true });
  for (const r of sweep) { writeFileSync(`/tmp/mine/route${r.route.replace(/[^a-z0-9]/gi, "_")}.a.txt`, r.a); writeFileSync(`/tmp/mine/route${r.route.replace(/[^a-z0-9]/gi, "_")}.b.txt`, r.b); }
  for (const [name, r] of Object.entries({ job, desk, market, lens, seeded, block, race, rooms, net, life, inbox, byAddress, diary, oneCall })) {
    writeFileSync(`/tmp/mine/${name}.a.txt`, r.a);
    writeFileSync(`/tmp/mine/${name}.b.txt`, r.b);
    console.log(`  ${name}: ${r.same ? "IDENTICAL" : "differs"}  (${r.a.length} / ${r.b.length} chars)`);
  }
  await browser.close(); process.exit(0);
}

/* ⛔ @B HAS DONE NOTHING. EVERY FIGURE LABELLED AS THEIRS MUST SAY SO. */
let claims = 0;
for (const { route, b } of sweep) {
  const L = b.split("\n").map((x) => x.trim());
  for (let i = 0; i < L.length - 1; i++) {
    if (!FIGURE.test(L[i]) || !YOURS.test(L[i + 1]) || L[i + 1].length > 70) continue;
    if (NOT_YOURS.some(([re]) => re.test(L[i + 1]))) continue;
    claims++;
    if (!ZERO.test(L[i]))
      findings.push(`⛔ ${route} tells @${bCookies.handle}, who has done nothing, "${L[i]} ${L[i + 1]}"`);
  }
}

/* ⛔ AND NEITHER OF THEM IS THE PROTAGONIST, ON HER OWN WORK. */
const leaked = [];
if (PARTY.test(seeded.a)) leaked.push(`@${aCookies.handle} on /brick/${hers.code}`);
if (PARTY.test(seeded.b)) leaked.push(`@${bCookies.handle} on /brick/${hers.code}`);
for (const [who, txt] of [[aCookies.handle, block.a], [bCookies.handle, block.b]]) {
  const held = txt.match(/You hold\s*\n?\s*(\d+)\s*\n?\s*of these/);
  if (held) leaked.push(`@${who} on /block/${herBlock.id} — told they hold ${held[1]} of its jobs`);
  else if (!/You hold none of these/.test(txt)) leaked.push(`@${who} on /block/${herBlock.id} — the page will not say what is theirs`);
}
for (const l of leaked) findings.push(`⛔ ${l} — @${ME}'s own side of her work, shown to somebody who is not her`);

if (SELFTEST) {
  /* both browsers carry ONE session, so every "they differ" must now be false */
  const differed = sweep.filter((r) => !r.same).map((r) => r.route);
  const caught = job.same && market.same && differed.length === 0;
  console.log(`\n  SELFTEST — @${bCookies.handle}'s browser was given @${aCookies.handle}'s session.`);
  console.log(`  The two routes this gate claims differ BY VIEWER must now be identical.\n`);
  console.log(`    /brick/${code}  ${job.same ? "identical" : "⛔ STILL DIFFERED"}`);
  console.log(`    /market        ${market.same ? "identical" : "⛔ STILL DIFFERED"}`);
  console.log(`    every route    ${differed.length === 0 ? `all ${sweep.length} identical` : `⛔ ${differed.length} STILL DIFFERED: ${differed.slice(0, 6).join(", ")}`}\n`);
  console.log(`  ${caught ? "✓  one session, one product — the difference is the viewer and nothing else." : "⛔  A ROUTE DIFFERED ON ONE SESSION — the gate is reading noise, not the viewer."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  MINE — @${aCookies.handle}, who posted ${code}, and @${bCookies.handle}, who has done nothing\n`);
console.log(`    ${!job.same ? "✓" : "✗"}  /brick/${code} reads differently to the two of them, in the same second`);
console.log(`    ${aIsParty ? "✓" : "✗"}  its issuer is shown their side of it`);
console.log(`    ${bIsNotParty ? "✓" : "✗"}  ⛔ and the other member is not`);
console.log(`    ${!market.same ? "✓" : "✗"}  the Market answers for the field each of them declared`);
console.log(`    ${aRuns === "0" && bRuns === "0" ? "✓" : "✗"}  the Workshop's plan limit is theirs — running ${aRuns} and ${bRuns}, not @${ME}'s`);
console.log(`    ${aRooms === "0" && bRooms === "0" ? "✓" : "✗"}  ⛔ the lens rail offers them ${aRooms} and ${bRooms} jobs “in your rooms” — they are in none`);
console.log(`    ${!leaked.length ? "✓" : "✗"}  ⛔ neither of them is @${ME} — her live job and her block show them nothing of hers`);
console.log(`    ${!findings.some((f) => f.includes("Race")) ? "✓" : "✗"}  the Race calls them unranked and draws no standing they have not earned`);
console.log(`    ${!findings.some((f) => f.startsWith("⛔ the Societies") || f.includes("shown rooms as theirs")) ? "✓" : "✗"}  the Societies says they are in no room, and counts nothing behind one`);
console.log(`    ${!findings.some((f) => f.includes("Network")) ? "✓" : "✗"}  the Network draws their graph and not hers`);
console.log(`    ${!findings.some((f) => f.includes("Pantara Life")) ? "✓" : "✗"}  Pantara Life prices its gate off their own tier`);
console.log(`    ${!findings.some((f) => f.includes("society rooms") || f.includes("by its address") || f.includes("a room they are not in")) ? "✓" : "✗"}  ⛔ neither reads ${room ? room.id : "a society room"} — not on the tab, not in the list, not by address`);
console.log(`    ${!findings.some((f) => f.includes("waiting on them")) ? "✓" : "✗"}  ⛔ and nothing addressed to @${ME} is counted as waiting on them`);
console.log(`    ${!findings.some((f) => f.includes("Outside mailbox")) ? "✓" : "✗"}  ⛔ no Outside tab — they have connected no account`);
console.log(`    ${!findings.some((f) => f.includes("Workroom")) ? "✓" : "✗"}  the Workroom is their own day`);
console.log(`    ${!findings.some((f) => f.includes("call")) ? "✓" : "✗"}  ⛔ a call between two other people refuses them, and names nobody`);
console.log(`    ${!findings.some((f) => f.includes("who has done nothing")) ? "✓" : "✗"}  ⛔ ${sweep.length} routes, ${claims} figures labelled as theirs — every one of them zero or absent\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  Two people, two products, one server, one second.\n");
process.exit(0);
