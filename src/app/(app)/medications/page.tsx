import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ComingSoonCard } from "@/components/ComingSoonCard/ComingSoonCard";

export const metadata: Metadata = {
  title: "Medications",
};

async function MedicationsContent() {
  const t = await getTranslations("Dashboard.sections.medications");
  return <ComingSoonCard title={t("title")} description={t("description")} />;
}

export default function MedicationsPage() {
  return (
    <Suspense fallback={null}>
      <MedicationsContent />
    </Suspense>
  );
}
