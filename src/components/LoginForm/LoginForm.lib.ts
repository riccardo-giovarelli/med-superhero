import { z } from "zod";
import type { LoginErrorCode, LoginFieldErrors } from "./LoginForm.type";

export const loginSchema = z.object({
  email: z.string().trim().email("emailInvalid"),
  password: z.string().min(8, "passwordTooShort"),
});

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

export function resolveSafeCallbackUrl(url?: string): string {
  if (!url) return "/dashboard";
  const trimmed = url.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/dashboard";
  }
  return trimmed;
}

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
