// One theme for the whole of Pantara, the member's choice (2026-11-18): it was worn page by page, so walking between places painted the
// wait in the light theme and then the page dark. Now every page wears the chosen theme from its first frame, the switch is in the top
// bar on every page, and the choice holds across places and reloads, signed in or out.
import { test, expect, type Page } from "@playwright/test";
import { member, join, context } from "./helpers";

type Frame = { path: string; night: boolean };
const rail = (page: Page) => page.getByRole("complementary", { name: "Places and account" });

/** Press a link, noting on every frame the address and whether the night is on, until the page is past its loading screen. */
async function walk(page: Page, press: () => Promise<void>, path: string): Promise<Frame[]> {
  await page.evaluate(() => {
    const w = window as unknown as { frames$: Frame[]; stop$: boolean };
    w.frames$ = []; w.stop$ = false;
    const tick = () => { w.frames$.push({ path: location.pathname, night: document.documentElement.hasAttribute("data-night") }); if (!w.stop$) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await press();
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await expect(page.locator('[role="status"][aria-busy="true"]')).toHaveCount(0); // the page itself, past its loading screen (ui/Skeleton)
  return page.evaluate(() => { const w = window as unknown as { frames$: Frame[]; stop$: boolean }; w.stop$ = true; return w.frames$; });
}
const off = (frames: Frame[], night: boolean) => frames.filter((f) => f.night !== night).map((f) => f.path);

test("the chosen theme is worn by every page from its first frame, switched from the top bar of any page, and kept", async ({ browser }) => {
  // @spec §Every screen · 4 (the loading state); design/11 (one theme, the member's)
  const m = member("night");
  const ctx = await context(browser);
  const page = await ctx.newPage();
  // the switch's circle is a view transition, which a busy headless browser can leave unfinished, so the theme never lands (the full run of
  // 2026-12-12, twice; alone it passed). What is checked here is the theme each page wears, so the switch changes it directly.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await join(page, m);
  await page.evaluate(() => { document.cookie = "pantara-nav=all; path=/; samesite=lax"; }); // every place open, as a member may choose (search/unlock)
  // the night by default, on the places that always wore it and on the ones that never did (Settings), and on the way between them
  await page.goto("/settings");
  await expect(page.locator("html")).toHaveAttribute("data-night", "");
  for (const [to, path] of [["Market", "/market"], ["My Work", "/work"], ["Inbox", "/inbox"], ["Money", "/money"]] as const) {
    const frames = await walk(page, () => rail(page).getByRole("navigation", { name: "Places" }).getByRole("link", { name: new RegExp(`^${to}`) }).click(), path);
    expect(frames.some((f) => f.path === path), `to ${path}: no frame was noted on the new page`).toBe(true);
    expect(off(frames, true), `to ${path}: frames in the light theme`).toEqual([]);
  }
  const toYou = await walk(page, () => rail(page).getByRole("link", { name: "You", exact: true }).click(), "/settings");
  expect(off(toYou, true), "to /settings: frames in the light theme").toEqual([]);
  // the switch sits in the top bar of a page that was never a night room; the light theme, chosen, holds the same way and through a reload
  await page.getByRole("banner").getByRole("button", { name: "Light theme" }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-night", "");
  const lit = await walk(page, () => rail(page).getByRole("navigation", { name: "Places" }).getByRole("link", { name: /^Market/ }).click(), "/market");
  expect(off(lit, false), "to /market in the light theme: frames of the night").toEqual([]);
  await page.reload();
  await expect(page.locator("html")).not.toHaveAttribute("data-night", "");
  await page.getByRole("banner").getByRole("button", { name: "Night theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-night", "");
  await ctx.close();
  // signed out: the same night by default, and the same switch in the bar
  const stranger = await browser.newContext();
  const front = await stranger.newPage();
  await front.emulateMedia({ reducedMotion: "reduce" });
  await front.goto("/welcome");
  await expect(front.locator("html")).toHaveAttribute("data-night", "");
  await front.getByRole("banner").getByRole("button", { name: "Light theme" }).click();
  await front.goto("/directory");
  await expect(front.locator("html")).not.toHaveAttribute("data-night", "");
  await stranger.close();
});
