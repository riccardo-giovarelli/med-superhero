import type { MedicationUnitType } from "@/lib/medications/types";
import type { MedicationFormErrors } from "./MedicationFormDialog.type";

export interface MedicationFormValues {
  name: string;
  activeIngredient: string;
  dosage: string;
  dosageUnit: string;
  unitType: MedicationUnitType;
  unitsPerBox: string;
  reorderLeadDays: string;
  notes: string;
}

/** Validates medication form inputs and parses numeric fields for JSON:API submission. */
export function validateMedicationFormValues(values: MedicationFormValues): {
  valid: boolean;
  errors: MedicationFormErrors;
  parsed?: {
    name: string;
    activeIngredient: string | null;
    dosage: string;
    dosageUnit: string | null;
    unitType: MedicationUnitType;
    unitsPerBox: number;
    reorderLeadDays: number | null;
    notes: string | null;
  };
} {
  const errors: MedicationFormErrors = {};
  const name = values.name.trim();
  const dosage = values.dosage.trim();
  const unitsPerBox = Number(values.unitsPerBox.replace(",", "."));
  const reorderRaw = values.reorderLeadDays.trim();

  if (!name) {
    errors.name = "nameRequired";
  }

  if (!dosage) {
    errors.dosage = "dosageRequired";
  }

  if (!Number.isFinite(unitsPerBox) || unitsPerBox <= 0) {
    errors.unitsPerBox = "unitsPerBoxInvalid";
  }

  let reorderLeadDays: number | null = null;
  if (reorderRaw.length > 0) {
    const parsedLead = Number(reorderRaw);
    if (!Number.isInteger(parsedLead) || parsedLead < 1 || parsedLead > 365) {
      errors.reorderLeadDays = "reorderLeadDaysInvalid";
    } else {
      reorderLeadDays = parsedLead;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors,
    parsed: {
      name,
      activeIngredient: values.activeIngredient.trim() || null,
      dosage,
      dosageUnit: values.dosageUnit.trim() || null,
      unitType: values.unitType,
      unitsPerBox,
      reorderLeadDays,
      notes: values.notes.trim() || null,
    },
  };
}
