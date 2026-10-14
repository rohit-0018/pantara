import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
/* ─── drive-money.mjs — THE MARKET'S MACHINERY, WALKED BY HAND ───────────────
   ⛔ `BRIEF-15` §M5: *"Drive each one end to end as a PERSON, from his
   signed-in account, before ticking it."* This is that walk, kept as a script
   so the next round can repeat it rather than take my word for it.

   ⛔ AS A PERSON, FROM THE SIGNED-IN ACCOUNT. No URL typed after the first, no
   seed read, no second account. Every step is a click a member could make. */
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const say = (s) => console.log(s);
const click = async (text) => {
  const ok = await p.evaluate((t) => {
    const e = [...document.querySelectorAll("a,button")].find((x) => (x.textContent||"").trim().startsWith(t));
    if (!e) return false; e.click(); return true;
  }, text);
  if (!ok) throw new Error(`no control reading "${text}"`);
  await p.waitForTimeout(900);
};
await p.goto(`${BASE}/`, { waitUntil: "networkidle" });
await p.waitForTimeout(600);

say("1 · from Home, click Money in the rail");
await p.evaluate(() => document.querySelector('.rail a[href="/money"]')?.click()
  || [...document.querySelectorAll('a[href="/money"]')][0]?.click());
await p.waitForTimeout(1200);
say(`   → ${await p.evaluate(() => location.pathname)}`);

say("2 · click Held in escrow");
await click("Held in escrow");
say(`   → ${await p.evaluate(() => location.pathname)}`);
const locked = await p.evaluate(() => (document.body.innerText.match(/Locked until: [^\n]{0,70}/g) ?? []).slice(0,2));
say(`   lines naming the criterion that holds the money: ${locked.length}`);
locked.forEach((l) => say(`     ${l}`));

say("3 · open one of those jobs");
/* open the job whose LINE names a criterion. Walk UP from the text node to the
   nearest ancestor holding a brick link — the line and the link are siblings
   several levels apart, which `a.closest()` cannot see. */
const code = await p.evaluate(() => {
  let found = null;
  for (const e of document.querySelectorAll("*")) {
    if (e.children.length || !/Locked until/.test(e.textContent || "")) continue;
    /* ⛔ THE CARD *IS* THE LINK. Two drafts of this walk looked for a brick
       link INSIDE an ancestor and found none, then widened until they hit the
       grid holding all eleven — so the driver opened whichever card was first.
       On /money the whole card is an <a>, so the ancestor to test is the
       ancestor ITSELF. Driven, not reasoned: printing the ancestor chain showed
       `DIV.hoverable:0 → A.arrive:0 → DIV:11`. */
    let up = e;
    for (let i = 0; i < 9 && up && !found; i++) {
      if (up.matches?.("a[href^='/brick/']")) found = up;
      up = up.parentElement;
    }
    if (found) break;
  }
  const row = found ?? [...document.querySelectorAll("a[href^='/brick/']")][0];
  if (!row) return null; row.click(); return row.getAttribute("href");
});
await p.waitForTimeout(1200);
say(`   → ${await p.evaluate(() => location.pathname)}`);
const onJob = await p.evaluate(() => {
  const t = document.body.innerText;
  return {
    pays: [...document.querySelectorAll(".wl-pays")].map((e) => e.textContent.trim()),
    escrow: t.includes("Escrow"),
    lock: (t.match(/£[\d,]+ locked|Everything released|Returned to the issuer/) ?? [])[0] ?? null,
    admits: t.includes("No contract is deployed"),
  };
});
say(`   criteria that release money: ${onJob.pays.join(" · ") || "none on this one"}`);
say(`   escrow panel: ${onJob.escrow} · lock: ${onJob.lock} · admits no contract: ${onJob.admits}`);

say("4 · back to Money, then Settled, and read what released a payment");
await p.goBack(); await p.waitForTimeout(900);
await click("Settled");
const causes = await p.evaluate(() => [...new Set((document.body.innerText.match(/Released on: [^\n]{0,60}/g) ?? []))].slice(0,3));
causes.forEach((c) => say(`     ${c}`));

say("5 · Paid in what — the non-cash components settling on their own terms");
await click("Still to come");
const cond = await p.evaluate(() => (document.body.innerText.match(/On: [^\n]{0,44}|Cliff not reached[^\n]{0,30}|Vesting monthly[^\n]{0,30}/g) ?? []).slice(0,3));
cond.forEach((c) => say(`     ${c}`));
await b.close();
