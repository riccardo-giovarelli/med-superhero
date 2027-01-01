import type { MedicationWithBoxes } from "@/lib/medications/types";
import type { TherapyItemView, TherapyWithItems } from "@/lib/therapies/types";

export interface TherapyCardProps {
  therapy: TherapyWithItems;
  medicationsById: Map<string, MedicationWithBoxes>;
  onToggleTherapyActive: (therapy: TherapyWithItems, nextActive: boolean) => Promise<void>;
  onEditTherapy: (therapy: TherapyWithItems) => void;
  onDeleteTherapy: (therapyId: string) => Promise<void>;
  onAddItem: (therapy: TherapyWithItems) => void;
  onEditItem: (therapy: TherapyWithItems, item: TherapyItemView) => void;
  onToggleItemActive: (item: TherapyItemView, nextActive: boolean) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
}
