import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ArrowRight, CheckCircle2, Globe2, Pill } from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher/LanguageSwitcher";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function HomeContent() {
  const tCommon = await getTranslations("Common");
  const t = await getTranslations("Home");

  return (
    <div className="flex flex-1 flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card/85 pt-safe backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Pill className="size-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-base font-semibold tracking-tight text-foreground">
              {tCommon("appName")}
            </span>
          </div>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-4 py-10 pb-safe sm:px-6">
        <section className="flex flex-col gap-3">
          <Badge variant="secondary" className="w-fit gap-1.5">
            <Globe2 className="size-3.5" aria-hidden="true" />
            {t("badge")}
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t("subtitle")}
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("description")}
          </p>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="mb-1 flex size-8 items-center justify-center rounded-lg bg-success-subtle text-success-subtle-foreground">
                <CheckCircle2 className="size-4" aria-hidden="true" />
              </div>
              <CardTitle>{t("statusTitle")}</CardTitle>
              <CardDescription>{t("statusDescription")}</CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-1 flex size-8 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <ArrowRight className="size-4" aria-hidden="true" />
              </div>
              <CardTitle>{t("nextStepTitle")}</CardTitle>
              <CardDescription>{t("nextStepDescription")}</CardDescription>
            </CardHeader>
          </Card>
        </section>
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeContent />
    </Suspense>
  );
}
