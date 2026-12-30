import type { BoxStatus } from "@/lib/medications/types";
import type { MedicationBoxFormErrors } from "./MedicationBoxDialog.type";

export interface MedicationBoxFormValues {
  initialUnits: string;
  remainingUnits: string;
  expiresAt: string;
  status: BoxStatus;
  notes: string;
}

/** Returns an ISO date string defaulting to one year from today for new medication boxes. */
export function getDefaultExpiryDate(): string {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().slice(0, 10);
}

/** Validates box form fields and parses numeric unit counts before sending a JSON:API payload. */
export function validateMedicationBoxFormValues(
  values: MedicationBoxFormValues
): {
  valid: boolean;
  errors: MedicationBoxFormErrors;
  parsed?: {
    initialUnits: number;
    remainingUnits: number;
    expiresAt: string;
    status: BoxStatus;
    notes: string | null;
  };
} {
  const errors: MedicationBoxFormErrors = {};
  const initialUnits = Number(values.initialUnits.replace(",", "."));
  const remainingUnits = Number(values.remainingUnits.replace(",", "."));
  const expiresAt = values.expiresAt.trim();

  if (!Number.isFinite(initialUnits) || initialUnits <= 0) {
    errors.initialUnits = "initialUnitsInvalid";
  }

  if (
    !Number.isFinite(remainingUnits) ||
    remainingUnits < 0 ||
    (Number.isFinite(initialUnits) &&
      initialUnits > 0 &&
      remainingUnits > initialUnits)
  ) {
    errors.remainingUnits = "remainingUnitsInvalid";
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiresAt)) {
    errors.expiresAt = "expiresAtRequired";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors,
    parsed: {
      initialUnits,
      remainingUnits,
      expiresAt,
      status: values.status,
      notes: values.notes.trim() || null,
    },
  };
}
