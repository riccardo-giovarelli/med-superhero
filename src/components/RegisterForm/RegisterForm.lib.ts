import { z } from "zod";
import type {
  RegisterErrorCode,
  RegisterFieldErrors,
} from "./RegisterForm.type";

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "nameRequired"),
    email: z.string().trim().email("emailInvalid"),
    password: z.string().min(8, "passwordTooShort"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "passwordsMismatch",
    path: ["confirmPassword"],
  });

export function validateRegisterInput(values: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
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
    if (field === "name" && !fieldErrors.name) {
      fieldErrors.name = "nameRequired";
    } else if (field === "email" && !fieldErrors.email) {
      fieldErrors.email = "emailInvalid";
    } else if (field === "password" && !fieldErrors.password) {
      fieldErrors.password = "passwordTooShort";
    } else if (field === "confirmPassword" && !fieldErrors.confirmPassword) {
      fieldErrors.confirmPassword = "passwordsMismatch";
    }
  }

  return { success: false, fieldErrors };
}

export function mapRegisterErrorCode(code?: string): RegisterErrorCode {
  switch (code) {
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "emailAlreadyInUse";
    case "PASSWORD_TOO_SHORT":
      return "passwordTooShort";
    case "INVALID_EMAIL":
      return "emailInvalid";
    case "TOO_MANY_REQUESTS":
      return "tooManyRequests";
    default:
      return "generic";
  }
}
