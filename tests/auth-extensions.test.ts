import { migrate } from "drizzle-orm/pglite/migrator";
import { expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { createAuth } from "@/auth/server";
import { createLocalDatabase } from "@/db/client";
import { session, user } from "@/db/schema";
import { cookieHeader, password, totp } from "./fixtures";

it("sends an email OTP through the provider adapter and preserves enrolled MFA", async () => {
  const baseURL = "http://localhost:3000";
  const db = createLocalDatabase();
  const auth = createAuth(db, { baseURL, secret: "auth-extension-test-secret-used-only-in-isolation", email: true });
  let emailedCode = "";
  vi.stubEnv("RESEND_API_KEY", "test");
  vi.stubEnv("EMAIL_FROM", "test@example.test");
  vi.stubGlobal("fetch", vi.fn(async (_url, init?: RequestInit) => {
    const { text } = JSON.parse(String(init?.body)) as { text: string };
    emailedCode = text.match(/\b\d{6}\b/)?.[0] ?? "";
    return new Response("{}", { status: 200 });
  }));
  try {
    await migrate(db, { migrationsFolder: "./drizzle" });
    const enrol = await auth.api.signUpEmail({ body: { name: "OTP Example", email: "otp@example.test", password }, asResponse: true });
    const { user: identity } = await enrol.json();
    await db.update(user).set({ emailVerified: true }).where(eq(user.id, identity.id));
    const login = await auth.api.signInEmail({ body: { email: identity.email, password }, asResponse: true });
    const headers = new Headers({ cookie: cookieHeader(login) });
    const setup = await auth.api.enableTwoFactor({ headers, body: { password } });
    if (setup.method !== "totp") throw new Error("Expected TOTP enrollment.");
    const secret = new URL(setup.totpURI).searchParams.get("secret")!;
    await auth.api.verifyTOTP({ headers, body: { code: await totp(secret) } });
    await db.delete(session).where(eq(session.userId, identity.id));

    const otpHeaders = { origin: baseURL, "content-type": "application/json" };
    const sent = await auth.handler(new Request(`${baseURL}/api/auth/email-otp/send-verification-otp`, {
      method: "POST", headers: otpHeaders, body: JSON.stringify({ email: identity.email, type: "sign-in" }),
    }));
    expect(sent.status).toBe(200);
    expect(emailedCode).toMatch(/^\d{6}$/);
    const signed = await auth.handler(new Request(`${baseURL}/api/auth/sign-in/email-otp`, {
      method: "POST", headers: otpHeaders, body: JSON.stringify({ email: identity.email, otp: emailedCode }),
    }));
    expect(signed.status).toBe(200);
    const pending = await auth.api.getSession({ headers: new Headers({ cookie: cookieHeader(signed) }) });
    expect(pending?.session.needsMfa).toBe(true);
  } finally {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    await db.$client.close();
  }
});
