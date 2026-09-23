/* ─── ROUND 22 · THE FUNNEL, WALKED ONCE AND SHARED ─────────────────────────

   ⛔ **TWO GATES DRIVE THIS DOOR — `join` (E1: a member row exists) and
   `profile` (E2: the answers are on the profile) — AND A SECOND COPY OF THE
   WALK IS HOW ONE OF THEM QUIETLY STOPS TESTING THE SAME THING.** *It is the
   same argument `lib/handles.ts` and `lib/mentions.ts` make about one rule with
   two readers, pointed at the harness.*

   ⚑ **THE SELECTORS COME FROM THE COMPONENT'S OWN LABELS.** A gate that guesses
   at a label goes green when the label changes.                            */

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

/** the step a page is on, for a finding that names where it stopped. */
export async function stepOf(p) {
  const t = await p.locator("main").innerText();
  return (t.match(/Step \d of \d · [^\n]+/) || ["off the funnel"])[0];
}
