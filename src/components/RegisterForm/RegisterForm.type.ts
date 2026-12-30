export type RegisterErrorCode =
  | "emailAlreadyInUse"
  | "passwordTooShort"
  | "emailInvalid"
  | "consentRequired"
  | "tooManyRequests"
  | "generic";

export type RegisterFieldErrorKey =
  | "firstNameRequired"
  | "lastNameRequired"
  | "emailInvalid"
  | "passwordTooShort"
  | "passwordsMismatch"
  | "consentRequired";

export type RegisterFieldErrors = Partial<
  Record<
    | "firstName"
    | "lastName"
    | "email"
    | "password"
    | "confirmPassword"
    | "acceptedConsent",
    RegisterFieldErrorKey
  >
>;
