import { z } from "zod";
import { BOX_STATUSES, MEDICATION_UNIT_TYPES } from "./types";

export const uuidParamSchema = z.string().uuid("Identifier must be a valid UUID.");

const optionalTrimmedText = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : null))
  .nullable()
  .optional();

const isoDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expiration date must use YYYY-MM-DD format.");

export const medicationCreateAttributesSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Medication name is required.")
    .max(120, "Medication name must be at most 120 characters."),
  activeIngredient: optionalTrimmedText,
  dosage: z
    .string()
    .trim()
    .min(1, "Dosage is required.")
    .max(80, "Dosage must be at most 80 characters."),
  dosageUnit: z
    .string()
    .trim()
    .max(30, "Dosage unit must be at most 30 characters.")
    .transform((value) => (value.length > 0 ? value : null))
    .nullable()
    .optional(),
  unitType: z.enum(MEDICATION_UNIT_TYPES).default("tablet"),
  unitsPerBox: z.number().finite().positive("Units per box must be greater than 0."),
  reorderLeadDays: z
    .number()
    .int("Reorder lead days must be a whole number.")
    .min(1, "Reorder lead days must be at least 1.")
    .max(365, "Reorder lead days must be at most 365.")
    .nullable()
    .optional(),
  notes: optionalTrimmedText,
});

export const medicationUpdateAttributesSchema = medicationCreateAttributesSchema
  .partial()
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    "At least one attribute must be provided."
  );

/** JSON:API v1.1 payload schema for `POST /api/v1/medications`. */
export const createMedicationPayloadSchema = z.object({
  data: z.object({
    type: z.literal("medications"),
    attributes: medicationCreateAttributesSchema,
  }),
});

/** JSON:API v1.1 payload schema for `PATCH /api/v1/medications/[id]`. */
export const updateMedicationPayloadSchema = z.object({
  data: z.object({
    type: z.literal("medications"),
    id: uuidParamSchema.optional(),
    attributes: medicationUpdateAttributesSchema,
  }),
});

export const boxCreateAttributesSchema = z
  .object({
    initialUnits: z
      .number()
      .finite()
      .positive("Initial units must be greater than 0."),
    remainingUnits: z
      .number()
      .finite()
      .min(0, "Remaining units cannot be negative.")
      .optional(),
    expiresAt: isoDateSchema,
    status: z.enum(BOX_STATUSES).optional(),
    notes: optionalTrimmedText,
  })
  .refine(
    (data) =>
      data.remainingUnits === undefined ||
      data.remainingUnits <= data.initialUnits,
    {
      message: "Remaining units cannot exceed initial units.",
      path: ["remainingUnits"],
    }
  );

export const boxUpdateAttributesSchema = z
  .object({
    initialUnits: z
      .number()
      .finite()
      .positive("Initial units must be greater than 0.")
      .optional(),
    remainingUnits: z
      .number()
      .finite()
      .min(0, "Remaining units cannot be negative.")
      .optional(),
    expiresAt: isoDateSchema.optional(),
    status: z.enum(BOX_STATUSES).optional(),
    notes: optionalTrimmedText,
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    "At least one attribute must be provided."
  )
  .refine(
    (data) =>
      data.initialUnits === undefined ||
      data.remainingUnits === undefined ||
      data.remainingUnits <= data.initialUnits,
    {
      message: "Remaining units cannot exceed initial units.",
      path: ["remainingUnits"],
    }
  );

/** JSON:API v1.1 payload schema for `POST /api/v1/medication-boxes`. */
export const createBoxPayloadSchema = z.object({
  data: z.object({
    type: z.literal("medication-boxes"),
    attributes: boxCreateAttributesSchema,
    relationships: z.object({
      medication: z.object({
        data: z.object({
          type: z.literal("medications"),
          id: uuidParamSchema,
        }),
      }),
    }),
  }),
});

/** JSON:API v1.1 payload schema for `PATCH /api/v1/medication-boxes/[id]`. */
export const updateBoxPayloadSchema = z.object({
  data: z.object({
    type: z.literal("medication-boxes"),
    id: uuidParamSchema.optional(),
    attributes: boxUpdateAttributesSchema,
  }),
});

export type CreateMedicationInput = z.infer<
  typeof medicationCreateAttributesSchema
>;
export type UpdateMedicationInput = z.infer<
  typeof medicationUpdateAttributesSchema
>;
export type CreateBoxInput = z.infer<typeof boxCreateAttributesSchema>;
export type UpdateBoxInput = z.infer<typeof boxUpdateAttributesSchema>;
