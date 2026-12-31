import type { TherapyWithItems } from "@/lib/therapies/types";

export type TherapyFormErrorKey =
  | "nameRequired"
  | "startDateRequired"
  | "endDateInvalid";

export interface TherapyFormErrors {
  name?: TherapyFormErrorKey;
  startDate?: TherapyFormErrorKey;
  endDate?: TherapyFormErrorKey;
}

export interface TherapyFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  therapy: TherapyWithItems | null;
  onSaved: () => Promise<void>;
}
