/* ⛔ ROUND 21 · D4 · SIGNED IN. Every route requires a session now, so a
   cookieless context is redirected to the front door and a gate without one
   would measure the door and report it as the product. */
/* ─── ROUND 15 · §M4 · A GATE THAT READS THE MANIFEST ────────────────────────

   ⛔ SEVENTEEN SCRIPTS AND NOT ONE OF THEM OPENED `MANIFEST.tsv`. Every other
   instrument in this repo measures how the product LOOKS — type on a rung,
   contrast, clutter, whitespace, a hidden first frame, a sentence in the wrong
   voice. **Not one measured whether the product DOES what the record says it
   does**, which is why the founder could see gaps while every gate said green.

   ⛔ AND `built` IN THAT FILE IS A HAND-WRITTEN CLAIM. Nobody has ever had to
   defend one. So this gate draws the distinction the brief names — DESIGNED is
   not a lesser PROVEN, it is a different claim — and prints both counts every
   run, so the gap between them is a number somebody has to look at.

     REACHABLE  the `where` resolves. A route answers 200 and renders something
                that is not an error; a file exists. **Every row is checked for
                this, and a row that fails it is a lie in the record.**
     PROVEN     a PROBE ran in a real browser and exercised the objective's own
                claim. Only rows with a probe below can earn it.

   ⚑ WHY NOT A PROBE PER ROW, WHICH IS THE OBVIOUS ASK. 258 rows, and a probe
   is only worth anything if it tests the CLAIM rather than the presence of a
   heading — the difference between "the word Escrow is on the page" and "money
   moves from held to released and both records say so". Two hundred and fifty
   shallow probes would be the same false green in a new coat. The probes below
   are the ones this round's work depends on, and the table is the place the
   next round adds to.

   ⛔ A PROBE MAY NOT PASS BY FINDING WORDS. Each one below either drives a
   control and reads what changed, or reads a figure and checks it against the
   record. `scripts/walk.mjs` already fails a page for the words it carries;
   this fails it for what it cannot do.

     node scripts/spec.mjs             every row
     node scripts/spec.mjs --probes    only the rows with a probe
     node scripts/spec.mjs --part "The Market"
*/
import { readFileSync, existsSync } from "node:fs";
import { chromium } from "playwright";
import { BASE, aim, budget, signedIn } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
/* ⛔ ROUND 19 · S7 · a bound and a heartbeat, both from `_base.mjs`. */
const B = budget({ seconds: 600, label: "spec", every: 20 });

const rows = readFileSync("MANIFEST.tsv", "utf8").trim().split("\n").slice(1)
  .map((l) => { const [part, n, objective, status, where, note] = l.split("\t"); return { part, n, objective, status, where, note }; });

/* a `where` may name several places, separated by commas, and a route may be a
   dynamic segment — which cannot be fetched without an id */
const SAMPLE = {
  "/brick/[code]": "/brick/PR-0108",
  "/block/[id]": "/block/BL-0104",
  "/venture/[id]": "/venture/ostium",
  "/society/[id]": "/society/assurance",
  "/record/[handle]": "/record/kasper",
  "/life/[handle]": "/life/ines",
  "/call/[id]": "/call/call-15",
  "/pair/[handle]": "/pair/lucia",
  "/market/[lens]": "/market/open",
};

function places(where) {
  if (!where || where === "—") return [];
  return where.split(",").map((s) => s.trim()).filter(Boolean).map((p) => SAMPLE[p] ?? p);
}

/* ─── THE PROBES ─────────────────────────────────────────────────────────────
   Keyed `part §n`. Each is given a fresh page and returns a string on failure,
   nothing on success. They run against the SIGNED-IN ACCOUNT, because that is
   the only account the founder has — `scripts/reach.mjs` is the gate for that
   rule and this one honours it. */
const PROBE = {
  /* ── the Market's machinery, §M5 ─────────────────────────────────────────── */
  "The Market §19": async (p) => {
    /* ⛔ NON-CUSTODIAL ESCROW, ON A JOB THAT HAS ONE. The first version of this
       probe drove `/brick/PR-0108` and reported "no escrow address" — and it
       was WRONG about the product: PR-0108 is OPEN, and an open job correctly
       has no escrow because nothing is held until somebody takes it. A probe
       that picks the wrong instance fails the product for being right. It
       drives a job in a state where an escrow must exist.

       What it asks: the contract is on the record, the lock states a FIGURE
       rather than a boolean, every release names its cause, and the permanent
       admission is on the page. */
    await p.goto(`${BASE}/brick/CP-0108`, { waitUntil: "networkidle" });
    const v = await p.evaluate(() => {
      const t = document.body.innerText;
      const i = t.indexOf("Escrow");
      const panel = i < 0 ? "" : t.slice(i, i + 700);
      return {
        panel: i >= 0,
        addr: /0x[0-9a-f]{8,}/.test(panel),
        state: /£[\d,]+ locked|Everything released|Returned to the issuer/.test(panel),
        causes: (panel.match(/the whole job was accepted|Coverage at|Adversary model|Gas cost|Deployed to|No external call/g) ?? []).length,
        say: /No contract is deployed/.test(panel),
      };
    });
    if (!v.panel) return "no escrow panel on a settled job";
    if (!v.addr) return "no contract address on the record";
    if (!v.state) return "the lock is not stated as a figure — a boolean is not an escrow";
    if (!v.causes) return "a release with no cause: the money moved and nothing says what let it";
    if (!v.say) return "the page does not admit that no contract is deployed";
  },

  /* ── the Market, §M5 ─────────────────────────────────────────────────────── */
  "The Market §13": async (p) => {
    /* ⛔ ASSEMBLY, AND THE TWO CLAUSES THAT MAKE IT MORE THAN A BUNDLE.
       "combines several bricks into one engagement with SPLIT CONSIDERATION
       and a SINGLE ACCEPTANCE PATH."

         · split consideration — the one price divides per job, the division is
           stated before acceptance, and the parts sum to the price. An
           engagement whose parts did not add up would be asking somebody to
           agree to a total;
         · single acceptance path — it takes the SAME one control every other
           offer takes. A second Accept button would be a second way to do the
           thing the Clerk's §1 says there is one of.

       And the consequence that closes offers has to count EVERY job the press
       takes, not the one whose page you happen to be standing on. */
    await p.goto(`${BASE}/brick/LE-0136`, { waitUntil: "networkidle" });
    await p.evaluate(() => localStorage.removeItem("pantara.clerk.accepted.v1"));
    await p.reload({ waitUntil: "networkidle" });
    await p.waitForTimeout(800);

    const eng = await p.evaluate(() => {
      const row = [...document.querySelectorAll(".of-row")].find((r) => r.querySelector(".of-eng"));
      if (!row) return null;
      return {
        head: row.querySelector(".of-eng b")?.textContent ?? "",
        parts: row.querySelector(".of-eng i")?.textContent ?? "",
        price: row.querySelector(".of-price")?.textContent ?? "",
        controls: [...row.querySelectorAll("button")].map((b) => b.textContent.trim()),
      };
    });
    if (!eng) return "no engagement on a desk where the issuer has three open jobs in one field";
    if (eng.controls.length !== 1 || eng.controls[0] !== "Accept this one")
      return `an engagement takes a different control from every other offer: ${eng.controls.join(" / ")}`;

    const parts = [...eng.parts.matchAll(/£([\d,]+)/g)].map((m) => Number(m[1].replace(/,/g, "")));
    const total = Number((eng.price.match(/£([\d,]+)/) ?? [, "0"])[1].replace(/,/g, ""));
    if (parts.length < 2) return "the engagement states no split, so a reader is agreeing to a total";
    const sum = parts.reduce((a, b) => a + b, 0);
    if (sum !== total) return `the split sums to £${sum.toLocaleString("en-GB")} against a price of £${total.toLocaleString("en-GB")}`;
    const n = Number((eng.head.match(/(\d+) jobs/) ?? [, "0"])[1]);
    if (parts.length !== n) return `it says ${n} jobs and splits ${parts.length} ways`;

    /* and the press names every job, and closes the offers on all of them */
    await p.evaluate(() => {
      const row = [...document.querySelectorAll(".of-row")].find((r) => r.querySelector(".of-eng"));
      row.querySelector(".of-go").click();
    });
    await p.waitForTimeout(400);
    const cons = await p.$$eval(".of-ask .of-cons li", (ls) => ls.map((l) => l.innerText));
    if (!cons.length) return "the engagement offers no confirmation";
    const hands = cons[0];
    const codes = [...eng.parts.matchAll(/([A-Z]{2}-\d{4})/g)].map((m) => m[1]);
    for (const c of codes) if (!hands.includes(c)) return `the confirmation does not name ${c}, which the press takes`;
    if (!/on the record/.test(hands)) return "it does not say the jobs stay separate rows on the record";
    const fourth = cons[cons.length - 1];
    const closes = Number((fourth.match(/(\d+) other offers close/) ?? [, "0"])[1]);
    if (closes <= 3) return `the engagement takes ${codes.length} jobs and reports ${closes} closing offers — the other jobs' offers are uncounted`;
    await p.evaluate(() => localStorage.removeItem("pantara.clerk.accepted.v1"));
  },

  /* ── the Consensus, §M7 ──────────────────────────────────────────────────── */
  "The Consensus §6": async (p) => {
    /* ⛔ THE ROW SAID `absent` AND THE PAGE SAID "no such table exists", AND
       BOTH WERE WRONG. Four posts carry an `outsideEvent` with a source, a
       date and the type code it bears on. So the probe asks two things: that
       the overlay is drawn from those items, and — the part that matters more
       — that it still REFUSES to attribute anything to them. An overlay that
       shaded a region behind a line would be making the causal claim four
       dated items cannot support, and it would look like a feature. */
    await p.goto(`${BASE}/consensus/limits`, { waitUntil: "networkidle" });
    await p.waitForTimeout(800);
    const sec = await p.evaluate(() => {
      const el = document.querySelector("#overlay");
      return el ? {
        marks: el.querySelectorAll("svg line[stroke-dasharray]").length,
        items: [...el.querySelectorAll("span")].map((s) => s.textContent ?? ""),
        text: el.innerText,
      } : null;
    });
    if (!sec) return "no overlay on the page — the refusal is still the whole answer";
    if (!sec.marks) return "the series carries no dated marks, so nothing was placed against it";
    const all = await p.evaluate(() => [...document.querySelectorAll("#overlay [style*='border-left']")].map((e) => e.innerText));
    const sourced = sec.items.filter((t) => /FCA Register|Official Journal|Companies House|Financial Times/.test(t));
    if (!sourced.length) return "no item names the register it came from";
    if (!/bears on/.test(sec.text)) return "no item says which instrument it bears on — placement by resemblance is what the refusal forbade";
    if (!/says when/.test(sec.text)) return "the overlay does not refuse the causal reading it invites";
    /* and the old refusal must be gone, or the page contradicts itself */
    const stale = await p.evaluate(() => /no such table exists/.test(document.body.innerText));
    if (stale) return "the page still says the events table does not exist, four rows below the events";

    /* ⛔ AND ONE CHECK IS DELIBERATELY NOT HERE, WHICH IS WORTH SAYING. The
       rule that an item is placed by IDENTIFIER and never by resemblance
       cannot be seen from this page: breaking `policyEvents` to attach every
       item to one field left the page internally consistent — four items, each
       saying "bears on X in Y", each surviving the right filter — and wrong.
       A probe that reads the DOM can only check the page agrees with itself.
       `scripts/drive-overlay.mjs` imports the module and checks the claim
       against the record, which is the only place the claim lives. What this
       does check is that the filter partitions them at all, since an overlay
       that ignored the field would put every item on every series. */
    const FIELDS = { SC: "Security & Audit", PR: "Protocol Engineering", TK: "Mechanism & Tokenomics" };
    const counts = [];
    for (const [d, name] of Object.entries(FIELDS)) {
      await p.goto(`${BASE}/consensus/limits?d=${d}`, { waitUntil: "networkidle" });
      await p.waitForTimeout(500);
      const here = await p.evaluate(() => [...document.querySelectorAll("#overlay [style*='border-left']")].map((e) => e.innerText));
      counts.push(here.length);
      const stray = here.filter((t) => !t.includes(` in ${name}`));
      if (stray.length) return `an item survives the ${name} filter and says it belongs elsewhere: "${stray[0].split("\n").pop()}"`;
    }
    if (counts.reduce((a, b) => a + b, 0) === 0) return "no item survives any field filter, so nothing is placed in a field at all";
    if (counts.every((c) => c === all.length)) return "every item appears under every field — the overlay is not scoped to a series at all";
  },

  /* ── the Workroom, §M8 ───────────────────────────────────────────────────── */
  "The Workroom §12": async (p) => {
    /* ⛔ BOTH HALVES ARE FILES, SO BOTH CAN BE PROBED FOR REAL. A genuine
       `.ics` is written whose events overlap this account's own proposed
       calls — which is what a busy person's calendar does — and the panel has
       to find them and NAME them. Then an accepted call comes back out and the
       BYTES are read, because whether Outlook opens a `.ics` or silently skips
       it is decided by CRLF line endings and a well-formed VEVENT, and neither
       is visible on any screen. */
    const { writeFileSync, rmSync, readFileSync } = await import("node:fs");
    const pad = (n) => String(n).padStart(2, "0");
    const utc = (t) => { const d = new Date(t);
      return `${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`; };

    await p.goto(`${BASE}/workroom`, { waitUntil: "networkidle" });
    await p.waitForTimeout(800);
    const slots = await p.evaluate(() => [...document.querySelectorAll(".cal-row span")].length);
    if (!await p.$(".cal-file")) return "the panel offers no way to read a calendar";

    /* the times come off the page's own write-back rows, so the clash is
       against a real proposed call rather than against a fixture */
    const when = await p.evaluate(() => [...document.querySelectorAll(".cal-out")].length);
    if (!when) return "no accepted call offers a way to write it back";

    const [dl] = await Promise.all([
      p.waitForEvent("download"),
      p.evaluate(() => document.querySelector(".cal-out").click()),
    ]);
    const out = `/tmp/spec-${dl.suggestedFilename()}`;
    await dl.saveAs(out);
    const text = readFileSync(out, "utf8");
    rmSync(out);
    if (!/BEGIN:VEVENT[\s\S]*END:VEVENT/.test(text)) return "the written file holds no VEVENT";
    const m = text.match(/DTSTART:(\d{8}T\d{6}Z)[\s\S]*?DTEND:(\d{8}T\d{6}Z)/);
    if (!m) return "the written event carries no start and end in UTC";
    if (!/SUMMARY:Pantara call with \S/.test(text)) return "the written event does not say who the call is with";
    if (/[^\r]\n/.test(text)) return "the written file is not CRLF — Outlook skips it silently";

    /* now read one back in, built to collide with the call just written out */
    const iso = (v) => Date.UTC(+v.slice(0,4), +v.slice(4,6)-1, +v.slice(6,8), +v.slice(9,11), +v.slice(11,13), +v.slice(13,15));
    const s0 = iso(m[1]), e0 = iso(m[2]);
    const ics = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Spec//EN","BEGIN:VEVENT","UID:spec@t",
      `DTSTART:${utc(s0 + 60_000)}`, `DTEND:${utc(e0 - 60_000)}`,
      "SUMMARY:Quarterly board review with the whole investment committee an\r\n d two observers",
      "END:VEVENT","END:VCALENDAR"].join("\r\n") + "\r\n";
    const file = "/tmp/spec-cal.ics";
    writeFileSync(file, ics);
    await p.setInputFiles(".cal-file", file);
    await p.waitForTimeout(600);
    rmSync(file);

    const read = await p.evaluate(() => {
      const el = document.querySelector(".cal-read");
      return el ? { count: el.querySelector("b")?.textContent ?? "", hits: [...el.querySelectorAll(".cal-hit")].map((h) => h.innerText), clear: !!el.querySelector(".cal-clear") } : null;
    });
    if (!read) return "the file went in and nothing was reported";
    if (!/1 busy block/.test(read.count)) return `the import reports "${read.count}" for a one-event file`;
    if (!read.hits.length) return "an event laid over a proposed call was read and no clash was reported";
    if (!/committee and two observers/.test(read.hits.join(" "))) return "a folded SUMMARY was not unfolded — the event name is cut";
    void slots;
  },

  /* ── the Wire, §M8 ───────────────────────────────────────────────────────── */
  "The Wire §15": async (p) => {
    /* ⛔ THE CLAUSE WORTH PROBING IS THE LAST ONE — "under the consent and
       VISIBILITY rules it obeys elsewhere". The Society's §10 says what
       elsewhere means: tagged in a room, it reads only that room. So the same
       question, tagged on a public post and on a room post INCHES APART IN THE
       SAME FEED, must read two different row sets and say which. A leak here
       would print a true sentence and still be a leak, which is why "the
       answer is correct" is not the test. */
    const ask = async (wantRoom) => {
      await p.goto(`${BASE}/wire`, { waitUntil: "networkidle" });
      await p.waitForTimeout(1000);
      const ok = await p.evaluate((room) => {
        const arts = [...document.querySelectorAll("article[data-audience]")]
          .filter((a) => a.querySelector('button.act[aria-label="reply"]'));
        const art = arts.find((a) => room
          ? a.getAttribute("data-audience") !== "everyone"
          : a.getAttribute("data-audience") === "everyone");
        if (!art) return false;
        art.querySelector('button.act[aria-label="reply"]').click();
        return true;
      }, wantRoom);
      if (!ok) return null;
      await p.waitForTimeout(350);
      const go = await p.$(".an-tag-go");
      if (!go) return null;
      await go.click();
      await p.waitForTimeout(200);
      await p.evaluate(() => {
        const t = document.querySelector('textarea[aria-label="Your reply"]');
        const set = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
        set.call(t, t.value + " what does Legal cost");
        t.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await p.waitForTimeout(200);
      await p.evaluate(() => [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === "Reply").click());
      await p.waitForTimeout(600);
      return p.evaluate(() => {
        const el = document.querySelector(".an-ans");
        return el ? { body: el.querySelector(".an-ans-body")?.textContent ?? "", scope: el.querySelector(".an-ans-scope")?.textContent ?? "" } : null;
      });
    };

    const pub = await ask(false);
    if (!pub) return "tagging the Analyst on a public post answers nothing in place";
    if (!pub.scope) return "the answer states no scope — a figure whose denominator is a visibility rule has to name it";
    if (!/posted in the open/.test(pub.scope)) return `a public answer does not say it read only public rows: "${pub.scope.slice(0, 60)}"`;

    const room = await ask(true);
    if (!room) return "tagging the Analyst on a room post answers nothing in place";
    if (!/issued inside .* and nothing outside it/.test(room.scope)) return `a room answer does not say it read only that room: "${room.scope.slice(0, 60)}"`;
    if (room.scope === pub.scope) return "the same question reads the same rows in a room and in the open — the room leaked";
    const n = (s) => Number((s.match(/(\d[\d,]*) jobs/) ?? [, "0"])[1].replace(/,/g, ""));
    if (n(room.scope) >= n(pub.scope)) return `a room read ${n(room.scope)} rows against the open feed's ${n(pub.scope)} — the scope is not narrowing`;
  },

  /* ── Trust and Safety, §M8 ───────────────────────────────────────────────── */
  "Trust and Safety §7": async (p) => {
    /* ⛔ THREE CONDITIONS, AND THE ROW IS `partial` ON PURPOSE. The signed-in
       account is the subject of none of the eight decisions on this record, so
       nobody can press the control from it and this probe does not pretend
       otherwise. It checks the three conditions the objective states, which are
       true or false independently of who is looking:

         ONE appeal   — no decision carries two
         A WINDOW     — every decision states how much of its own is left
         A DIFFERENT  — the reviewer is never the decider and never a party.
         REVIEWER       Checked across the whole record, not the visible row. */
    await p.goto(`${BASE}/trust`, { waitUntil: "networkidle" });
    await p.waitForTimeout(800);
    const rows = await p.$$eval("[data-appeal]", (rs) => rs.map((r) => ({
      id: r.getAttribute("data-appeal"),
      window: r.querySelector(".ap-win")?.textContent ?? "",
      reviewer: r.querySelector(".ap-had")?.innerText ?? "",
    })));
    if (!rows.length) return "no decisions on the page, so the rule is a sentence again";
    const noWindow = rows.filter((r) => !/\d+ (day|days) (left|ago)/.test(r.window));
    if (noWindow.length) return `${noWindow.length} decisions state no window — a window nobody can read is not a window`;
    const twice = rows.filter((r) => rows.filter((x) => x.id === r.id).length > 1);
    if (twice.length) return "the same decision is listed twice, so its one appeal is two";
    const appealed = rows.filter((r) => r.reviewer);
    for (const a of appealed) {
      if (!/no party to this, and not the person who decided it/.test(a.reviewer))
        return "an appeal names a reviewer without saying they are a different one";
    }
    const rule = await p.evaluate(() => document.querySelector(".ap-rule")?.textContent ?? "");
    if (!/One appeal each/.test(rule)) return "the surface does not state the one-appeal rule";
    if (!/never goes back to the person who/.test(rule)) return "the surface does not state the different-reviewer rule";

    /* ⛔ AND THE LAST CHECK IS THE ONE THAT KEEPS THE ROW `partial`, WHICH IS
       WHY IT IS IN THE PROBE AT ALL. A probe that tested only the three
       conditions would PASS, and this gate correctly reports a passing probe on
       a `partial` row as the record understating itself — so the probe and the
       record would disagree every run until somebody silenced one of them. It
       asks for the whole objective instead: a decision this account may appeal.
       There is none, the string below says so, and the row lands where it
       belongs — "not yet claimed `built`, and the probe agrees". */
    const raise = await p.$$eval(".ap-go", (b) => b.length);
    if (!raise) return "no decision on this record landed on the signed-in account, so the raise control cannot be pressed from it";
  },

  /* ── the Clerk, §M8 ──────────────────────────────────────────────────────── */
  "The Clerk §1": async (p) => {
    /* ⛔ THE ACCEPTANCE EVENT, AND THE TWO THINGS A HAPPY PATH NEVER SHOWS.
       The objective is ONE TERMINAL DECISION whose acceptance does three
       things in one transaction. So: there must be exactly ONE control per
       offer — a Decline beside each Accept would mean you may decline three
       and leave the fourth open, which is the thing "terminal" forbids — and
       the receipt must state the SAME figures the confirmation stated, because
       a receipt that says less was written to get past somebody. */
    await p.goto(`${BASE}/brick/DS-0129`, { waitUntil: "networkidle" });
    await p.evaluate(() => localStorage.removeItem("pantara.clerk.accepted.v1"));
    await p.reload({ waitUntil: "networkidle" });
    await p.waitForTimeout(800);

    const rows = await p.$$eval(".of-row", (rs) => rs.map((r) =>
      [...r.querySelectorAll("button")].map((x) => x.textContent.trim())));
    if (!rows.length) return "no offers on an open job the signed-in account issued";
    const two = rows.filter((c) => c.length !== 1 || c[0] !== "Accept this one");
    if (two.length) return `an offer with more than one decision on it: ${two[0].join(" / ")}`;

    await p.evaluate(() => document.querySelectorAll(".of-go")[0].click());
    await p.waitForTimeout(400);
    const cons = await p.$$eval(".of-ask .of-cons li", (ls) => ls.map((l) => ({
      what: l.querySelector("b").textContent, detail: l.querySelector("span").textContent })));
    if (cons.length !== 4) return `the confirmation states ${cons.length} consequences, and the transaction has four`;
    const last = cons[3];
    if (!/offers? close/.test(last.what)) return "the confirmation never says the other offers close";
    if (!/hear nothing/.test(last.detail)) return "it does not name the people the decision lands on";
    for (const c of cons.slice(0, 3)) {
      if (!/\d/.test(c.detail)) return `a consequence with no figure in it: "${c.what}"`;
    }

    await p.evaluate(() => document.querySelector(".of-yes").click());
    await p.waitForTimeout(600);
    const receipt = await p.evaluate(() => document.querySelector(".of-event")?.innerText ?? "");
    if (!receipt) return "the press cleared the list and left no event";
    for (const c of cons) {
      if (!receipt.includes(c.detail.slice(0, 40))) return `the receipt drops a consequence the confirmation made: "${c.what}"`;
    }
    if (!/Closed by the same press/.test(receipt)) return "the closed offers are not on the event";

    await p.reload({ waitUntil: "networkidle" });
    await p.waitForTimeout(800);
    if (!await p.evaluate(() => !!document.querySelector(".of-event"))) return "the event did not survive a reload — it was a boolean";
    await p.evaluate(() => localStorage.removeItem("pantara.clerk.accepted.v1"));
  },

  /* ── the Network, §M8 ────────────────────────────────────────────────────── */
  "The Network §10": async (p) => {
    /* ⛔ REFUSAL AND TUNING, AND THE CLAIM IS THE PART A SCREENSHOT CANNOT
       SHOW. The row said *"a vertical can be dismissed. The reason is not yet
       applied to future detection"* — so the thing to test is the SECOND
       sentence, and the only way to test it is to refuse, RELOAD, and see
       whether the detector's fresh output still has the hole in it.

       And it checks the promise against the delivery. The ground states how
       many cards it will take before it is pressed; if that number and the
       number that goes are ever different, the label is decoration. */
    await p.goto(`${BASE}/network`, { waitUntil: "networkidle" });
    await p.evaluate(() => localStorage.removeItem("pantara.network.tuning.v1"));
    await p.reload({ waitUntil: "networkidle" });
    await p.waitForTimeout(900);

    const count = () => p.$$eval("[data-pair]", (c) => c.length);
    const before = await count();
    if (!before) return "no pairs detected at all — nothing to refuse";

    await p.evaluate(() => [...document.querySelector("[data-pair]").querySelectorAll("button")]
      .find((x) => x.textContent.trim() === "Not relevant")?.click());
    await p.waitForTimeout(400);

    const grounds = await p.$$eval(".tn-ground", (gs) => gs.map((g) => ({
      label: g.querySelector("b").textContent, says: g.querySelector("span").textContent })));
    if (!grounds.length) return "the refusal offers no grounds — `Not relevant` names nothing the detector knows";
    const field = grounds.find((g) => g.label === "Wrong field");
    if (!field) return "no field ground, and the field is what the detector matched on";
    const m = field.says.match(/and (\d+) more/);
    const promised = m ? Number(m[1]) : (/and one more/.test(field.says) ? 1 : 0);
    if (!/Takes this/.test(field.says)) return "a ground that does not say what it takes is the black box again";

    await p.evaluate(() => [...document.querySelectorAll(".tn-ground")]
      .find((g) => g.querySelector("b").textContent === "Wrong field").click());
    await p.waitForTimeout(700);
    const turned = await p.$$eval("[data-gone]", (c) => c.length);
    if (turned !== promised + 1) return `it promised ${promised + 1} and took ${turned}`;

    /* ⛔ THE RELOAD IS THE OBJECTIVE. A fresh `verticals()`, and the ground
       has to still bite. */
    await p.reload({ waitUntil: "networkidle" });
    await p.waitForTimeout(900);
    const after = await count();
    if (after !== before - (promised + 1)) return `the refusal did not survive the reload — ${after} pairs, expected ${before - (promised + 1)}`;
    const bar = await p.evaluate(() => document.body.innerText);
    if (!/You hid \d+/.test(bar)) return "nothing on the shelf says what is being withheld";

    /* and it can be lifted */
    await p.evaluate(() => [...document.querySelectorAll("button")]
      .find((x) => /✕$/.test(x.textContent.trim()))?.click());
    await p.waitForTimeout(600);
    if (await count() !== before) return "lifting the ground did not bring its pairs back";
    await p.evaluate(() => localStorage.removeItem("pantara.network.tuning.v1"));
  },

  "The Network §19": async (p) => {
    /* ⛔ DEMAND PUBLICATION, AND A SIGNAL IS ONLY REAL IF IT IS SOMEWHERE THE
       PUBLISHER DID NOT PUT IT. So this never types the second URL: it presses
       the control on `/network`, then FOLLOWS THE LINK the confirmation
       offers, and reads the market for the fact the wall cannot carry — who is
       held up and what is queued behind the job.

       And it checks the promise against the delivery, the same rule §10
       follows: the control states how many people it reaches before the press,
       so a market panel that appears without them is decoration. */
    await p.goto(`${BASE}/network`, { waitUntil: "networkidle" });
    await p.evaluate(() => localStorage.removeItem("pantara.network.demand.v1"));
    await p.reload({ waitUntil: "networkidle" });
    await p.waitForTimeout(900);

    const go = await p.$$(".wt-go");
    if (!go.length) return "no stuck job offers a way to say you are waiting";
    await go[0].click();
    await p.waitForTimeout(400);

    const says = await p.evaluate(() => document.querySelector(".wt-ask span")?.textContent ?? "");
    if (!says) return "the control opens and says nothing about what it does";
    if (!/Tells the|Nobody on the market/.test(says)) return `it does not say who it reaches: "${says.slice(0, 60)}"`;
    const behind = /more jobs sit/.test(says) || /another job sits/.test(says);

    await p.evaluate(() => [...document.querySelectorAll(".wt-ask button")]
      .find((x) => x.textContent.trim() === "Say it")?.click());
    await p.waitForTimeout(500);
    const href = await p.evaluate(() => document.querySelector(".wt-said a")?.getAttribute("href"));
    if (!href) return "it was published and offers no way to read where it went";

    await Promise.all([
      p.waitForNavigation({ waitUntil: "networkidle" }),
      p.evaluate(() => document.querySelector(".wt-said a").click()),
    ]);
    await p.waitForTimeout(900);

    const panel = await p.evaluate(() => document.querySelector(".wt-here")?.innerText ?? "");
    if (!panel) return "the signal is not on the market it said it was on";
    if (!/held up by it/.test(panel)) return "the market panel does not name who is held up";
    if (behind && !/behind it/.test(panel)) return "the control promised a queue behind it and the panel states none";
    if (!/your own browser/.test(panel)) return "the panel does not say where the signal actually lives";

    /* and it comes down */
    await p.goto(`${BASE}/network`, { waitUntil: "networkidle" });
    await p.waitForTimeout(700);
    await p.evaluate(() => document.querySelector(".wt-undo")?.click());
    await p.waitForTimeout(400);
    await p.goto(`${BASE}${href}`, { waitUntil: "networkidle" });
    await p.waitForTimeout(700);
    if (await p.evaluate(() => !!document.querySelector(".wt-here"))) return "taking it down left it on the market";
    await p.evaluate(() => localStorage.removeItem("pantara.network.demand.v1"));
  },

  "The Network §22": async (p) => {
    /* ⛔ THE ONLY PROBE HERE THAT LEAVES THE PAGE. Every other one reads the
       DOM, because every other objective is satisfied on screen. This one is
       not: the row said *"the export control is present and states what it
       would produce. No file is generated"*, so the only question worth asking
       is whether a FILE arrives — and the only way to ask it is to catch the
       download and read the bytes.

       And it checks the bytes rather than the byte count, because the objective
       is not "a file" but *"exported as data you own"*: a header, one row per
       edge, and the job code on every row. An export that dropped the job code
       would be a contact list. */
    await p.goto(`${BASE}/network`, { waitUntil: "networkidle" });
    const btn = await p.$(".xp-go");
    if (!btn) return "no export control on the page";
    let dl;
    try { [dl] = await Promise.all([p.waitForEvent("download", { timeout: 8000 }), btn.click()]); }
    catch { return "the control was clicked and no file was produced"; }
    const path = await dl.path();
    const text = readFileSync(path, "utf8");
    const lines = text.trim().split("\n");
    if (!/^handle,name,job,/.test(lines[0])) return "the file has no header naming its columns";
    if (lines.length < 3) return `only ${lines.length - 1} row(s) exported from a graph of dozens`;
    const jobless = lines.slice(1).filter((l) => !/,[A-Z]{2}-\d{4},/.test(l)).length;
    if (jobless) return `${jobless} rows name no job — an export without the job behind the edge is a contact list`;
  },

  "The Market §20": async (p) => {
    /* ⛔ MILESTONE ACCEPTANCE. Ordered criteria and a true denominator are the
       half that was already built; the half that made it `partial` is that
       money was never bound to a criterion, so `partial acceptance visible per
       criterion` was untestable. PR-0255 is a job where it IS bound, and the
       probe demands the binding show on the surface a holder reads. */
    await p.goto(`${BASE}/brick/PR-0255`, { waitUntil: "networkidle" });
    const v = await p.evaluate(() => {
      const t = document.body.innerText;
      const crit = [...t.matchAll(/Criterion (\d+) ·/g)].map((m) => Number(m[1]));
      const met = t.match(/(\d+)\s*of\s*(\d+) met/);
      return { crit, met: met && [Number(met[1]), Number(met[2])] };
    });
    if (v.crit.length < 2) return "fewer than two ordered criteria on the job";
    if (v.crit.join() !== v.crit.slice().sort((a, b) => a - b).join()) return "criteria are not in order";
    if (!v.met) return "no met-of-total figure";
    if (v.met[1] !== v.crit.length) return `the progress denominator (${v.met[1]}) is not the criteria count (${v.crit.length})`;
    const pays = await p.evaluate(() => document.querySelectorAll(".wl-pays").length);
    if (!pays) return "no criterion on this job states what meeting it releases";
  },

  "The Market §23": async (p) => {
    /* ⛔ TOKEN AND EQUITY SETTLEMENT. Not "the word Equity is on the page" —
       each non-cash component must carry its OWN release condition and be
       settled separately from the cash beside it. `/money/pending` is the
       deferred half and each row must say what releases it. */
    await p.goto(`${BASE}/money/pending`, { waitUntil: "networkidle" });
    const v = await p.evaluate(() => {
      const t = document.body.innerText;
      return {
        kinds: ["Equity", "Token", "Convertible", "Revenue share"].filter((k) => t.includes(k)),
        conditions: (t.match(/On: |Cliff not reached|Vesting monthly/g) ?? []).length,
      };
    });
    if (v.kinds.length < 2) return `only ${v.kinds.length} non-cash instrument kind(s) are settling separately`;
    if (v.conditions < 2) return "deferred components do not each carry their own release condition";
  },

  "The Market §12": async (p) => {
    /* ⛔ CREDENTIAL VERIFICATION. `taxonomy.ts` has carried `requiresCredential`
       on three domains since round one and NOTHING read it — the manifest said
       "category access reads them" and a grep across the tree found no reader.
       The probe demands the refusal fire at the point of action and NAME the
       credential, because a rule nobody can see is a rule nobody learns. */
    await p.goto(`${BASE}/brick/SC-0164`, { waitUntil: "networkidle" });
    const v = await p.evaluate(() => {
      const t = document.body.innerText;
      const i = t.indexOf("is licensed");
      return { fires: i >= 0, names: /needs a registered audit firm|needs an SRA number|needs an FCA registration/.test(t),
        says: /Yours carries/.test(t) };
    });
    if (!v.fires) return "a licensed field does not refuse an unlicensed member at the point of taking";
    if (!v.names) return "the refusal does not name the credential the field requires";
    if (!v.says) return "the refusal does not say what the member's record actually carries";
  },

  "My Work §6": async (p) => {
    /* ⛔ CAPACITY LIMITS FOR NEWCOMERS, AND THIS ONE CANNOT BE PROVEN BY
       CLICKING. The rule caps how much an UNPROVEN member may hold, and the
       signed-in account has 32 confirmed deliveries — so it correctly does not
       bind her, and `npm run reach` must not be made to say otherwise. A rule
       that is rightly inapplicable to the founder's account is not the same
       thing as a feature he cannot reach.

       What IS reachable, and what this probe demands: the LADDER on /work,
       which states the whole rule, the four steps of it, and where the reader
       stands. A cap whose shape a member cannot see is a cap they cannot plan
       around — and the panel it replaced said, in full, "Not enforced, and the
       reason is structural." */
    await p.goto(`${BASE}/work`, { waitUntil: "networkidle" });
    const v = await p.evaluate(() => {
      const t = document.body.innerText;
      return {
        ladder: /None confirmed yet/.test(t) && /no newcomer cap/.test(t),
        steps: (t.match(/\d+ at once/g) ?? []).length,
        standing: /so this rule/.test(t),
        admits: /Not enforced, and the reason is structural/.test(t),
      };
    });
    if (v.admits) return "the surface still says the rule is not enforced";
    if (!v.ladder) return "no ladder stating the rule";
    if (v.steps < 3) return `only ${v.steps} steps of the ladder are stated`;
    if (!v.standing) return "the ladder does not say where this member stands on it";
  },

  "The Inbox §8": async (p) => {
    /* ⛔ CONSENT OVER REACH, PROVEN BY THE CONTROL CHANGING. The manifest said
       the rules "exist on their record and card, and the messaging layer does
       not read them yet" — and `life.ts` DID read one, spending it on the words
       "or ask them directly" rather than on refusing anything. A rule read and
       then ignored is worse than one never read: it looks enforced.

       So the probe steps the deck until it meets somebody who has closed their
       door, and demands the right verdict be WITHDRAWN rather than merely
       annotated. */
    await p.goto(`${BASE}/life?preview=1`, { waitUntil: "networkidle" });
    await p.evaluate(() => [...document.querySelectorAll(".fmt-opt")].find((e) => e.textContent.trim() === "Swipe")?.click());
    await p.waitForTimeout(700);
    for (let i = 0; i < 12; i++) {
      const v = await p.evaluate(() => {
        const top = document.querySelector(".sw-card:not(.sw-behind)");
        const yes = [...document.querySelectorAll(".sw-act")].find((e) => e.dataset.yes !== undefined);
        return { stated: !!top?.querySelector(".pc-reach"), shut: !!top?.querySelector(".pc-reach[data-shut]"),
          blocked: !!yes?.disabled, label: yes?.textContent?.trim() };
      });
      if (!v.stated) return "the card does not state their contact rule at all";
      if (v.shut) {
        if (!v.blocked) return "somebody has closed their door and the deck still offers to ask them";
        if (v.label !== "Cannot ask") return `the control does not say why it is off — it reads "${v.label}"`;
        return;
      }
      await p.keyboard.press("ArrowLeft");
      await p.waitForTimeout(380);
    }
    return "no member with a closed door in the first twelve cards — the rule cannot be exercised";
  },

  /* ── §M1's own claim, so a later round cannot undo it quietly ────────────── */
  "Motion §7": async (p) => {
    await p.goto(`${BASE}/market`, { waitUntil: "networkidle" });
    await p.evaluate(() => { document.querySelector(".rail").dataset.spec = "1"; });
    const href = await p.evaluate(() => document.querySelector('a[href^="/brick/"]')?.getAttribute("href"));
    await p.evaluate((h) => document.querySelector(`a[href="${h}"]`)?.click(), href);
    await p.waitForTimeout(1600);
    const same = await p.evaluate(() => document.querySelector(".rail")?.dataset.spec === "1");
    if (!same) return "the rail remounted across a navigation — the chrome flickers again";
  },
};

/* ─── run ────────────────────────────────────────────────────────────────── */
const only = process.argv.includes("--probes");
const partArg = process.argv.indexOf("--part");
const part = partArg > -1 ? process.argv[partArg + 1] : null;

/* ⛔ PROBES RUN ON `partial` AND `absent` ROWS TOO, AND THAT IS THE POINT.
   A probe is a statement of what the objective must do. Running it only where
   the record already claims `built` would mean the gate could never tell you
   the record is BEHIND the product — which, four rounds after the last update,
   is exactly the direction it was wrong in. A probe that passes on a row marked
   `partial` is a finding: the row understates itself. */
const work = rows
  .filter((r) => r.status === "built" || PROBE[`${r.part} §${r.n}`])
  .filter((r) => !part || r.part === part)
  .filter((r) => !only || PROBE[`${r.part} §${r.n}`]);

const browser = await chromium.launch();
const page = await (await signedIn(browser, { viewport: { width: 1440, height: 900 } })).newPage();

const unreachable = [];
const failed = [];
const understated = [];
const stillShort = [];
let proven = 0, reachable = 0, noWhere = 0;
const seen = new Map();

for (const r of work) {
  B.spend(r.where ?? r.part ?? "probe");
  const key = `${r.part} §${r.n}`;
  const ps = places(r.where);
  if (!ps.length) { noWhere++; unreachable.push([key, r.objective, "claims `built` and names nowhere"]); continue; }

  let ok = true, why = "";
  for (const where of ps) {
    if (where.startsWith("/")) {
      if (!seen.has(where)) {
        try {
          const res = await page.goto(BASE + where, { waitUntil: "domcontentloaded" });
          await page.waitForTimeout(140);
          const bad = await page.evaluate(() => {
            const t = document.body.innerText;
            return !document.title ? "no title — the page did not render"
              : /Application error|This page could not be found|Unhandled Runtime/i.test(t) ? "the route errored"
              : t.trim().length < 40 ? "the route rendered almost nothing" : null;
          });
          seen.set(where, res && res.status() >= 400 ? `HTTP ${res.status()}` : bad);
        } catch (e) { seen.set(where, `did not load — ${String(e).slice(0, 48)}`); }
      }
      const v = seen.get(where);
      if (v) { ok = false; why = `${where}: ${v}`; break; }
    } else {
      /* a file `where` is a pointer into the source, and the only honest check
         is that the pointer still resolves — a moved file is a stale record.
         ⛔ A BARE FILENAME IS AMBIGUOUS AND THE FIRST RUN PROVED IT: the gate
         guessed `src/components/` and reported `motion.theme.ts` — which is at
         the REPO ROOT and is named as such in `CLAUDE.md` — as missing. A gate
         whose first two findings are its own guess is a gate nobody believes.
         Every plausible root, and a miss only when none of them has it. */
      const cands = where.includes("/") ? [where]
        : [where, `src/components/${where}`, `src/lib/${where}`, `src/app/${where}`];
      if (!cands.some((f) => existsSync(f))) { ok = false; why = `${where}: no such file`; break; }
    }
  }
  if (!ok) { unreachable.push([key, r.objective, why]); continue; }
  reachable++;

  const probe = PROBE[key];
  if (!probe) continue;
  const claimed = r.status === "built";
  const pp = await (await signedIn(browser, { viewport: { width: 1440, height: 900 } })).newPage();
  try {
    const bad = await probe(pp);
    if (bad) { if (claimed) failed.push([key, r.objective, bad]); else stillShort.push([key, r.objective, bad]); }
    else { proven++; if (!claimed) understated.push([key, r.objective, r.status]); }
  } catch (e) {
    const w = `probe threw — ${String(e).split("\n")[0].slice(0, 70)}`;
    if (claimed) failed.push([key, r.objective, w]); else stillShort.push([key, r.objective, w]);
  }
  await pp.close();
}
await browser.close();

const probed = work.filter((r) => PROBE[`${r.part} §${r.n}`]).length;
console.log(`\n  SPEC — ${work.length} objectives marked \`built\``);
console.log(`         ${reachable} REACHABLE · ${proven} of ${probed} PROVEN by a probe\n`);

if (unreachable.length) {
  console.log(`  ⛔ ${unreachable.length} claim \`built\` and cannot be reached\n`);
  for (const [k, o, w] of unreachable) console.log(`    ${k.padEnd(22)} ${o}\n      ${w}`);
  console.log("");
}
if (failed.length) {
  console.log(`  ⛔ ${failed.length} are reachable and FAIL their own claim\n`);
  for (const [k, o, w] of failed) console.log(`    ${k.padEnd(22)} ${o}\n      ${w}`);
  console.log("");
}
if (stillShort.length) {
  console.log(`  ${stillShort.length} not yet claimed \`built\`, and the probe agrees\n`);
  for (const [k, o, w] of stillShort) console.log(`    ${k.padEnd(22)} ${o}\n      ${w}`);
  console.log("");
}
if (understated.length) {
  console.log(`  ⛔ ${understated.length} PASS their probe and the record still says otherwise\n`);
  for (const [k, o, st] of understated) console.log(`    ${k.padEnd(22)} ${o} — marked \`${st}\``);
  console.log("");
}

if (!unreachable.length && !failed.length && !understated.length) {
  console.log(`  Every \`built\` row resolves, and no probe contradicts the record.`);
  console.log(`  ⚑ ${work.length - probed} rows are DESIGNED — reachable, never driven. That gap is the work.\n`);
  process.exit(0);
}
process.exit(1);
