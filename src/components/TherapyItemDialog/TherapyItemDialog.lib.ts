import type { TimeSlot } from "@/lib/therapies/types";
import type { TherapyItemFormErrors } from "./TherapyItemDialog.type";

export interface TherapyItemFormValues {
  medicationId: string;
  doseAmount: string;
  timeSlot: TimeSlot;
  customTimeLabel: string;
  scheduledTime: string;
  daysOfWeek: number[];
  notes: string;
  isActive: boolean;
}

/** Toggles an ISO weekday integer inside a sorted unique array. */
export function toggleDayOfWeek(days: number[], day: number): number[] {
  if (days.includes(day)) {
    return days.filter((entry) => entry !== day);
  }
  return [...days, day].sort((a, b) => a - b);
}

/** Validates therapy dose form fields and parses JSON:API attributes and relationships. */
export function validateTherapyItemFormValues(
  values: TherapyItemFormValues
): {
  valid: boolean;
  errors: TherapyItemFormErrors;
  parsed?: {
    medicationId: string;
    attributes: {
      doseAmount: number;
      timeSlot: TimeSlot;
      customTimeLabel: string | null;
      scheduledTime: string | null;
      daysOfWeek: number[];
      notes: string | null;
      isActive: boolean;
    };
  };
} {
  const errors: TherapyItemFormErrors = {};
  const medicationId = values.medicationId.trim();
  const doseAmount = Number(values.doseAmount.replace(",", "."));
  const customTimeLabel = values.customTimeLabel.trim();
  const scheduledTime = values.scheduledTime.trim();
  const uniqueDays = [...new Set(values.daysOfWeek)].sort((a, b) => a - b);

  if (!medicationId) {
    errors.medicationId = "medicationRequired";
  }

  if (!Number.isFinite(doseAmount) || doseAmount <= 0) {
    errors.doseAmount = "doseAmountInvalid";
  }

  if (values.timeSlot === "custom" && !customTimeLabel) {
    errors.customTimeLabel = "customTimeLabelRequired";
  }

  if (scheduledTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(scheduledTime)) {
    errors.scheduledTime = "scheduledTimeInvalid";
  }

  if (uniqueDays.length === 0) {
    errors.daysOfWeek = "daysRequired";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors,
    parsed: {
      medicationId,
      attributes: {
        doseAmount,
        timeSlot: values.timeSlot,
        customTimeLabel: values.timeSlot === "custom" ? customTimeLabel : null,
        scheduledTime: scheduledTime || null,
        daysOfWeek: uniqueDays,
        notes: values.notes.trim() || null,
        isActive: values.isActive,
      },
    },
  };
}
