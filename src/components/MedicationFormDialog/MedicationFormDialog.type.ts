import type { MedicationWithBoxes } from "@/lib/medications/types";

export interface MedicationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  medication: MedicationWithBoxes | null;
  onSaved: () => Promise<void>;
}

export type MedicationFormFieldKey =
  | "name"
  | "dosage"
  | "unitsPerBox"
  | "reorderLeadDays";

export type MedicationFormErrorKey =
  | "nameRequired"
  | "dosageRequired"
  | "unitsPerBoxInvalid"
  | "reorderLeadDaysInvalid";

export type MedicationFormErrors = Partial<
  Record<MedicationFormFieldKey, MedicationFormErrorKey>
>;
