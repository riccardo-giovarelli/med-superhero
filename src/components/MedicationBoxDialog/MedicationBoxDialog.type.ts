import type {
  MedicationBoxView,
  MedicationWithBoxes,
} from "@/lib/medications/types";

export interface MedicationBoxDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  medication: MedicationWithBoxes | null;
  box: MedicationBoxView | null;
  onSaved: () => Promise<void>;
}

export type MedicationBoxFormFieldKey =
  | "initialUnits"
  | "remainingUnits"
  | "expiresAt";

export type MedicationBoxFormErrorKey =
  | "initialUnitsInvalid"
  | "remainingUnitsInvalid"
  | "expiresAtRequired";

export type MedicationBoxFormErrors = Partial<
  Record<MedicationBoxFormFieldKey, MedicationBoxFormErrorKey>
>;
