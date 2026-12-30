import { APIError, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { CURRENT_POLICY_VERSION } from "@/lib/legal";

/** Allowed origins across production, preview branches, and per-deployment Vercel URLs. */
const trustedOrigins = Array.from(
  new Set(
    [
      process.env.NEXT_PUBLIC_APP_URL,
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
      process.env.VERCEL_BRANCH_URL
        ? `https://${process.env.VERCEL_BRANCH_URL}`
        : undefined,
      process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : undefined,
    ].filter((origin): origin is string => Boolean(origin))
  )
);

/**
 * Server-side Better Auth instance backed by PostgreSQL (Drizzle adapter).
 * Enables signed cookie caching, database-backed rate limiting, and separate `firstName` / `lastName` fields.
 */
export const auth = betterAuth({
  trustedOrigins,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  user: {
    additionalFields: {
      firstName: {
        type: "string",
        required: true,
        input: true,
      },
      lastName: {
        type: "string",
        required: true,
        input: true,
      },
      privacyPolicyVersion: {
        type: "string",
        required: true,
        input: true,
      },
      termsAcceptedAt: {
        type: "date",
        required: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        /** Enforces explicit acceptance of the current policy version and stamps `termsAcceptedAt` server-side. */
        before: async (userData) => {
          if (userData.privacyPolicyVersion !== CURRENT_POLICY_VERSION) {
            throw new APIError("BAD_REQUEST", {
              code: "CONSENT_REQUIRED",
              message:
                "You must accept the current Terms of Use, Medical Disclaimer, and Privacy Notice.",
            });
          }

          return {
            data: {
              ...userData,
              termsAcceptedAt: new Date(),
            },
          };
        },
      },
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": {
        window: 60,
        max: 5,
      },
      "/sign-up/email": {
        window: 60,
        max: 5,
      },
    },
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: [
        "x-vercel-forwarded-for",
        "x-forwarded-for",
        "x-real-ip",
      ],
    },
  },
  plugins: [nextCookies()],
});
