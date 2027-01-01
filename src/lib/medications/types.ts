import type {
  JsonApiRelationship,
  JsonApiResource,
} from "@/lib/jsonapi/types";

export const MEDICATION_UNIT_TYPES = [
  "tablet",
  "pill",
  "capsule",
  "drop",
  "ml",
  "sachet",
  "puff",
  "unit",
  "other",
] as const;

export type MedicationUnitType = (typeof MEDICATION_UNIT_TYPES)[number];

export const BOX_STATUSES = [
  "active",
  "depleted",
  "expired",
  "discarded",
] as const;

export type BoxStatus = (typeof BOX_STATUSES)[number];

export interface MedicationAttributes {
  name: string;
  activeIngredient: string | null;
  dosage: string;
  dosageUnit: string | null;
  unitType: MedicationUnitType;
  unitsPerBox: number;
  reorderLeadDays: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MedicationBoxAttributes {
  initialUnits: number;
  remainingUnits: number;
  expiresAt: string;
  status: BoxStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MedicationRelationships {
  [key: string]: JsonApiRelationship;
  boxes: JsonApiRelationship<"medication-boxes">;
}

export interface MedicationBoxRelationships {
  [key: string]: JsonApiRelationship;
  medication: JsonApiRelationship<"medications">;
}

export type MedicationResource = JsonApiResource<
  "medications",
  MedicationAttributes,
  MedicationRelationships
>;

export type MedicationBoxResource = JsonApiResource<
  "medication-boxes",
  MedicationBoxAttributes,
  MedicationBoxRelationships
>;

export interface MedicationBoxView {
  id: string;
  medicationId: string;
  initialUnits: number;
  remainingUnits: number;
  expiresAt: string;
  status: BoxStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MedicationWithBoxes {
  id: string;
  name: string;
  activeIngredient: string | null;
  dosage: string;
  dosageUnit: string | null;
  unitType: MedicationUnitType;
  unitsPerBox: number;
  reorderLeadDays: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  boxes: MedicationBoxView[];
}
