import type { MedicationWithBoxes } from "@/lib/medications/types";
import type {
  CoverageStatus,
  MedicationCoverageSummary,
  TherapyLifecycleStatus,
  TherapyWithItems,
} from "./types";

const COVERAGE_STATUS_PRIORITY: Record<CoverageStatus, number> = {
  outOfStock: 0,
  reorderSoon: 1,
  healthy: 2,
};

/** Returns the current UTC date formatted as an ISO `YYYY-MM-DD` string. */
export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Classifies a therapy's lifecycle status relative to `todayIso`.
 * A paused therapy always reports `"paused"` regardless of its date window.
 */
export function getTherapyLifecycleStatus(
  therapy: Pick<TherapyWithItems, "isActive" | "startDate" | "endDate">,
  todayIso = getTodayIsoDate()
): TherapyLifecycleStatus {
  if (!therapy.isActive) {
    return "paused";
  }
  if (therapy.startDate > todayIso) {
    return "scheduled";
  }
  if (therapy.endDate !== null && therapy.endDate < todayIso) {
    return "ended";
  }
  return "active";
}

/** Returns `true` when a therapy is enabled and its date window covers `todayIso`. */
export function isTherapyCurrentlyActive(
  therapy: Pick<TherapyWithItems, "isActive" | "startDate" | "endDate">,
  todayIso = getTodayIsoDate()
): boolean {
  return getTherapyLifecycleStatus(therapy, todayIso) === "active";
}

/**
 * Computes stock autonomy and reorder coverage for every medication referenced by
 * at least one active dose item inside a currently active therapy.
 * Only active, non-expired boxes with positive remaining units count toward usable stock.
 */
export function computeMedicationCoverage(
  therapies: TherapyWithItems[],
  medications: MedicationWithBoxes[],
  defaultReorderLeadDays = 7,
  todayIso = getTodayIsoDate()
): MedicationCoverageSummary[] {
  const usageByMedId = new Map<
    string,
    { weeklyUsage: number; activeDoseCount: number }
  >();

  for (const therapy of therapies) {
    if (!isTherapyCurrentlyActive(therapy, todayIso)) {
      continue;
    }

    for (const item of therapy.items) {
      if (!item.isActive || item.doseAmount <= 0 || item.daysOfWeek.length === 0) {
        continue;
      }

      const itemWeeklyUsage = item.doseAmount * item.daysOfWeek.length;
      const existing = usageByMedId.get(item.medicationId);
      if (existing) {
        existing.weeklyUsage += itemWeeklyUsage;
        existing.activeDoseCount += 1;
      } else {
        usageByMedId.set(item.medicationId, {
          weeklyUsage: itemWeeklyUsage,
          activeDoseCount: 1,
        });
      }
    }
  }

  const summaries: MedicationCoverageSummary[] = [];

  for (const medication of medications) {
    const usage = usageByMedId.get(medication.id);
    if (!usage) {
      continue;
    }

    const usableRemainingUnits = medication.boxes.reduce((sum, box) => {
      const isUsable =
        box.status === "active" &&
        box.remainingUnits > 0 &&
        box.expiresAt >= todayIso;
      return isUsable ? sum + box.remainingUnits : sum;
    }, 0);

    const dailyUsage = usage.weeklyUsage / 7;
    const daysRemaining =
      dailyUsage > 0 ? Math.floor(usableRemainingUnits / dailyUsage) : null;
    const reorderLeadDays =
      medication.reorderLeadDays ?? defaultReorderLeadDays;

    let status: CoverageStatus = "healthy";
    if (usableRemainingUnits <= 0) {
      status = "outOfStock";
    } else if (daysRemaining !== null && daysRemaining <= reorderLeadDays) {
      status = "reorderSoon";
    }

    summaries.push({
      medicationId: medication.id,
      medicationName: medication.name,
      dosage: medication.dosage,
      dosageUnit: medication.dosageUnit,
      unitType: medication.unitType,
      usableRemainingUnits,
      weeklyUsage: usage.weeklyUsage,
      dailyUsage,
      daysRemaining,
      reorderLeadDays,
      status,
      activeDoseCount: usage.activeDoseCount,
    });
  }

  return summaries.sort((a, b) => {
    const priorityDiff =
      COVERAGE_STATUS_PRIORITY[a.status] - COVERAGE_STATUS_PRIORITY[b.status];
    if (priorityDiff !== 0) return priorityDiff;

    const aDays = a.daysRemaining ?? Number.POSITIVE_INFINITY;
    const bDays = b.daysRemaining ?? Number.POSITIVE_INFINITY;
    if (aDays !== bDays) return aDays - bDays;

    return a.medicationName.localeCompare(b.medicationName);
  });
}
