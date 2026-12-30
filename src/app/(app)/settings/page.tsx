import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ComingSoonCard } from "@/components/ComingSoonCard/ComingSoonCard";

export const metadata: Metadata = {
  title: "Settings",
};

/** Renders the localized placeholder card for the settings section. */
async function SettingsContent() {
  const t = await getTranslations("Dashboard.sections.settings");
  return <ComingSoonCard title={t("title")} description={t("description")} />;
}

/** Authenticated settings route (`/settings`) wrapped in Suspense. */
export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsContent />
    </Suspense>
  );
}
