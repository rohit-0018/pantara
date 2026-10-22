// Every preference in one list (client call 2026-10-19, item 18): Settings opens on it, it says each choice in words, and Change goes to it.
import { test, expect } from "@playwright/test";

const stamp = Date.now().toString(36).slice(-6);

test("Settings opens on the Overview, every preference is in the list under it, and each Change opens where it is set", async ({ page }) => {
  await page.goto("/join");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await page.getByLabel("Subject").fill(`g-prefs-${stamp}`);
  await page.getByLabel("Email").fill(`prefs-${stamp}@journey.test`);
  await page.getByLabel("Name").fill("Pref Person");
  await page.getByRole("button", { name: "Allow" }).click();
  await expect(page).toHaveURL(/\/join\?via=1/);
  const personHandle = `u-prefs-${stamp}`.slice(0, 30);
  await page.getByLabel(/username|handle/i).fill(personHandle);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).not.toHaveURL(/\/(join|verify)/);

  await page.goto("/start?step=who");
  await page.getByLabel(/A company, I'm setting it up/i).check();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/\/start\?step=company/);
  await page.getByLabel("Company name").fill(`Prefs ${stamp}`);
  await page.getByLabel("Company handle").fill(`prefs-${stamp}`);
  await page.getByRole("button", { name: "Create company" }).click();
  await expect(page).toHaveURL(/\/start\?step=work/);

  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Sign-in and devices.*Second factor is off/ })).toBeVisible(); // the tile flags what waits
  const room = page.locator("#preferences");
  await room.getByText("Show all").click();
  const signing = room.getByRole("region", { name: "Signing in" });
  await expect(signing.getByText("None yet (you sign in with a provider)")).toBeVisible(); // joined with Google: no password
  await expect(signing.getByText("Google")).toBeVisible();
  await expect(room.getByRole("region", { name: "Your social card" }).getByText("Not written yet")).toBeVisible();

  await room.getByRole("region", { name: "Who may reach you" }).getByRole("link", { name: /Who may write to you/ }).click(); // the row itself is the door
  await expect(page.locator("#privacy")).toBeVisible();
  await expect(room).toBeHidden();
});

test("Your data says how the export works and what is in it, from the list the export reads", async ({ page }) => {
  await page.goto("/join");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await page.getByLabel("Subject").fill(`g-export-${stamp}`);
  await page.getByLabel("Email").fill(`export-${stamp}@journey.test`);
  await page.getByLabel("Name").fill("Export Person");
  await page.getByRole("button", { name: "Allow" }).click();
  const personHandle2 = `u-export-${stamp}`.slice(0, 30);
  await page.getByLabel(/username|handle/i).fill(personHandle2);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).not.toHaveURL(/\/(join|verify)/);

  await page.goto("/start?step=who");
  await page.getByLabel(/A company, I'm setting it up/i).check();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/\/start\?step=company/);
  await page.getByLabel("Company name").fill(`Export ${stamp}`);
  await page.getByLabel("Company handle").fill(`export-${stamp}`);
  await page.getByRole("button", { name: "Create company" }).click();
  await expect(page).toHaveURL(/\/start\?step=work/);

  await page.goto("/settings#data");
  const room = page.locator("#data");
  await expect(room.getByText("The link stops working after 7 days")).toBeVisible();
  await room.getByText("What is in the file").click();
  await expect(room.getByRole("region", { name: "The assistant and the Studio" }).getByText(/Each time an AI model worked for you/)).toBeVisible();
  await expect(room.getByRole("region", { name: "Not in the file" }).getByText(/old passwords/)).toBeVisible();
  await room.getByRole("button", { name: "Build my export" }).click();
  await expect(page.getByText(/Building your file/)).toBeVisible();
});
