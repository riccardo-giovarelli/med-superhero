import {
  isBoxExpired,
  isBoxExpiringSoon,
} from "@/components/MedicationCard/MedicationCard.lib";
import {
  formatMedicationDisplayName,
  formatMedicationDosage,
} from "@/lib/medications/format";
import type { MedicationWithBoxes } from "@/lib/medications/types";

/** Filters medications by case-insensitive substring match against name, active ingredient, dosage, or notes. */
export function filterMedications(
  medications: MedicationWithBoxes[],
  query: string
): MedicationWithBoxes[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return medications;
  }

  return medications.filter((medication) => {
    const haystack = [
      formatMedicationDisplayName(
        medication.name,
        medication.dosage,
        medication.dosageUnit
      ),
      medication.name,
      medication.activeIngredient ?? "",
      formatMedicationDosage(medication.dosage, medication.dosageUnit),
      medication.dosageUnit ?? "",
      medication.notes ?? "",
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalized);
  });
}

/** Computes top-level summary metrics for the medications workspace header cards. */
export function computeWorkspaceStats(medications: MedicationWithBoxes[]): {
  totalMedications: number;
  activeBoxes: number;
  expiringOrExpiredBoxes: number;
} {
  let activeBoxes = 0;
  let expiringOrExpiredBoxes = 0;

  for (const medication of medications) {
    for (const box of medication.boxes) {
      if (box.status === "active" && box.remainingUnits > 0) {
        if (isBoxExpired(box)) {
          expiringOrExpiredBoxes += 1;
        } else {
          activeBoxes += 1;
          if (isBoxExpiringSoon(box)) {
            expiringOrExpiredBoxes += 1;
          }
        }
      }
    }
  }

  return {
    totalMedications: medications.length,
    activeBoxes,
    expiringOrExpiredBoxes,
  };
}
