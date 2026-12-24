import { betterAuth } from "better-auth/minimal";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { twoFactor } from "better-auth/plugins/two-factor";
import { getDb, type Database } from "@/db/client";
import { demoSignIn } from "./demo";
import { quickDemoEnabled } from "./demo-config";
import * as schema from "@/db/schema";

const accountUpdates = new Set(["/update-user", "/delete-user", "/change-email", "/change-password", "/set-password"]);

async function sendAuthMail(to: string, subject: string, url: string) {
  const { RESEND_API_KEY, EMAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !EMAIL_FROM) throw new Error("Configure RESEND_API_KEY and EMAIL_FROM.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: EMAIL_FROM, to, subject, text: url }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Email provider returned HTTP ${response.status}.`);
}

export function createAuth(db: Database, config: { baseURL: string; secret: string; email: boolean; hosted?: boolean; demo?: boolean; quickDemo?: boolean }) {
  const { baseURL, secret, email, hosted, demo, quickDemo } = config;
  return betterAuth({
    appName: "vibekit.js",
    baseURL,
    secret,
    database: drizzleAdapter(db, { provider: "pg", schema, transaction: true }),
    user: {
      additionalFields: {
        role: { type: ["user", "admin"], defaultValue: "user", input: false },
        demoWorkspace: { type: "string", required: false, input: false },
      },
      deleteUser: {
        enabled: true,
        sendDeleteAccountVerification: email
          ? async ({ user, url }) => sendAuthMail(user.email, "Confirm your account deletion", url)
          : undefined,
      },
    },
    plugins: quickDemo ? [twoFactor(), demoSignIn(db)] : [twoFactor()],
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (!ctx.path || (!ctx.path.startsWith("/two-factor/") && !accountUpdates.has(ctx.path))) return;
        const session = await getSessionFromCtx(ctx);
        if (session?.user.demoWorkspace) {
          throw new APIError("FORBIDDEN", { message: "Account changes are unavailable for demo accounts." });
        }
        if (ctx.path === "/two-factor/disable" && session?.user.role === "admin") {
          throw new APIError("FORBIDDEN", { message: "Administrators must keep two-factor authentication enabled." });
        }
      }),
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: demo,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      requireEmailVerification: email,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: email
        ? async ({ user, url }) => sendAuthMail(user.email, "Reset your password", url)
        : undefined,
    },
    emailVerification: email ? {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: false,
      sendVerificationEmail: async ({ user, url }) => sendAuthMail(user.email, "Verify your email address", url),
    } : undefined,
    rateLimit: { enabled: true, storage: "database", customRules: { "/sign-in/demo": { window: 60, max: 15 } } },
    advanced: { ipAddress: { ipAddressHeaders: hosted ? ["x-vercel-forwarded-for"] : ["x-forwarded-for"] } },
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  if (instance) return instance;
  const { BETTER_AUTH_URL, BETTER_AUTH_SECRET, RESEND_API_KEY, EMAIL_FROM, VERCEL } = process.env;
  if (!BETTER_AUTH_URL || !BETTER_AUTH_SECRET || BETTER_AUTH_SECRET.length < 32) {
    throw new Error("Set BETTER_AUTH_URL and a BETTER_AUTH_SECRET of at least 32 characters. Locally run npm run setup.");
  }
  const demo = process.env.VIBEKIT_DEMO_MODE === "true";
  if (VERCEL && !demo && (!RESEND_API_KEY || !EMAIL_FROM)) {
    throw new Error("Set RESEND_API_KEY and EMAIL_FROM before enabling hosted authentication.");
  }
  instance = createAuth(getDb(), {
    baseURL: BETTER_AUTH_URL,
    secret: BETTER_AUTH_SECRET,
    email: Boolean(RESEND_API_KEY && EMAIL_FROM),
    hosted: Boolean(VERCEL),
    demo,
    quickDemo: quickDemoEnabled(),
  });
  return instance;
}
