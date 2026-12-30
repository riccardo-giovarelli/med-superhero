import { Suspense } from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  ArrowRight,
  BellRing,
  CalendarClock,
  Package,
  Pill,
  ShieldCheck,
} from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher/LanguageSwitcher";
import { LegalFooter } from "@/components/LegalFooter/LegalFooter";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getServerSession } from "@/lib/session";
import { cn } from "@/lib/utils";

/** Server-rendered content for the public landing page, adapting CTAs to the current session state. */
async function HomeContent() {
  let session = null;
  try {
    session = await getServerSession();
  } catch {
    session = null;
  }

  const [tCommon, t] = await Promise.all([
    getTranslations("Common"),
    getTranslations("Home"),
  ]);

  return (
    <div className="flex flex-1 flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card/85 pt-safe backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Pill className="size-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-base font-semibold tracking-tight text-foreground">
              {tCommon("appName")}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher className="hidden sm:inline-flex" />
            {session ? (
              <Link
                href="/dashboard"
                className={cn(buttonVariants({ size: "sm" }))}
              >
                {tCommon("auth.goToDashboard")}
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" })
                  )}
                >
                  {tCommon("auth.signIn")}
                </Link>
                <Link
                  href="/register"
                  className={cn(buttonVariants({ size: "sm" }))}
                >
                  {tCommon("auth.createAccount")}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-10 px-4 py-12 pb-safe sm:px-6">
        <section className="flex max-w-2xl flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <Badge variant="secondary" className="w-fit gap-1.5">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              {t("badge")}
            </Badge>
            <LanguageSwitcher className="sm:hidden" />
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t("subtitle")}
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("description")}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            {session ? (
              <Link
                href="/dashboard"
                className={cn(buttonVariants({ size: "lg" }), "h-10 px-5")}
              >
                {tCommon("auth.goToDashboard")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className={cn(buttonVariants({ size: "lg" }), "h-10 px-5")}
                >
                  {tCommon("auth.createAccount")}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-10 px-5"
                  )}
                >
                  {tCommon("auth.signIn")}
                </Link>
              </>
            )}
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <div className="mb-1 flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <Package className="size-4" aria-hidden="true" />
              </div>
              <CardTitle>{t("features.medicationsTitle")}</CardTitle>
              <CardDescription>
                {t("features.medicationsDescription")}
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-1 flex size-9 items-center justify-center rounded-lg bg-success-subtle text-success-subtle-foreground">
                <CalendarClock className="size-4" aria-hidden="true" />
              </div>
              <CardTitle>{t("features.therapiesTitle")}</CardTitle>
              <CardDescription>
                {t("features.therapiesDescription")}
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-1 flex size-9 items-center justify-center rounded-lg bg-warning-subtle text-warning-subtle-foreground">
                <BellRing className="size-4" aria-hidden="true" />
              </div>
              <CardTitle>{t("features.alertsTitle")}</CardTitle>
              <CardDescription>
                {t("features.alertsDescription")}
              </CardDescription>
            </CardHeader>
          </Card>
        </section>
      </main>

      <LegalFooter />
    </div>
  );
}

/** Public landing page route with a local Suspense boundary for Cache Components streaming. */
export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeContent />
    </Suspense>
  );
}
