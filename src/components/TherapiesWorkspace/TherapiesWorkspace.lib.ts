import {
  formatMedicationDisplayName,
  formatMedicationDosage,
} from "@/lib/medications/format";
import type { MedicationWithBoxes } from "@/lib/medications/types";
import { isTherapyCurrentlyActive } from "@/lib/therapies/coverage";
import type {
  MedicationCoverageSummary,
  TherapyWithItems,
} from "@/lib/therapies/types";

/** Computes top-level summary counters for the therapies workspace header cards. */
export function computeTherapyWorkspaceStats(
  therapies: TherapyWithItems[],
  coverage: MedicationCoverageSummary[]
): {
  activeTherapies: number;
  scheduledDoses: number;
  reorderAlerts: number;
} {
  const activeTherapies = therapies.filter((therapy) =>
    isTherapyCurrentlyActive(therapy)
  ).length;
  const scheduledDoses = therapies.reduce(
    (sum, therapy) =>
      sum + therapy.items.filter((item) => item.isActive).length,
    0
  );
  const reorderAlerts = coverage.filter(
    (entry) => entry.status === "outOfStock" || entry.status === "reorderSoon"
  ).length;

  return { activeTherapies, scheduledDoses, reorderAlerts };
}

/** Filters therapies by name, description, or referenced medication name/dosage. */
export function filterTherapies(
  therapies: TherapyWithItems[],
  medicationsById: Map<string, MedicationWithBoxes>,
  query: string
): TherapyWithItems[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return therapies;

  return therapies.filter((therapy) => {
    const matchesTherapy =
      therapy.name.toLowerCase().includes(normalized) ||
      (therapy.description?.toLowerCase().includes(normalized) ?? false);
    if (matchesTherapy) return true;

    return therapy.items.some((item) => {
      const med = medicationsById.get(item.medicationId);
      if (!med) return false;
      return (
        formatMedicationDisplayName(med.name, med.dosage, med.dosageUnit)
          .toLowerCase()
          .includes(normalized) ||
        med.name.toLowerCase().includes(normalized) ||
        formatMedicationDosage(med.dosage, med.dosageUnit)
          .toLowerCase()
          .includes(normalized)
      );
    });
  });
}

/** Computes a clamped `0–100` visual bar width comparing remaining days to double the reorder lead threshold. */
export function getCoverageBarPercent(
  summary: MedicationCoverageSummary
): number {
  if (summary.usableRemainingUnits <= 0 || summary.daysRemaining === null) {
    return 0;
  }
  const referenceWindow = Math.max(14, summary.reorderLeadDays * 3);
  return Math.max(
    4,
    Math.min(100, Math.round((summary.daysRemaining / referenceWindow) * 100))
  );
}
