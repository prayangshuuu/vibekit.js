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

  const ticketUrl = page.url();
  await page.goto("/dashboard");
  await expect(page.getByRole("region", { name: "Ticket status overview" })).toContainText("Open or in progress");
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
    await admin.getByRole("navigation").getByRole("link", { name: "Admin", exact: true }).click();
    await admin.getByRole("link", { name: "Manage app" }).click();
    await admin.getByRole("checkbox", { name: "referrals", exact: true }).check();
    await admin.getByRole("checkbox", { name: "ai", exact: true }).check();
    await admin.getByRole("button", { name: "Save settings" }).click();
    const sudo = admin.getByRole("dialog", { name: "Verify your identity" });
    await sudo.getByLabel("Current password").fill(password);
    await sudo.getByLabel("Authenticator code").fill(await totp(key));
    await sudo.getByRole("button", { name: "Verify" }).click();
    const branding = await admin.request.get("/api/v1/branding");
    await expect.poll(async () => (await (await admin.request.get("/api/v1/branding")).json()).data.modules.referrals).toBe(true);
    expect(branding.ok()).toBe(true);

    await admin.getByRole("navigation", { name: "Administration sections" }).getByRole("link", { name: "Users", exact: true }).click();
    await admin.getByText(/Sample Member · member-/).click();
    await admin.getByRole("button", { name: "Impersonate user" }).click();
    await expect(admin.getByText("Viewing as Sample Member")).toBeVisible();
    expect((await admin.request.get("/api/v1/me")).status()).toBe(403);
    await admin.getByRole("button", { name: "Return to admin" }).click();
    await expect(admin.getByRole("heading", { name: "Manage app" })).toBeVisible();

    await page.goto(ticketUrl);
    await expect(page.getByText("Thanks for the report.")).toBeVisible();
    await expect(page.getByText("Resolved", { exact: true })).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Open workspace menu" }).click();
    const menu = page.getByRole("dialog", { name: "Workspace menu" });
    await expect(menu).toBeVisible();
    await menu.getByRole("link", { name: "AI workspace" }).click();
    await expect(page.getByRole("heading", { name: "AI workspace" })).toBeVisible();
    await expect(page.getByText("No prompts have been published.")).toBeVisible();
    for (const [path, title] of [["/referrals", "Referrals"], ["/developer/webhooks", "Webhooks"], ["/notifications", "Notifications"]]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    }
  } finally {
    await context.close();
  }
});

test("a personal account can use sudo, scoped tokens, WebAuthn, and persistent theme controls", async ({ page, request }) => {
  await page.goto("/register");
  const email = `security-${crypto.randomUUID()}@example.test`;
  await page.getByLabel("Name", { exact: true }).fill("Security Example");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create an account" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.getByLabel("Color theme").selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
  await page.getByLabel("Find a page").fill("account");
  await page.getByLabel("Find a page").press("Enter");
  await expect(page.getByRole("heading", { name: "Account settings" })).toBeVisible();

  await page.getByLabel("Token name").fill("Profile reader");
  await page.getByLabel("profile:read", { exact: true }).check();
  await page.getByRole("button", { name: "Create token" }).click();
  const sudo = page.getByRole("dialog", { name: "Verify your identity" });
  await expect(sudo).toBeVisible();
  await sudo.getByLabel("Current password").fill(password);
  await sudo.getByRole("button", { name: "Verify" }).click();
  await expect(sudo).not.toBeVisible();
  await expect(page.getByLabel("Token name")).toHaveValue("Profile reader");
  const secret = (await page.getByText(/^vk_[A-Za-z0-9_-]{43}$/).textContent())!;
  expect((await request.get("/api/v1/me", { headers: { Authorization: `Bearer ${secret}` } })).status()).toBe(200);
  expect((await request.get("/api/v1/tickets", { headers: { Authorization: `Bearer ${secret}` } })).status()).toBe(403);

  await page.getByRole("button", { name: "Create export" }).click();
  await expect(page.getByRole("button", { name: "Download JSON" })).toBeVisible();

  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", { options: {
    protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true,
  } });
  await page.getByLabel("Passkey name").fill("Test authenticator");
  await page.getByRole("button", { name: "Add passkey" }).click();
  await expect(page.getByText("Test authenticator", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByRole("button", { name: "Use a passkey" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});

test("public help and authentication states fit a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const [path, title] of [
    ["/", "Your next TypeScript app."],
    ["/login", "Sign in"],
    ["/register", "Create an account"],
    ["/forgot-password", "Password reset unavailable"],
    ["/reset-password", "Reset link unavailable"],
    ["/faq", "Frequently asked questions"],
    ["/knowledge", "Knowledge base"],
    ["/docs/api", "REST API reference"],
    ["/missing-page", "Page not found"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: title, exact: true }).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});
