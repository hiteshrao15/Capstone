import { expect, test } from "@playwright/test";
import { addTask, registerUser } from "./helpers.js";

test("search and combine status and priority filters", async ({ page }) => {
  await registerUser(page);
  await addTask(page, { title: "Repair database index", priority: "high" });
  await addTask(page, { title: "Prepare release notes", priority: "low" });

  const databaseTask = page.locator(".task-card").filter({ hasText: "Repair database index" });
  await databaseTask.getByRole("button", { name: "Start task" }).click();
  await page.getByLabel("Filter by status").selectOption("in_progress");
  await page.getByLabel("Filter by priority").selectOption("high");

  await expect(page.getByRole("heading", { name: "Repair database index" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Prepare release notes" })).toHaveCount(0);

  await page.getByRole("textbox", { name: "Search tasks" }).fill("database");
  await expect(page.getByRole("heading", { name: "Repair database index" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Prepare release notes" })).toHaveCount(0);

  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(page.getByRole("heading", { name: "Repair database index" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Prepare release notes" })).toBeVisible();
});
