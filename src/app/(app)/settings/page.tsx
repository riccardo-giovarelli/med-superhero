import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ComingSoonCard } from "@/components/ComingSoonCard/ComingSoonCard";

export const metadata: Metadata = {
  title: "Settings",
};

async function SettingsContent() {
  const t = await getTranslations("Dashboard.sections.settings");
  return <ComingSoonCard title={t("title")} description={t("description")} />;
}

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsContent />
    </Suspense>
  );
}
