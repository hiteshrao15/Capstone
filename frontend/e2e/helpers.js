import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";

export const testPassword = "browser-test-password-123";

export function uniqueEmail(prefix = "browser-test") {
  return `${prefix}-${randomUUID()}@example.com`;
}

export async function registerUser(page, email = uniqueEmail()) {
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Browser Test User");
  await page.getByLabel("Email address").fill(email);
  await page.locator("input[autocomplete='new-password']").fill(testPassword);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("region", { name: "Task statistics" })).toBeVisible();
  return email;
}

export async function addTask(page, { title, priority = "medium", description = "" }) {
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByRole("textbox", { name: "Task name" }).fill(title);
  if (description) {
    await page.getByRole("textbox", { name: "Description optional" }).fill(description);
  }
  await page.getByRole("dialog").getByRole("combobox").nth(0).selectOption(priority);
  await page.getByRole("dialog").getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
}
