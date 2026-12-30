import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LegalPageLayout } from "@/components/LegalPageLayout/LegalPageLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CURRENT_POLICY_VERSION } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy Notice",
};

const PRIVACY_SECTION_KEYS = [
  "overview",
  "dataCollected",
  "storage",
  "cookies",
  "rights",
  "disclaimer",
] as const;

/** Loads localized Privacy Notice sections inside a Suspense boundary. */
async function PrivacyContent() {
  const t = await getTranslations("Legal.privacy");

  return (
    <LegalPageLayout
      title={t("title")}
      subtitle={t("subtitle")}
      version={CURRENT_POLICY_VERSION}
    >
      {PRIVACY_SECTION_KEYS.map((key) => (
        <Card key={key}>
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              {t(`sections.${key}.title`)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t(`sections.${key}.body`)}
            </p>
          </CardContent>
        </Card>
      ))}
    </LegalPageLayout>
  );
}

/** Public Privacy Notice route (`/privacy`) wrapped in Suspense for Cache Components streaming. */
export default function PrivacyPage() {
  return (
    <Suspense fallback={null}>
      <PrivacyContent />
    </Suspense>
  );
}
