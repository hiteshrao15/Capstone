import { expect, test } from "@playwright/test";
import { registerUser } from "./helpers.js";

test("create, edit, complete, and delete a task", async ({ page }) => {
  await registerUser(page);

  await page.getByRole("button", { name: "Create your first task" }).click();
  await page.getByRole("textbox", { name: "Task name" }).fill("Write API tests");
  await page.getByRole("textbox", { name: "Description optional" }).fill("Cover the main user journey");
  await page.getByRole("dialog").getByRole("combobox").nth(0).selectOption("high");
  await page.getByLabel("Due date optional").fill("2099-12-31");
  await page.getByRole("dialog").getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("heading", { name: "Write API tests" })).toBeVisible();

  await page.getByRole("button", { name: "Edit Write API tests" }).click();
  await page.getByRole("textbox", { name: "Task name" }).fill("Write complete API tests");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Write complete API tests" })).toBeVisible();

  await page.getByRole("button", { name: "Mark as completed" }).click();
  await expect(page.locator(".task-card .status-pill")).toHaveText("Completed");
  await expect(page.getByText("100% of your tasks")).toBeVisible();

  await page.getByRole("button", { name: "Delete Write complete API tests" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete task" }).click();
  await expect(page.getByRole("heading", { name: "Your page is clear" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "All tasks 0" })).toBeVisible();
});
