import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, Pill } from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher/LanguageSwitcher";
import { LegalFooter } from "@/components/LegalFooter/LegalFooter";

/** Localized header and centered container shared by `/login` and `/register`. */
async function AuthLayoutContent({ children }: { children: ReactNode }) {
  const tCommon = await getTranslations("Common");
  const tAuth = await getTranslations("Auth");

  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card/85 pt-safe backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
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

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-6 px-4 py-10 pb-safe sm:px-6">
        {children}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{tAuth("backToHome")}</span>
        </Link>
      </main>

      <LegalFooter />
    </div>
  );
}

/** Route-group layout for authentication screens wrapped in Suspense. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AuthLayoutContent>{children}</AuthLayoutContent>
    </Suspense>
  );
}
