import { z } from "zod";
import { TIME_SLOTS } from "./types";

/** Validates UUID route parameters, query filters, and JSON:API resource IDs. */
export const uuidParamSchema = z
  .string()
  .uuid("Identifier must be a valid UUID.");

const optionalTrimmedText = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : null))
  .nullable()
  .optional();

const isoDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.");

const optionalIsoDateSchema = isoDateSchema.nullable().optional();

const optionalTimeSchema = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : null))
  .refine(
    (value) => value === null || /^([01]\d|2[0-3]):[0-5]\d$/.test(value),
    "Scheduled time must use HH:mm format."
  )
  .nullable()
  .optional();

const daysOfWeekSchema = z
  .array(z.number().int().min(1).max(7))
  .min(1, "Select at least one day of the week.")
  .transform((days) => [...new Set(days)].sort((a, b) => a - b));

export const therapyCreateAttributesSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Therapy name is required.")
      .max(120, "Therapy name must be at most 120 characters."),
    description: optionalTrimmedText,
    isActive: z.boolean().default(true),
    startDate: isoDateSchema,
    endDate: optionalIsoDateSchema,
  })
  .refine(
    (data) =>
      data.endDate === undefined ||
      data.endDate === null ||
      data.endDate >= data.startDate,
    {
      message: "End date cannot be earlier than start date.",
      path: ["endDate"],
    }
  );

export const therapyUpdateAttributesSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Therapy name is required.")
      .max(120, "Therapy name must be at most 120 characters.")
      .optional(),
    description: optionalTrimmedText,
    isActive: z.boolean().optional(),
    startDate: isoDateSchema.optional(),
    endDate: optionalIsoDateSchema,
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    "At least one attribute must be provided."
  )
  .refine(
    (data) =>
      data.startDate === undefined ||
      data.endDate === undefined ||
      data.endDate === null ||
      data.endDate >= data.startDate,
    {
      message: "End date cannot be earlier than start date.",
      path: ["endDate"],
    }
  );

/** JSON:API v1.1 payload schema for `POST /api/v1/therapies`. */
export const createTherapyPayloadSchema = z.object({
  data: z.object({
    type: z.literal("therapies"),
    attributes: therapyCreateAttributesSchema,
  }),
});

/** JSON:API v1.1 payload schema for `PATCH /api/v1/therapies/[id]`. */
export const updateTherapyPayloadSchema = z.object({
  data: z.object({
    type: z.literal("therapies"),
    id: uuidParamSchema.optional(),
    attributes: therapyUpdateAttributesSchema,
  }),
});

export const therapyItemCreateAttributesSchema = z
  .object({
    doseAmount: z
      .number()
      .finite()
      .positive("Dose amount must be greater than 0."),
    timeSlot: z.enum(TIME_SLOTS),
    customTimeLabel: optionalTrimmedText,
    scheduledTime: optionalTimeSchema,
    daysOfWeek: daysOfWeekSchema,
    notes: optionalTrimmedText,
    isActive: z.boolean().default(true),
  })
  .refine(
    (data) =>
      data.timeSlot !== "custom" ||
      (typeof data.customTimeLabel === "string" &&
        data.customTimeLabel.trim().length > 0),
    {
      message: "Custom time label is required when time slot is custom.",
      path: ["customTimeLabel"],
    }
  );

export const therapyItemUpdateAttributesSchema = z
  .object({
    doseAmount: z
      .number()
      .finite()
      .positive("Dose amount must be greater than 0.")
      .optional(),
    timeSlot: z.enum(TIME_SLOTS).optional(),
    customTimeLabel: optionalTrimmedText,
    scheduledTime: optionalTimeSchema,
    daysOfWeek: daysOfWeekSchema.optional(),
    notes: optionalTrimmedText,
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.timeSlot !== "custom" ||
      data.customTimeLabel === undefined ||
      (typeof data.customTimeLabel === "string" &&
        data.customTimeLabel.trim().length > 0),
    {
      message: "Custom time label is required when time slot is custom.",
      path: ["customTimeLabel"],
    }
  );

/** JSON:API v1.1 payload schema for `POST /api/v1/therapy-items`. */
export const createTherapyItemPayloadSchema = z.object({
  data: z.object({
    type: z.literal("therapy-items"),
    attributes: therapyItemCreateAttributesSchema,
    relationships: z.object({
      therapy: z.object({
        data: z.object({
          type: z.literal("therapies"),
          id: uuidParamSchema,
        }),
      }),
      medication: z.object({
        data: z.object({
          type: z.literal("medications"),
          id: uuidParamSchema,
        }),
      }),
    }),
  }),
});

/** JSON:API v1.1 payload schema for `PATCH /api/v1/therapy-items/[id]`. */
export const updateTherapyItemPayloadSchema = z
  .object({
    data: z.object({
      type: z.literal("therapy-items"),
      id: uuidParamSchema.optional(),
      attributes: therapyItemUpdateAttributesSchema.optional(),
      relationships: z
        .object({
          medication: z
            .object({
              data: z.object({
                type: z.literal("medications"),
                id: uuidParamSchema,
              }),
            })
            .optional(),
        })
        .optional(),
    }),
  })
  .refine(
    (payload) => {
      const hasAttr =
        payload.data.attributes !== undefined &&
        Object.values(payload.data.attributes).some(
          (value) => value !== undefined
        );
      const hasMedication = payload.data.relationships?.medication !== undefined;
      return hasAttr || hasMedication;
    },
    {
      message: "At least one attribute or relationship must be provided.",
      path: ["data"],
    }
  );

export type CreateTherapyInput = z.infer<typeof therapyCreateAttributesSchema>;
export type UpdateTherapyInput = z.infer<typeof therapyUpdateAttributesSchema>;
export type CreateTherapyItemInput = z.infer<
  typeof therapyItemCreateAttributesSchema
>;
export type UpdateTherapyItemInput = z.infer<
  typeof therapyItemUpdateAttributesSchema
>;
