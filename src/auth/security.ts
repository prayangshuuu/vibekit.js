import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { account, session as sessions } from "@/db/schema";
import { getDb } from "@/db/client";
import { getAuth } from "./server";

export const credentialInput = z.strictObject({
  password: z.string().max(128).optional(),
  code: z.string().min(6).max(40).optional(),
  recovery: z.boolean().optional(),
});

export async function confirmIdentity(headers: Headers, input: z.infer<typeof credentialInput>, mode: "mfa" | "sudo") {
  const auth = getAuth();
  const context = await auth.api.getSession({ headers });
  if (!context || context.user.demoWorkspace || context.session.impersonatedBy) return false;
  if (mode === "mfa" && !context.session.needsMfa) return true;
  if (mode === "sudo" && context.session.needsMfa) return false;
  try {
    if (mode === "sudo") {
      const [credential] = await getDb().select({ password: account.password }).from(account)
        .where(and(eq(account.userId, context.user.id), eq(account.providerId, "credential")));
      if (credential?.password) {
        if (!input.password) return false;
        await auth.api.verifyPassword({ headers, body: { password: input.password } });
      } else if (!context.user.twoFactorEnabled) return false;
    }
    if (context.user.twoFactorEnabled) {
      if (!input.code) return false;
      const verify = input.recovery && mode === "mfa" ? auth.api.verifyBackupCode : auth.api.verifyTOTP;
      await verify({ headers, body: { code: input.code } });
    } else if (mode === "mfa") return false;

    await getDb().update(sessions).set(mode === "mfa"
      ? { needsMfa: false }
      : { sudoUntil: new Date(Date.now() + 5 * 60_000) })
      .where(and(eq(sessions.id, context.session.id), eq(sessions.userId, context.user.id)));
    return true;
  } catch {
    return false;
  }
}
