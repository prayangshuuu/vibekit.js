import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { password, totp } from "../tests/fixtures";

test("a member opens a ticket and an MFA-verified administrator answers", async ({ page, browser }, info) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Sample Member");
  await page.getByLabel("Email").fill(`member-${crypto.randomUUID()}@example.test`);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create an account" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.getByRole("navigation").getByRole("link", { name: "Support tickets" }).click();
  const subject = `Help with ${crypto.randomUUID()}`;
  await page.getByLabel("Subject").fill(subject);
  await page.getByLabel("Describe the issue").fill("I need help testing the app.");
  await page.getByRole("button", { name: "Submit ticket" }).click();
  await expect(page.getByRole("heading", { name: subject })).toBeVisible();

  const context = await browser.newContext({ baseURL: info.project.use.baseURL });
  try {
    const admin = await context.newPage();
    await admin.goto("/login");
    await admin.getByLabel("Email").fill("admin@example.test");
    await admin.getByLabel("Password").fill(password);
    await admin.getByRole("button", { name: "Sign in" }).click();
    await expect(admin.getByRole("heading", { name: "Two-factor verification" })).toBeVisible();
    const key = await readFile(join(info.config.metadata.testDirectory, "admin-totp"), "utf8");
    await admin.getByLabel("Authenticator code").fill(await totp(key));
    await admin.getByRole("button", { name: "Verify code" }).click();
    await admin.getByRole("link", { name: "Admin", exact: true }).click();
    await expect(admin.getByRole("heading", { name: "Admin" })).toBeVisible();
    await admin.getByRole("link", { name: new RegExp(subject) }).click();
    await admin.getByLabel("Reply", { exact: true }).fill("Thanks for the report.");
    await admin.getByRole("button", { name: "Send reply" }).click();
    await expect(admin.getByText("Thanks for the report.")).toBeVisible();
    await admin.getByLabel("Ticket status").selectOption("resolved");
    await admin.getByRole("button", { name: "Save status" }).click();
    await expect(admin.getByText("Resolved", { exact: true }).first()).toBeVisible();

    await admin.getByRole("navigation").getByRole("link", { name: "Account", exact: true }).click();
    await expect(admin.getByText("Your authenticator is on. Admin accounts require two-factor authentication.")).toBeVisible();
    await expect(admin.getByRole("button", { name: "Disable two-factor authentication" })).toHaveCount(0);

    await page.reload();
    await expect(page.getByText("Thanks for the report.")).toBeVisible();
    await expect(page.getByText("Resolved", { exact: true })).toBeVisible();
  } finally {
    await context.close();
  }
});
