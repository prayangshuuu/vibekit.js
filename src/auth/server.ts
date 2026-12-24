import { betterAuth } from "better-auth/minimal";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins/admin";
import { captcha } from "better-auth/plugins/captcha";
import { emailOTP } from "better-auth/plugins/email-otp";
import { passkey } from "@better-auth/passkey";
import { and, eq, isNull, ne } from "drizzle-orm";
import { getSettings } from "@/modules/platform/settings";
import { recordReferral } from "@/modules/platform/referrals";
import { twoFactor } from "better-auth/plugins/two-factor";
import { getDb, type Database } from "@/db/client";
import { demoSignIn } from "./demo";
import { quickDemoEnabled } from "./demo-config";
import * as schema from "@/db/schema";

const sudoUpdates = new Set(["/delete-user", "/change-password", "/change-email", "/passkey/delete-passkey"]);
const accountUpdates = new Set(["/update-user", "/delete-user", "/change-email", "/change-password", "/set-password"]);

async function sendAuthMail(to: string, subject: string, body: string) {
  const { RESEND_API_KEY, EMAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !EMAIL_FROM) throw new Error("Configure RESEND_API_KEY and EMAIL_FROM.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: EMAIL_FROM, to, subject, text: body }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Email provider returned HTTP ${response.status}.`);
}

export function createAuth(db: Database, config: { baseURL: string; secret: string; email: boolean; hosted?: boolean; demo?: boolean; quickDemo?: boolean }) {
  const { baseURL, secret, email, hosted, demo, quickDemo } = config;
  const origin = new URL(baseURL).origin;
  const socialProviders = {
    ...(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET && !demo ? {
      github: { clientId: process.env.GITHUB_CLIENT_ID, clientSecret: process.env.GITHUB_CLIENT_SECRET },
    } : {}),
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && !demo ? {
      google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET },
    } : {}),
  };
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
    socialProviders,
    session: { additionalFields: {
      needsMfa: { type: "boolean", defaultValue: false, input: false },
    } },
    plugins: [
      twoFactor({ allowPasswordless: true }),
      passkey({ rpID: new URL(origin).hostname, rpName: "vibekit.js", origin }),
      admin({ impersonationSessionDuration: 900, allowImpersonatingAdmins: false }),
      ...(email ? [emailOTP({ disableSignUp: true, storeOTP: "hashed", expiresIn: 300, async sendVerificationOTP({ email, otp }) {
        await sendAuthMail(email, "Your vibekit.js sign-in code", `Your code is ${otp}. It expires in five minutes.`);
      } })] : []),
      ...(process.env.TURNSTILE_SECRET_KEY && !demo ? [captcha({
        provider: "cloudflare-turnstile", secretKey: process.env.TURNSTILE_SECRET_KEY,
        endpoints: ["/sign-up/email", "/sign-in/email", "/email-otp/send-verification-otp", "/request-password-reset", "/sign-in/social"],
      })] : []),
      ...(quickDemo ? [demoSignIn(db)] : []),
    ],
    databaseHooks: {
      user: { create: {
        after: async (user, ctx) => { await recordReferral(db, user.id, ctx?.headers); },
      } },
      session: { create: { before: async (data, ctx) => {
        const path = ctx?.path ?? "";
        if (!path.includes("callback") && !path.includes("authentication") && path !== "/sign-in/email-otp") return;
        const owner = await ctx?.context.internalAdapter.findUserById(data.userId);
        return { data: { ...data, needsMfa: Boolean(owner && "twoFactorEnabled" in owner && owner.twoFactorEnabled) } };
      } } },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const path = ctx.path ?? "";
        if ((path === "/sign-up/email" || path === "/sign-in/social") && !(await getSettings(db)).flags.registrations) {
          throw new APIError("FORBIDDEN", { message: "Registration and social sign-in are closed. Use an existing email sign-in." });
        }
        const sensitive = accountUpdates.has(path) || path.startsWith("/two-factor/") || path.startsWith("/passkey/");
        if (!sensitive && !path.startsWith("/admin/")) return;
        const session = await getSessionFromCtx(ctx, { disableRefresh: true });
        if (path.startsWith("/admin/") && path !== "/admin/stop-impersonating") {
          if (path !== "/admin/impersonate-user" || !session || session.user.role !== "admin" ||
              session.user.demoWorkspace || !session.user.twoFactorEnabled || session.session.needsMfa || session.session.impersonatedBy) {
            throw new APIError("FORBIDDEN", { message: "Administrator access required." });
          }
          const [row] = await db.select().from(schema.session).where(eq(schema.session.id, session.session.id));
          if (!row?.sudoUntil || row.sudoUntil <= new Date()) throw new APIError("FORBIDDEN", { code: "SUDO_REQUIRED", message: "Verify your identity first." });
          const targetId = ctx.body?.userId;
          if (typeof targetId !== "string") throw new APIError("BAD_REQUEST");
          const [target] = await db.select().from(schema.user).where(and(eq(schema.user.id, targetId), isNull(schema.user.demoWorkspace)));
          if (!target || target.role !== "user" || target.banned) throw new APIError("FORBIDDEN", { message: "This account cannot be impersonated." });
        }
        if (session?.session.needsMfa && sensitive && path !== "/two-factor/verify-totp" && path !== "/two-factor/verify-backup-code") {
          throw new APIError("FORBIDDEN", { message: "Complete two-factor verification first." });
        }
        if (sensitive && (session?.user.demoWorkspace || session?.session.impersonatedBy)) {
          throw new APIError("FORBIDDEN", { message: "Account changes are unavailable in this session." });
        }
        if (session && sudoUpdates.has(path)) {
          const [row] = await db.select({ until: schema.session.sudoUntil }).from(schema.session).where(eq(schema.session.id, session.session.id));
          if (!row?.until || row.until <= new Date()) throw new APIError("FORBIDDEN", { code: "SUDO_REQUIRED", message: "Verify your identity first." });
          if (path === "/passkey/delete-passkey" && typeof ctx.body?.id === "string") {
            const [another] = await db.select({ id: schema.passkey.id }).from(schema.passkey)
              .where(and(eq(schema.passkey.userId, session.user.id), ne(schema.passkey.id, ctx.body.id))).limit(1);
            const [identity] = await db.select({ provider: schema.account.providerId, password: schema.account.password }).from(schema.account)
              .where(eq(schema.account.userId, session.user.id)).limit(1);
            if (!another && (!identity || (identity.provider === "credential" && !identity.password))) {
              throw new APIError("FORBIDDEN", { message: "Add another sign-in method before removing your last passkey." });
            }
          }
        }
        if (ctx.path === "/two-factor/disable" && session?.user.role === "admin") {
          throw new APIError("FORBIDDEN", { message: "Administrators must keep two-factor authentication enabled." });
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/admin/impersonate-user" || !ctx.context.newSession) return;
        const identity = ctx.context.newSession;
        if (identity.session.impersonatedBy) await db.insert(schema.auditEvents).values({
          actorId: identity.session.impersonatedBy, targetId: identity.user.id, action: "user.impersonated",
        });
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
