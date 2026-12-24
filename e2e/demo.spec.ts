import { expect, test } from "@playwright/test";

test("demo roles work in one click and cannot see a different workspace", async ({ page, browser }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /Demo User/ }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("navigation").getByRole("link", { name: "Admin", exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Open a support ticket" }).click();
  const subject = `Sandbox ticket ${crypto.randomUUID()}`;
  await page.getByLabel("Subject").fill(subject);
  await page.getByLabel("Describe the issue").fill("Only these demo roles should see this conversation.");
  await page.getByRole("button", { name: "Submit ticket" }).click();
  await expect(page.getByRole("heading", { name: subject })).toBeVisible();
  const url = new URL(page.url());
  const id = url.pathname.split("/").at(-1);

  await page.getByRole("button", { name: "Switch to Demo Admin" }).click();
  await expect(page.getByRole("heading", { name: "Admin", exact: true })).toBeVisible();
  await page.getByRole("link", { name: new RegExp(subject) }).click();
  await page.getByLabel("Reply", { exact: true }).fill("Demo reply");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText("Demo reply")).toBeVisible();

  const other = await browser.newContext({ baseURL: info.project.use.baseURL });
  try {
    const admin = await other.newPage();
    await admin.goto("/login");
    await admin.getByRole("button", { name: /Demo Admin/ }).click();
    await expect(admin.getByRole("heading", { name: "Admin", exact: true })).toBeVisible();
    await expect(admin.getByRole("link", { name: new RegExp(subject) })).toHaveCount(0);
    expect((await admin.request.get(`/api/v1/admin/tickets/${id}`)).status()).toBe(404);
    expect((await admin.request.post("/api/auth/sign-in/demo", {
      headers: { origin: "https://example.test" }, data: { role: "admin" },
    })).status()).toBe(403);
  } finally {
    await other.close();
  }

  await page.getByRole("button", { name: "Switch to Demo User" }).click();
  await page.getByRole("link", { name: new RegExp(subject) }).click();
  await expect(page.getByText("Demo reply")).toBeVisible();
});
