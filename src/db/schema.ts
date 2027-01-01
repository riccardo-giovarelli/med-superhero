import { relations } from "drizzle-orm";
import {
  bigint,
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// ============================================================================
// Better Auth Core Tables
// ============================================================================

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  firstName: text("first_name").notNull().default(""),
  lastName: text("last_name").notNull().default(""),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** Timestamp when the user accepted the Terms of Use, Medical Disclaimer, and Privacy Notice */
  termsAcceptedAt: timestamp("terms_accepted_at"),
  /** Version identifier of the Privacy Notice and Terms accepted at registration */
  privacyPolicyVersion: text("privacy_policy_version"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_user_id_idx").on(table.userId)]
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)]
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)]
);

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// ============================================================================
// Med Superhero Domain Enums
// ============================================================================

export const medicationUnitEnum = pgEnum("medication_unit", [
  "pill",
  "capsule",
  "drop",
  "ml",
  "sachet",
  "puff",
  "unit",
  "other",
  "tablet",
]);

export const timeSlotEnum = pgEnum("time_slot", [
  "morning",
  "lunch",
  "dinner",
  "evening",
  "bedtime",
  "custom",
]);

export const boxStatusEnum = pgEnum("box_status", [
  "active",
  "depleted",
  "expired",
  "discarded",
]);

export const notificationTypeEnum = pgEnum("notification_type", [
  "low_stock",
  "expiring_soon",
]);

// ============================================================================
// Med Superhero Domain Tables
// ============================================================================

export const userPreferences = pgTable("user_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /** Default lead days before stock depletion to trigger a reorder alert */
  defaultReorderLeadDays: integer("default_reorder_lead_days").notNull().default(7),
  /** Days in advance to warn about expiring medication boxes */
  expiryWarningDays: integer("expiry_warning_days").notNull().default(14),
  timezone: text("timezone").notNull().default("Europe/Rome"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const medications = pgTable(
  "medications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    activeIngredient: text("active_ingredient"),
    /** Strength or dosage value (e.g. "500", "50", or "20 mg/ml") */
    dosage: text("dosage").notNull(),
    /** Optional unit of measurement for the dosage (e.g. "mg", "mcg", "ml") */
    dosageUnit: text("dosage_unit"),
    unitType: medicationUnitEnum("unit_type").notNull().default("pill"),
    /** Standard units per box/package (e.g. 30 pills, 600 drops) */
    unitsPerBox: doublePrecision("units_per_box").notNull(),
    /** Optional per-medication override for reorder lead days */
    reorderLeadDays: integer("reorder_lead_days"),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("medications_user_id_idx").on(table.userId)]
);

export const medicationBoxes = pgTable(
  "medication_boxes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    medicationId: uuid("medication_id")
      .notNull()
      .references(() => medications.id, { onDelete: "cascade" }),
    initialUnits: doublePrecision("initial_units").notNull(),
    remainingUnits: doublePrecision("remaining_units").notNull(),
    expiresAt: date("expires_at").notNull(),
    status: boxStatusEnum("status").notNull().default("active"),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("medication_boxes_user_id_idx").on(table.userId),
    index("medication_boxes_medication_id_idx").on(table.medicationId),
    index("medication_boxes_expires_at_idx").on(table.expiresAt),
  ]
);

export const therapies = pgTable(
  "therapies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    startDate: date("start_date").notNull(),
    /** Null = ongoing / chronic therapy */
    endDate: date("end_date"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("therapies_user_id_idx").on(table.userId)]
);

export const therapyItems = pgTable(
  "therapy_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    therapyId: uuid("therapy_id")
      .notNull()
      .references(() => therapies.id, { onDelete: "cascade" }),
    medicationId: uuid("medication_id")
      .notNull()
      .references(() => medications.id, { onDelete: "cascade" }),
    /** Dose amount to take (e.g. 1, 0.5, 15 drops) */
    doseAmount: doublePrecision("dose_amount").notNull(),
    timeSlot: timeSlotEnum("time_slot").notNull(),
    /** Custom label when timeSlot = "custom" */
    customTimeLabel: text("custom_time_label"),
    /** Optional scheduled time in "HH:mm" format (e.g. "08:00") */
    scheduledTime: text("scheduled_time"),
    /** ISO days of the week (1 = Monday ... 7 = Sunday) */
    daysOfWeek: integer("days_of_week")
      .array()
      .notNull()
      .default([1, 2, 3, 4, 5, 6, 7]),
    notes: text("notes"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("therapy_items_therapy_id_idx").on(table.therapyId),
    index("therapy_items_medication_id_idx").on(table.medicationId),
  ]
);

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("push_subscriptions_user_id_idx").on(table.userId)]
);

export const notificationLogs = pgTable(
  "notification_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    medicationId: uuid("medication_id").references(() => medications.id, {
      onDelete: "cascade",
    }),
    type: notificationTypeEnum("type").notNull(),
    message: text("message").notNull(),
    sentAt: timestamp("sent_at").notNull().defaultNow(),
  },
  (table) => [
    index("notification_logs_user_id_idx").on(table.userId),
    index("notification_logs_sent_at_idx").on(table.sentAt),
  ]
);

// ============================================================================
// Relations
// ============================================================================

export const userRelations = relations(user, ({ one, many }) => ({
  preferences: one(userPreferences, {
    fields: [user.id],
    references: [userPreferences.userId],
  }),
  medications: many(medications),
  medicationBoxes: many(medicationBoxes),
  therapies: many(therapies),
  pushSubscriptions: many(pushSubscriptions),
}));

export const medicationsRelations = relations(medications, ({ one, many }) => ({
  user: one(user, {
    fields: [medications.userId],
    references: [user.id],
  }),
  boxes: many(medicationBoxes),
  therapyItems: many(therapyItems),
}));

export const medicationBoxesRelations = relations(medicationBoxes, ({ one }) => ({
  user: one(user, {
    fields: [medicationBoxes.userId],
    references: [user.id],
  }),
  medication: one(medications, {
    fields: [medicationBoxes.medicationId],
    references: [medications.id],
  }),
}));

export const therapiesRelations = relations(therapies, ({ one, many }) => ({
  user: one(user, {
    fields: [therapies.userId],
    references: [user.id],
  }),
  items: many(therapyItems),
}));

export const therapyItemsRelations = relations(therapyItems, ({ one }) => ({
  therapy: one(therapies, {
    fields: [therapyItems.therapyId],
    references: [therapies.id],
  }),
  medication: one(medications, {
    fields: [therapyItems.medicationId],
    references: [medications.id],
  }),
}));
