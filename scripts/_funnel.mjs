/* ─── ROUND 22 · THE FUNNEL, WALKED ONCE AND SHARED ─────────────────────────

   ⛔ **TWO GATES DRIVE THIS DOOR — `join` (E1: a member row exists) and
   `profile` (E2: the answers are on the profile) — AND A SECOND COPY OF THE
   WALK IS HOW ONE OF THEM QUIETLY STOPS TESTING THE SAME THING.** *It is the
   same argument `lib/handles.ts` and `lib/mentions.ts` make about one rule with
   two readers, pointed at the harness.*

   ⚑ **THE SELECTORS COME FROM THE COMPONENT'S OWN LABELS.** A gate that guesses
   at a label goes green when the label changes.                            */

/* ⛔ ROUND 25 · J3 · THE CREDENTIAL IS PART OF STEP ONE NOW. *His words: "Email
   and password and the email gets a one time code."* **Neither is optional, so
   a funnel driver that fills only the handle stops on step one with the control
   disabled** — which is what `npm run join` reported the moment the row landed,
   correctly. */
import { BASE, CREDENTIAL } from "./_base.mjs";

/* ⛔ ROUND 29 · N1 · MOVED TO `_base.mjs`, WHICH `signIn` ALSO READS. *This
   file declared it and `_base.mjs` typed the same two strings again; that file
   is the lower layer and already owns every other shared fact.* **Re-exported
   so no caller had to change.** */
export { CREDENTIAL };

export const ANSWERS = {
  kind: "A person",
  field: "Front End",
  capital: "Under £50k",
  consent: "Anyone",
  firstScreen: "Take your first job",
};

/** walk every step and leave the page on the last one, ready to finish. */
export async function fillFunnel(p, handle) {
  const next = async () => {
    await p.locator('button:has-text("Next")').first().click({ timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(450);
  };
  await p.locator('input[placeholder="yourname"]').first().fill(handle, { timeout: 8000 }).catch(() => {});
  /* the handle is asked of the record 300ms after the typing stops */
  await p.waitForTimeout(1400);
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS AND THE PASSWORD, ON THE SAME STEP. */
  await p.locator("#ob-email").fill(`${handle}@${CREDENTIAL.domain}`, { timeout: 8000 }).catch(() => {});
  await p.locator("#ob-pass").fill(CREDENTIAL.password, { timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(250);
  await next();
  await p.locator("main button").filter({ hasText: new RegExp(ANSWERS.kind) }).first().click({ timeout: 8000 }).catch(() => {});
  await next();
  await p.locator("main button").filter({ hasText: new RegExp(ANSWERS.field) }).first().click({ timeout: 8000 }).catch(() => {});
  await next();
  await p.locator("main button").filter({ hasText: new RegExp(ANSWERS.capital) }).first().click({ timeout: 8000 }).catch(() => {});
  await next();
  /* ⚑ THREE QUESTIONS ON ONE STEP, which is why the brief counts eight answers
     and the screen says six. Each group offers "Anyone" first. */
  for (const g of [0, 1, 2]) {
    await p.locator("main button").filter({ hasText: new RegExp(`^${ANSWERS.consent}$`) }).nth(g)
      .click({ timeout: 6000 }).catch(() => {});
    await p.waitForTimeout(150);
  }
  await next();
  await p.locator("main button").filter({ hasText: new RegExp(ANSWERS.firstScreen) }).first()
    .click({ timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(400);
}

/** press the act and wait for the arrival. Returns the url it landed on. */
export async function finishFunnel(p) {
  const finish = p.locator('button:has-text("Finish"), button:has-text("Making you a member")').first();
  if (!(await finish.isEnabled().catch(() => false))) return null;
  await finish.click({ timeout: 8000 }).catch(() => {});
  await p.waitForURL((u) => !u.pathname.startsWith("/onboarding"), { timeout: 15000 }).catch(() => {});
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 9000 }).catch(() => {});
  await p.waitForTimeout(400);
  return p.url();
}

/* ─── ROUND 25 · J3 · AND THE ADDRESS IS PROVEN, OR NOTHING CAN BE WRITTEN ──
   ⛔ **"An unverified account may READ and may not ACT" is `J3`'s third bullet
   and fourteen acts enforce it**, so a gate that joins through the funnel and
   then tries to change anything is refused by name — which is what `npm run
   edit` reported the moment the guard landed, correctly.
   ⚑ **THE CODE COMES FROM `.data/last-code.json`**, which `lib/db/mail.ts`
   writes only when no mail provider is configured and only outside production.
   *It is the only way a machine can drive a journey whose middle step is an
   inbox, and `scripts/_base.mjs` `signIn` reads the same file.*             */
export async function proveAddress(p, handle) {
  const { readFileSync, existsSync } = await import("node:fs");
  if (!existsSync(".data/last-code.json")) return "no mail provider and no .data/last-code.json";
  const sent = JSON.parse(readFileSync(".data/last-code.json", "utf8"));
  if (handle && sent.email !== `${handle}@${CREDENTIAL.domain}`) return `the last code went to ${sent.email}`;
  /* ⛔ AN ABSOLUTE URL: a page's request context has no base, and the relative
     form threw `Invalid URL` on the first run. The address is derived once, in
     `_base.mjs`, and never typed. */
  const r = await p.request.post(`${BASE}/api/verify`, { data: { code: sent.code } });
  return r.ok() ? null : `the code was refused: ${r.status()}`;
}

/** the step a page is on, for a finding that names where it stopped. */
export async function stepOf(p) {
  const t = await p.locator("main").innerText();
  return (t.match(/Step \d of \d · [^\n]+/) || ["off the funnel"])[0];
}
