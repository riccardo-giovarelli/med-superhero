import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LegalPageLayout } from "@/components/LegalPageLayout/LegalPageLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CURRENT_POLICY_VERSION } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms of Use",
};

const TERMS_SECTION_KEYS = [
  "demoNotice",
  "medicalDisclaimer",
  "notifications",
  "userResponsibility",
  "intellectualProperty",
] as const;

/** Loads localized Terms of Use and Medical Disclaimer sections inside a Suspense boundary. */
async function TermsContent() {
  const t = await getTranslations("Legal.terms");

  return (
    <LegalPageLayout
      title={t("title")}
      subtitle={t("subtitle")}
      version={CURRENT_POLICY_VERSION}
    >
      {TERMS_SECTION_KEYS.map((key) => (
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

/** Public Terms of Use route (`/terms`) wrapped in Suspense for Cache Components streaming. */
export default function TermsPage() {
  return (
    <Suspense fallback={null}>
      <TermsContent />
    </Suspense>
  );
}
