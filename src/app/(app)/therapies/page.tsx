import { Suspense } from "react";
import type { Metadata } from "next";
import { TherapiesWorkspace } from "@/components/TherapiesWorkspace/TherapiesWorkspace";
import { requireServerSession } from "@/lib/session";
import { listUserTherapiesWithDetails } from "@/lib/therapies/dal";

export const metadata: Metadata = {
  title: "Therapies",
};

/** Loads the authenticated user's therapies, doses, medications, and reorder defaults for SSR hydration. */
async function TherapiesContent() {
  const session = await requireServerSession();
  const data = await listUserTherapiesWithDetails(session.user.id);

  return (
    <TherapiesWorkspace
      initialTherapies={data.therapies}
      initialMedications={data.medications}
      defaultReorderLeadDays={data.defaultReorderLeadDays}
    />
  );
}

/** Authenticated therapies management route (`/therapies`) wrapped in Suspense. */
export default function TherapiesPage() {
  return (
    <Suspense fallback={null}>
      <TherapiesContent />
    </Suspense>
  );
}
