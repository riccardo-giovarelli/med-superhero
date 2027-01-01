import type { BoxStatus } from "@/lib/medications/types";
import type { MedicationBoxFormErrors } from "./MedicationBoxDialog.type";

export interface MedicationBoxFormValues {
  quantity: string;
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

/**
 * Validates box form fields before sending a JSON:API payload.
 * Requires a strictly positive quantity when creating a box and allows `0` when editing.
 */
export function validateMedicationBoxFormValues(
  values: MedicationBoxFormValues,
  isEditing: boolean
): {
  valid: boolean;
  errors: MedicationBoxFormErrors;
  parsed?: {
    quantity: number;
    expiresAt: string;
    status: BoxStatus;
    notes: string | null;
  };
} {
  const errors: MedicationBoxFormErrors = {};
  const quantity = Number(values.quantity.replace(",", "."));
  const expiresAt = values.expiresAt.trim();

  if (!Number.isFinite(quantity)) {
    errors.quantity = isEditing
      ? "quantityNonNegativeInvalid"
      : "quantityPositiveInvalid";
  } else if (!isEditing && quantity <= 0) {
    errors.quantity = "quantityPositiveInvalid";
  } else if (isEditing && quantity < 0) {
    errors.quantity = "quantityNonNegativeInvalid";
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
      quantity,
      expiresAt,
      status: values.status,
      notes: values.notes.trim() || null,
    },
  };
}
