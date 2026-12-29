export type LoginErrorCode =
  | "invalidCredentials"
  | "tooManyRequests"
  | "generic";

export type LoginFieldErrors = Partial<Record<"email" | "password", "emailInvalid" | "passwordTooShort">>;

export interface LoginFormProps {
  callbackUrl?: string;
}
