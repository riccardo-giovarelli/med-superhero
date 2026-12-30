import { z } from "zod";
import type {
  RegisterErrorCode,
  RegisterFieldErrors,
} from "./RegisterForm.type";

export const registerSchema = z
  .object({
    firstName: z.string().trim().min(2, "firstNameRequired"),
    lastName: z.string().trim().min(2, "lastNameRequired"),
    email: z.string().trim().email("emailInvalid"),
    password: z.string().min(8, "passwordTooShort"),
    confirmPassword: z.string(),
    acceptedConsent: z.boolean().refine((value) => value === true, {
      message: "consentRequired",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "passwordsMismatch",
    path: ["confirmPassword"],
  });

/** Validates registration form fields with Zod and returns field-level translation error keys. */
export function validateRegisterInput(values: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptedConsent: boolean;
}):
  | { success: true; data: z.infer<typeof registerSchema> }
  | { success: false; fieldErrors: RegisterFieldErrors } {
  const result = registerSchema.safeParse(values);
  if (result.success) {
    return { success: true, data: result.data };
  }

  const fieldErrors: RegisterFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (field === "firstName" && !fieldErrors.firstName) {
      fieldErrors.firstName = "firstNameRequired";
    } else if (field === "lastName" && !fieldErrors.lastName) {
      fieldErrors.lastName = "lastNameRequired";
    } else if (field === "email" && !fieldErrors.email) {
      fieldErrors.email = "emailInvalid";
    } else if (field === "password" && !fieldErrors.password) {
      fieldErrors.password = "passwordTooShort";
    } else if (field === "confirmPassword" && !fieldErrors.confirmPassword) {
      fieldErrors.confirmPassword = "passwordsMismatch";
    } else if (field === "acceptedConsent" && !fieldErrors.acceptedConsent) {
      fieldErrors.acceptedConsent = "consentRequired";
    }
  }

  return { success: false, fieldErrors };
}

/** Concatenates trimmed first and last names for Better Auth's base `name` field. */
export function formatFullName(firstName: string, lastName: string): string {
  return `${firstName.trim()} ${lastName.trim()}`;
}

/** Maps Better Auth sign-up error codes and HTTP `429` responses to localized error keys. */
export function mapRegisterErrorCode(
  code?: string,
  status?: number
): RegisterErrorCode {
  if (status === 429) {
    return "tooManyRequests";
  }

  switch (code) {
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "emailAlreadyInUse";
    case "PASSWORD_TOO_SHORT":
      return "passwordTooShort";
    case "INVALID_EMAIL":
      return "emailInvalid";
    case "CONSENT_REQUIRED":
      return "consentRequired";
    case "TOO_MANY_REQUESTS":
      return "tooManyRequests";
    default:
      return "generic";
  }
}
