import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BellRing, CalendarClock, CheckCircle2, Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Dashboard",
};

/** Loads the authenticated user's session and localized summary cards for the dashboard. */
async function DashboardContent() {
  const [session, t] = await Promise.all([
    requireServerSession(),
    getTranslations("Dashboard"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="gap-1.5">
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            {t("accountStatus")}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {t("signedInAs", { email: session.user.email })}
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {t("greeting", { name: session.user.firstName || session.user.name })}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          {t("subtitle")}
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="mb-1 flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <CalendarClock className="size-4" aria-hidden="true" />
            </div>
            <CardTitle>{t("cards.todayTitle")}</CardTitle>
            <CardDescription>{t("cards.todayDescription")}</CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-1 flex size-9 items-center justify-center rounded-lg bg-success-subtle text-success-subtle-foreground">
              <Package className="size-4" aria-hidden="true" />
            </div>
            <CardTitle>{t("cards.stockTitle")}</CardTitle>
            <CardDescription>{t("cards.stockDescription")}</CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-1 flex size-9 items-center justify-center rounded-lg bg-warning-subtle text-warning-subtle-foreground">
              <BellRing className="size-4" aria-hidden="true" />
            </div>
            <CardTitle>{t("cards.alertsTitle")}</CardTitle>
            <CardDescription>{t("cards.alertsDescription")}</CardDescription>
          </CardHeader>
        </Card>
      </section>
    </div>
  );
}

/** Authenticated dashboard route (`/dashboard`) wrapped in Suspense. */
export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <DashboardContent />
    </Suspense>
  );
}
