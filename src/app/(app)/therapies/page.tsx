import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ComingSoonCard } from "@/components/ComingSoonCard/ComingSoonCard";

export const metadata: Metadata = {
  title: "Therapies",
};

/** Renders the localized placeholder card for the therapies section. */
async function TherapiesContent() {
  const t = await getTranslations("Dashboard.sections.therapies");
  return <ComingSoonCard title={t("title")} description={t("description")} />;
}

/** Authenticated therapies route (`/therapies`) wrapped in Suspense. */
export default function TherapiesPage() {
  return (
    <Suspense fallback={null}>
      <TherapiesContent />
    </Suspense>
  );
}
