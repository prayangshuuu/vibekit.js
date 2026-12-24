import { base32 } from "@better-auth/utils/base32";
import { createOTP } from "@better-auth/utils/otp";
import { eq } from "drizzle-orm";
import { createAuth } from "../src/auth/server";
import { session, user } from "../src/db/schema";
import type { Database } from "../src/db/client";

export const password = "vibekit-test-password";

export function cookieHeader(response: Response) {
  return response.headers.getSetCookie().filter((value) => !value.includes("Max-Age=0"))
    .map((value) => value.split(";")[0]).join("; ");
}

export function totp(key: string) {
  return createOTP(base32.decode(key)).totp();
}

export async function createTestAdmin(db: Database, auth: ReturnType<typeof createAuth>, email: string) {
  const response = await auth.api.signUpEmail({ body: { name: "Test Admin", email, password }, asResponse: true });
  const { user: identity } = await response.json();
  const setup = await auth.api.enableTwoFactor({ headers: new Headers({ cookie: cookieHeader(response) }), body: { password } });
  if (setup.method !== "totp") throw new Error("TOTP setup failed.");
  const key = new URL(setup.totpURI).searchParams.get("secret")!;
  await auth.api.verifyTOTP({ headers: new Headers({ cookie: cookieHeader(response) }), body: { code: await totp(key) } });
  await db.transaction(async (tx) => {
    await tx.update(user).set({ role: "admin" }).where(eq(user.id, identity.id));
    await tx.delete(session).where(eq(session.userId, identity.id));
  });
  return { key, admin: { id: identity.id as string, role: "admin", twoFactorEnabled: true } };
}
