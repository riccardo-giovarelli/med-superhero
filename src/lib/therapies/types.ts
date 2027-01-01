import type {
  JsonApiRelationship,
  JsonApiResource,
} from "@/lib/jsonapi/types";
import type {
  MedicationBoxResource,
  MedicationResource,
  MedicationUnitType,
  MedicationWithBoxes,
} from "@/lib/medications/types";

/** Supported daily intake time slots matching the database `time_slot` enum. */
export const TIME_SLOTS = [
  "morning",
  "lunch",
  "dinner",
  "evening",
  "bedtime",
  "custom",
] as const;

export type TimeSlot = (typeof TIME_SLOTS)[number];

/** ISO weekday integers (`1` = Monday ... `7` = Sunday). */
export const ISO_DAYS_OF_WEEK = [1, 2, 3, 4, 5, 6, 7] as const;

export type IsoDayOfWeek = (typeof ISO_DAYS_OF_WEEK)[number];

export interface TherapyAttributes {
  name: string;
  description: string | null;
  isActive: boolean;
  startDate: string;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TherapyItemAttributes {
  doseAmount: number;
  timeSlot: TimeSlot;
  customTimeLabel: string | null;
  scheduledTime: string | null;
  daysOfWeek: number[];
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TherapyRelationships {
  [key: string]: JsonApiRelationship;
  items: JsonApiRelationship<"therapy-items">;
}

export interface TherapyItemRelationships {
  [key: string]: JsonApiRelationship;
  therapy: JsonApiRelationship<"therapies">;
  medication: JsonApiRelationship<"medications">;
}

export type TherapyResource = JsonApiResource<
  "therapies",
  TherapyAttributes,
  TherapyRelationships
>;

export type TherapyItemResource = JsonApiResource<
  "therapy-items",
  TherapyItemAttributes,
  TherapyItemRelationships
>;

export type TherapyIncludedResource =
  | TherapyItemResource
  | MedicationResource
  | MedicationBoxResource;

export interface TherapyItemView {
  id: string;
  therapyId: string;
  medicationId: string;
  doseAmount: number;
  timeSlot: TimeSlot;
  customTimeLabel: string | null;
  scheduledTime: string | null;
  daysOfWeek: number[];
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TherapyWithItems {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  startDate: string;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
  items: TherapyItemView[];
}

export type TherapyLifecycleStatus = "active" | "paused" | "scheduled" | "ended";

export type CoverageStatus = "healthy" | "reorderSoon" | "outOfStock";

export interface MedicationCoverageSummary {
  medicationId: string;
  medicationName: string;
  dosage: string;
  dosageUnit: string | null;
  unitType: MedicationUnitType;
  usableRemainingUnits: number;
  weeklyUsage: number;
  dailyUsage: number;
  daysRemaining: number | null;
  reorderLeadDays: number;
  status: CoverageStatus;
  activeDoseCount: number;
}

export interface TherapiesWorkspaceData {
  therapies: TherapyWithItems[];
  medications: MedicationWithBoxes[];
  defaultReorderLeadDays: number;
}
