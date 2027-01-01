import type { MedicationWithBoxes } from "@/lib/medications/types";
import type { TherapyItemView, TherapyWithItems } from "@/lib/therapies/types";

export type TherapyItemFormErrorKey =
  | "medicationRequired"
  | "doseAmountInvalid"
  | "customTimeLabelRequired"
  | "scheduledTimeInvalid"
  | "daysRequired";

export interface TherapyItemFormErrors {
  medicationId?: TherapyItemFormErrorKey;
  doseAmount?: TherapyItemFormErrorKey;
  customTimeLabel?: TherapyItemFormErrorKey;
  scheduledTime?: TherapyItemFormErrorKey;
  daysOfWeek?: TherapyItemFormErrorKey;
}

export interface TherapyItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  therapy: TherapyWithItems | null;
  item: TherapyItemView | null;
  medications: MedicationWithBoxes[];
  onSaved: () => Promise<void>;
}
