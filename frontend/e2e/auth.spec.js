import { expect, test } from "@playwright/test";
import { registerUser, testPassword, uniqueEmail } from "./helpers.js";

test("register, sign out, and sign back in", async ({ page }) => {
  const email = await registerUser(page);
  await expect(page.getByRole("heading", { name: /Good work starts here/ })).toBeVisible();

  await page.locator(".profile-row").click();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("Email address").fill(email);
  await page.locator("input[autocomplete='current-password']").fill(testPassword);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: /Good work starts here/ })).toBeVisible();
});

test("reject invalid credentials and protect the dashboard", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("Email address").fill(uniqueEmail("unknown"));
  await page.locator("input[autocomplete='current-password']").fill("wrong-password-123");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText("Incorrect email or password")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
