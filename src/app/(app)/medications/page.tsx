import { Suspense } from "react";
import type { Metadata } from "next";
import { MedicationsWorkspace } from "@/components/MedicationsWorkspace/MedicationsWorkspace";
import { listUserMedicationsWithBoxes } from "@/lib/medications/dal";
import { requireServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Medications",
};

/** Loads the authenticated user's medications and boxes directly from the DAL for SSR hydration. */
async function MedicationsContent() {
  const session = await requireServerSession();
  const initialMedications = await listUserMedicationsWithBoxes(
    session.user.id
  );

  return <MedicationsWorkspace initialMedications={initialMedications} />;
}

/** Authenticated medications management route (`/medications`) wrapped in Suspense. */
export default function MedicationsPage() {
  return (
    <Suspense fallback={null}>
      <MedicationsContent />
    </Suspense>
  );
}
