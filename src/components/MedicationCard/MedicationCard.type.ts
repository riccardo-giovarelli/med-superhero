import type {
  MedicationBoxView,
  MedicationWithBoxes,
} from "@/lib/medications/types";

export type StockStatus =
  | "inStock"
  | "expiringSoon"
  | "expired"
  | "outOfStock";

export interface MedicationCardProps {
  medication: MedicationWithBoxes;
  onEditMedication: (medication: MedicationWithBoxes) => void;
  onDeleteMedication: (medicationId: string) => Promise<void>;
  onAddBox: (medication: MedicationWithBoxes) => void;
  onEditBox: (
    medication: MedicationWithBoxes,
    box: MedicationBoxView
  ) => void;
  onDeleteBox: (boxId: string) => Promise<void>;
  onAdjustBoxUnits: (box: MedicationBoxView, delta: number) => Promise<void>;
}
