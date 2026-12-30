import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertTriangle, ArrowLeft, Pill } from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher/LanguageSwitcher";
import { LegalFooter } from "@/components/LegalFooter/LegalFooter";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LegalPageLayoutProps } from "./LegalPageLayout.type";

/** Shared public layout for legal notices (`/privacy`, `/terms`) with demo warning banner and policy metadata. */
export function LegalPageLayout({
  title,
  subtitle,
  version,
  children,
}: LegalPageLayoutProps) {
  const tCommon = useTranslations("Common");
  const tLegal = useTranslations("Legal");

  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card/85 pt-safe backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Pill className="size-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-base font-semibold tracking-tight text-foreground">
              {tCommon("appName")}
            </span>
          </Link>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-subtle px-4 py-3 text-sm text-warning-subtle-foreground"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-0.5">
            <p className="font-medium">{tLegal("demoBanner.title")}</p>
            <p className="text-xs leading-relaxed opacity-90">
              {tLegal("demoBanner.description")}
            </p>
          </div>
        </div>

        <section className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">
              {tLegal("policyVersion", { version })}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {tLegal("lastUpdated")}
            </span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {subtitle}
          </p>
        </section>

        <div className="flex flex-col gap-4">{children}</div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>{tLegal("navigation.backToHome")}</span>
          </Link>
          <Link
            href="/register"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            {tLegal("navigation.createAccount")}
          </Link>
        </div>
      </main>

      <LegalFooter />
    </div>
  );
}
