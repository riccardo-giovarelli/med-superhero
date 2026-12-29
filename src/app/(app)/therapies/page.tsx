import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ComingSoonCard } from "@/components/ComingSoonCard/ComingSoonCard";

export const metadata: Metadata = {
  title: "Therapies",
};

async function TherapiesContent() {
  const t = await getTranslations("Dashboard.sections.therapies");
  return <ComingSoonCard title={t("title")} description={t("description")} />;
}

export default function TherapiesPage() {
  return (
    <Suspense fallback={null}>
      <TherapiesContent />
    </Suspense>
  );
}
