export type RegisterErrorCode =
  | "emailAlreadyInUse"
  | "passwordTooShort"
  | "emailInvalid"
  | "tooManyRequests"
  | "generic";

export type RegisterFieldErrorKey =
  | "nameRequired"
  | "emailInvalid"
  | "passwordTooShort"
  | "passwordsMismatch";

export type RegisterFieldErrors = Partial<
  Record<"name" | "email" | "password" | "confirmPassword", RegisterFieldErrorKey>
>;
