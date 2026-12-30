"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertCircle, AlertTriangle, Eye, EyeOff, Loader2 } from "lucide-react";
import { AuthCard } from "@/components/AuthCard/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { CURRENT_POLICY_VERSION } from "@/lib/legal";
import {
  formatFullName,
  mapRegisterErrorCode,
  validateRegisterInput,
} from "./RegisterForm.lib";
import type {
  RegisterErrorCode,
  RegisterFieldErrors,
} from "./RegisterForm.type";

/** Client-side registration form capturing separate first/last names, email, and confirmed password. */
export function RegisterForm() {
  const t = useTranslations("Auth");
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedConsent, setAcceptedConsent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [formError, setFormError] = useState<RegisterErrorCode | null>(null);

  /** Validates registration inputs, calls `authClient.signUp.email`, and redirects to `/dashboard`. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setFormError(null);
    const validation = validateRegisterInput({
      firstName,
      lastName,
      email,
      password,
      confirmPassword,
      acceptedConsent,
    });

    if (!validation.success) {
      setFieldErrors(validation.fieldErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const result = await authClient.signUp.email({
        name: formatFullName(
          validation.data.firstName,
          validation.data.lastName
        ),
        firstName: validation.data.firstName,
        lastName: validation.data.lastName,
        email: validation.data.email,
        password: validation.data.password,
        privacyPolicyVersion: CURRENT_POLICY_VERSION,
      });

      if (result.error) {
        setFormError(
          mapRegisterErrorCode(result.error.code, result.error.status)
        );
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setFormError("generic");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard
      title={t("register.title")}
      description={t("register.description")}
      footer={
        <p className="text-center">
          {t("register.hasAccount")}{" "}
          <Link
            href="/login"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {t("register.loginLink")}
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div
          role="note"
          className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-subtle px-3 py-2 text-xs text-warning-subtle-foreground"
        >
          <AlertTriangle
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span>{t("register.demoNotice")}</span>
        </div>

        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-destructive-subtle px-3 py-2.5 text-sm text-destructive-subtle-foreground"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{t(`errors.${formError}`)}</span>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="register-first-name" className="gap-1">
              {t("fields.firstName")}
              <span className="text-destructive" aria-hidden="true">*</span>
            </Label>
            <Input
              id="register-first-name"
              name="firstName"
              type="text"
              autoComplete="given-name"
              placeholder={t("fields.firstNamePlaceholder")}
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              aria-invalid={Boolean(fieldErrors.firstName)}
              aria-describedby={
                fieldErrors.firstName ? "register-first-name-error" : undefined
              }
              disabled={isSubmitting}
              className="h-10"
              required
            />
            {fieldErrors.firstName ? (
              <p
                id="register-first-name-error"
                className="text-xs text-destructive"
              >
                {t(`errors.${fieldErrors.firstName}`)}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="register-last-name" className="gap-1">
              {t("fields.lastName")}
              <span className="text-destructive" aria-hidden="true">*</span>
            </Label>
            <Input
              id="register-last-name"
              name="lastName"
              type="text"
              autoComplete="family-name"
              placeholder={t("fields.lastNamePlaceholder")}
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              aria-invalid={Boolean(fieldErrors.lastName)}
              aria-describedby={
                fieldErrors.lastName ? "register-last-name-error" : undefined
              }
              disabled={isSubmitting}
              className="h-10"
              required
            />
            {fieldErrors.lastName ? (
              <p
                id="register-last-name-error"
                className="text-xs text-destructive"
              >
                {t(`errors.${fieldErrors.lastName}`)}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="register-email" className="gap-1">
            {t("fields.email")}
            <span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <Input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder={t("fields.emailPlaceholder")}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? "register-email-error" : undefined
            }
            disabled={isSubmitting}
            className="h-10"
            required
          />
          {fieldErrors.email ? (
            <p id="register-email-error" className="text-xs text-destructive">
              {t(`errors.${fieldErrors.email}`)}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="register-password" className="gap-1">
            {t("fields.password")}
            <span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <div className="relative">
            <Input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder={t("fields.passwordPlaceholder")}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password
                  ? "register-password-error"
                  : "register-password-hint"
              }
              disabled={isSubmitting}
              className="h-10 pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword
                  ? t("fields.hidePassword")
                  : t("fields.showPassword")
              }
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors.password ? (
            <p id="register-password-error" className="text-xs text-destructive">
              {t(`errors.${fieldErrors.password}`)}
            </p>
          ) : (
            <p
              id="register-password-hint"
              className="text-xs text-muted-foreground"
            >
              {t("fields.passwordHint")}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="register-confirm-password" className="gap-1">
            {t("fields.confirmPassword")}
            <span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <div className="relative">
            <Input
              id="register-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder={t("fields.confirmPasswordPlaceholder")}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword
                  ? "register-confirm-password-error"
                  : undefined
              }
              disabled={isSubmitting}
              className="h-10 pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? t("fields.hidePassword")
                  : t("fields.showPassword")
              }
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
            >
              {showConfirmPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors.confirmPassword ? (
            <p
              id="register-confirm-password-error"
              className="text-xs text-destructive"
            >
              {t(`errors.${fieldErrors.confirmPassword}`)}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-start gap-2.5">
            <input
              id="register-consent"
              name="acceptedConsent"
              type="checkbox"
              checked={acceptedConsent}
              onChange={(event) => setAcceptedConsent(event.target.checked)}
              aria-invalid={Boolean(fieldErrors.acceptedConsent)}
              aria-describedby={
                fieldErrors.acceptedConsent
                  ? "register-consent-error"
                  : undefined
              }
              disabled={isSubmitting}
              className="mt-0.5 size-4 shrink-0 rounded border border-input accent-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              required
            />
            <label
              htmlFor="register-consent"
              className="text-xs leading-relaxed text-muted-foreground"
            >
              {t.rich("fields.consentLabel", {
                terms: (chunks) => (
                  <Link
                    href="/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
                  >
                    {chunks}
                  </Link>
                ),
                privacy: (chunks) => (
                  <Link
                    href="/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
                  >
                    {chunks}
                  </Link>
                ),
              })}{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </label>
          </div>
          {fieldErrors.acceptedConsent ? (
            <p id="register-consent-error" className="text-xs text-destructive">
              {t(`errors.${fieldErrors.acceptedConsent}`)}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="mt-1 h-10 w-full"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              {t("register.submitting")}
            </>
          ) : (
            t("register.submit")
          )}
        </Button>
      </form>
    </AuthCard>
  );
}
