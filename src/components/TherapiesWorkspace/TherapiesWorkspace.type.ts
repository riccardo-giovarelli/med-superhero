import type { MedicationWithBoxes } from "@/lib/medications/types";
import type { TherapyWithItems } from "@/lib/therapies/types";

export interface TherapiesWorkspaceProps {
  initialTherapies: TherapyWithItems[];
  initialMedications: MedicationWithBoxes[];
  defaultReorderLeadDays: number;
}
