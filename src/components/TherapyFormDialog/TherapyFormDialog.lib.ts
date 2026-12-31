import type { TherapyFormErrors } from "./TherapyFormDialog.type";

export interface TherapyFormValues {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

/** Validates therapy form fields and returns normalized JSON:API attributes when valid. */
export function validateTherapyFormValues(values: TherapyFormValues): {
  valid: boolean;
  errors: TherapyFormErrors;
  parsed?: {
    name: string;
    description: string | null;
    startDate: string;
    endDate: string | null;
    isActive: boolean;
  };
} {
  const errors: TherapyFormErrors = {};
  const name = values.name.trim();
  const startDate = values.startDate.trim();
  const endDate = values.endDate.trim();

  if (!name) {
    errors.name = "nameRequired";
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    errors.startDate = "startDateRequired";
  }

  if (endDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      errors.endDate = "endDateInvalid";
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(startDate) && endDate < startDate) {
      errors.endDate = "endDateInvalid";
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
      description: values.description.trim() || null,
      startDate,
      endDate: endDate || null,
      isActive: values.isActive,
    },
  };
}
