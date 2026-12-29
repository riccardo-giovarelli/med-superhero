export type RegisterErrorCode =
  | "emailAlreadyInUse"
  | "passwordTooShort"
  | "emailInvalid"
  | "tooManyRequests"
  | "generic";

export type RegisterFieldErrorKey =
  | "firstNameRequired"
  | "lastNameRequired"
  | "emailInvalid"
  | "passwordTooShort"
  | "passwordsMismatch";

export type RegisterFieldErrors = Partial<
  Record<
    "firstName" | "lastName" | "email" | "password" | "confirmPassword",
    RegisterFieldErrorKey
  >
>;
