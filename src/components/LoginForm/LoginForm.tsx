"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { AuthCard } from "@/components/AuthCard/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import {
  mapLoginErrorCode,
  resolveSafeCallbackUrl,
  validateLoginInput,
} from "./LoginForm.lib";
import type {
  LoginErrorCode,
  LoginFieldErrors,
  LoginFormProps,
} from "./LoginForm.type";

/** Client-side email/password sign-in form integrated with Better Auth and localized error handling. */
export function LoginForm({ callbackUrl }: LoginFormProps) {
  const t = useTranslations("Auth");
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<LoginErrorCode | null>(null);

  /** Validates credentials, calls `authClient.signIn.email`, and redirects to a safe internal URL. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setFormError(null);
    const validation = validateLoginInput({ email, password });

    if (!validation.success) {
      setFieldErrors(validation.fieldErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const result = await authClient.signIn.email({
        email: validation.data.email,
        password: validation.data.password,
      });

      if (result.error) {
        setFormError(mapLoginErrorCode(result.error.code, result.error.status));
        return;
      }

      const targetUrl = resolveSafeCallbackUrl(callbackUrl);
      router.push(targetUrl);
      router.refresh();
    } catch {
      setFormError("generic");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard
      title={t("login.title")}
      description={t("login.description")}
      footer={
        <p className="text-center">
          {t("login.noAccount")}{" "}
          <Link
            href="/register"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {t("login.registerLink")}
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-destructive-subtle px-3 py-2.5 text-sm text-destructive-subtle-foreground"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{t(`errors.${formError}`)}</span>
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="login-email" className="gap-1">
            {t("fields.email")}
            <span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder={t("fields.emailPlaceholder")}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
            disabled={isSubmitting}
            className="h-10"
            required
          />
          {fieldErrors.email ? (
            <p id="login-email-error" className="text-xs text-destructive">
              {t(`errors.${fieldErrors.email}`)}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="login-password" className="gap-1">
            {t("fields.password")}
            <span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <div className="relative">
            <Input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder={t("fields.passwordPlaceholder")}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "login-password-error" : undefined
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
            <p id="login-password-error" className="text-xs text-destructive">
              {t(`errors.${fieldErrors.password}`)}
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
              {t("login.submitting")}
            </>
          ) : (
            t("login.submit")
          )}
        </Button>
      </form>
    </AuthCard>
  );
}
