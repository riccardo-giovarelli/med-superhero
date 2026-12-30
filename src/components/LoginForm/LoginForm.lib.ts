import { z } from "zod";
import type { LoginErrorCode, LoginFieldErrors } from "./LoginForm.type";

export const loginSchema = z.object({
  email: z.string().trim().email("emailInvalid"),
  password: z.string().min(8, "passwordTooShort"),
});

/** Validates login form fields with Zod and returns field-level translation error keys. */
export function validateLoginInput(values: {
  email: string;
  password: string;
}):
  | { success: true; data: z.infer<typeof loginSchema> }
  | { success: false; fieldErrors: LoginFieldErrors } {
  const result = loginSchema.safeParse(values);
  if (result.success) {
    return { success: true, data: result.data };
  }

  const fieldErrors: LoginFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (field === "email" && !fieldErrors.email) {
      fieldErrors.email = "emailInvalid";
    } else if (field === "password" && !fieldErrors.password) {
      fieldErrors.password = "passwordTooShort";
    }
  }

  return { success: false, fieldErrors };
}

/** Ensures post-login redirects stay on relative same-origin paths to prevent open-redirect attacks. */
export function resolveSafeCallbackUrl(url?: string): string {
  if (!url) return "/dashboard";
  const trimmed = url.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/dashboard";
  }
  return trimmed;
}

/** Maps Better Auth error codes and HTTP `429` rate-limit responses to localized error keys. */
export function mapLoginErrorCode(
  code?: string,
  status?: number
): LoginErrorCode {
  if (status === 429) {
    return "tooManyRequests";
  }

  switch (code) {
    case "INVALID_EMAIL_OR_PASSWORD":
    case "USER_NOT_FOUND":
      return "invalidCredentials";
    case "TOO_MANY_REQUESTS":
      return "tooManyRequests";
    default:
      return "generic";
  }
}
