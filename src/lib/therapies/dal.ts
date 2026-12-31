import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { therapies, therapyItems, userPreferences } from "@/db/schema";
import {
  getUserMedicationById,
  listUserMedicationsWithBoxes,
} from "@/lib/medications/dal";
import type {
  CreateTherapyInput,
  CreateTherapyItemInput,
  UpdateTherapyInput,
  UpdateTherapyItemInput,
} from "./schemas";
import { mapTherapyWithItems } from "./serializer";
import type { TherapiesWorkspaceData } from "./types";

const DEFAULT_REORDER_LEAD_DAYS = 7;

/** Lists all therapies owned by `userId`, ordered alphabetically by name. */
export async function listUserTherapies(userId: string) {
  return db
    .select()
    .from(therapies)
    .where(eq(therapies.userId, userId))
    .orderBy(asc(therapies.name));
}

/**
 * Lists therapy items belonging to therapies owned by `userId`.
 * Uses an `innerJoin` on `therapies` to guarantee strict per-user scoping (anti-IDOR).
 */
export async function listUserTherapyItems(userId: string, therapyId?: string) {
  const conditions = [eq(therapies.userId, userId)];
  if (therapyId) {
    conditions.push(eq(therapyItems.therapyId, therapyId));
  }

  const rows = await db
    .select({ item: therapyItems })
    .from(therapyItems)
    .innerJoin(therapies, eq(therapyItems.therapyId, therapies.id))
    .where(and(...conditions))
    .orderBy(asc(therapyItems.timeSlot), asc(therapyItems.scheduledTime));

  return rows.map((row) => row.item);
}

/** Reads the user's configured default reorder lead days, falling back to `7`. */
export async function getUserDefaultReorderLeadDays(
  userId: string
): Promise<number> {
  const [prefs] = await db
    .select({
      defaultReorderLeadDays: userPreferences.defaultReorderLeadDays,
    })
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);

  return prefs?.defaultReorderLeadDays ?? DEFAULT_REORDER_LEAD_DAYS;
}

/**
 * Fetches therapies, therapy items, medications with boxes, and reorder lead defaults
 * for `userId` in parallel for SSR hydration and compound JSON:API responses.
 */
export async function listUserTherapiesWithDetails(
  userId: string
): Promise<TherapiesWorkspaceData> {
  const [therapyRows, itemRows, medications, defaultReorderLeadDays] =
    await Promise.all([
      listUserTherapies(userId),
      listUserTherapyItems(userId),
      listUserMedicationsWithBoxes(userId),
      getUserDefaultReorderLeadDays(userId),
    ]);

  const itemsByTherapyId = new Map<string, (typeof therapyItems.$inferSelect)[]>();
  for (const item of itemRows) {
    const existing = itemsByTherapyId.get(item.therapyId);
    if (existing) {
      existing.push(item);
    } else {
      itemsByTherapyId.set(item.therapyId, [item]);
    }
  }

  return {
    therapies: therapyRows.map((therapy) =>
      mapTherapyWithItems(therapy, itemsByTherapyId.get(therapy.id) ?? [])
    ),
    medications,
    defaultReorderLeadDays,
  };
}

/** Fetches a single therapy owned by `userId`, or `null` if not found. */
export async function getUserTherapyById(userId: string, id: string) {
  const [row] = await db
    .select()
    .from(therapies)
    .where(and(eq(therapies.userId, userId), eq(therapies.id, id)))
    .limit(1);

  return row ?? null;
}

/** Creates a new therapy scoped to `userId`. */
export async function createUserTherapy(
  userId: string,
  input: CreateTherapyInput
) {
  const [created] = await db
    .insert(therapies)
    .values({
      userId,
      name: input.name,
      description: input.description ?? null,
      isActive: input.isActive,
      startDate: input.startDate,
      endDate: input.endDate ?? null,
    })
    .returning();

  return created;
}

/**
 * Partially updates a therapy owned by `userId` while enforcing `endDate >= startDate`
 * against the merged date range.
 */
export async function updateUserTherapy(
  userId: string,
  id: string,
  input: UpdateTherapyInput
) {
  const existing = await getUserTherapyById(userId, id);
  if (!existing) {
    return { notFound: true as const };
  }

  const nextStartDate = input.startDate ?? existing.startDate;
  const nextEndDate =
    input.endDate !== undefined ? input.endDate : existing.endDate;

  if (nextEndDate !== null && nextEndDate < nextStartDate) {
    return { invalidDateRange: true as const };
  }

  const updateData: Partial<typeof therapies.$inferInsert> = {
    startDate: nextStartDate,
    endDate: nextEndDate,
    updatedAt: new Date(),
  };

  if (input.name !== undefined) updateData.name = input.name;
  if (input.description !== undefined) {
    updateData.description = input.description;
  }
  if (input.isActive !== undefined) updateData.isActive = input.isActive;

  const [updated] = await db
    .update(therapies)
    .set(updateData)
    .where(and(eq(therapies.userId, userId), eq(therapies.id, id)))
    .returning();

  return { therapy: updated ?? null };
}

/** Deletes a therapy owned by `userId` (cascading its therapy items). */
export async function deleteUserTherapy(userId: string, id: string) {
  const [deleted] = await db
    .delete(therapies)
    .where(and(eq(therapies.userId, userId), eq(therapies.id, id)))
    .returning({ id: therapies.id });

  return deleted ?? null;
}

/** Fetches a single therapy item only when its parent therapy is owned by `userId`. */
export async function getUserTherapyItemById(userId: string, id: string) {
  const [row] = await db
    .select({ item: therapyItems })
    .from(therapyItems)
    .innerJoin(therapies, eq(therapyItems.therapyId, therapies.id))
    .where(and(eq(therapies.userId, userId), eq(therapyItems.id, id)))
    .limit(1);

  return row?.item ?? null;
}

/**
 * Creates a therapy item after verifying that both `therapyId` and `medicationId`
 * belong to `userId` (anti-IDOR).
 */
export async function createUserTherapyItem(
  userId: string,
  therapyId: string,
  medicationId: string,
  input: CreateTherapyItemInput
) {
  const [ownerTherapy, ownerMedication] = await Promise.all([
    getUserTherapyById(userId, therapyId),
    getUserMedicationById(userId, medicationId),
  ]);

  if (!ownerTherapy) {
    return { therapyNotFound: true as const };
  }
  if (!ownerMedication) {
    return { medicationNotFound: true as const };
  }

  const customTimeLabel =
    input.timeSlot === "custom" ? (input.customTimeLabel ?? null) : null;

  const [created] = await db
    .insert(therapyItems)
    .values({
      therapyId,
      medicationId,
      doseAmount: input.doseAmount,
      timeSlot: input.timeSlot,
      customTimeLabel,
      scheduledTime: input.scheduledTime ?? null,
      daysOfWeek: input.daysOfWeek,
      notes: input.notes ?? null,
      isActive: input.isActive,
    })
    .returning();

  return { item: created };
}

/**
 * Updates a therapy item owned by `userId`.
 * Validates ownership of an optional replacement `medicationId` and requires a non-empty
 * `customTimeLabel` whenever the effective `timeSlot` is `"custom"`.
 */
export async function updateUserTherapyItem(
  userId: string,
  id: string,
  input: UpdateTherapyItemInput,
  medicationId?: string
) {
  const existing = await getUserTherapyItemById(userId, id);
  if (!existing) {
    return { notFound: true as const };
  }

  if (medicationId !== undefined && medicationId !== existing.medicationId) {
    const ownerMedication = await getUserMedicationById(userId, medicationId);
    if (!ownerMedication) {
      return { medicationNotFound: true as const };
    }
  }

  const nextTimeSlot = input.timeSlot ?? existing.timeSlot;
  const candidateLabel =
    input.customTimeLabel !== undefined
      ? input.customTimeLabel
      : existing.customTimeLabel;
  const nextCustomTimeLabel =
    nextTimeSlot === "custom" ? (candidateLabel?.trim() || null) : null;

  if (nextTimeSlot === "custom" && !nextCustomTimeLabel) {
    return { missingCustomTimeLabel: true as const };
  }

  const updateData: Partial<typeof therapyItems.$inferInsert> = {
    timeSlot: nextTimeSlot,
    customTimeLabel: nextCustomTimeLabel,
    updatedAt: new Date(),
  };

  if (medicationId !== undefined) updateData.medicationId = medicationId;
  if (input.doseAmount !== undefined) updateData.doseAmount = input.doseAmount;
  if (input.scheduledTime !== undefined) {
    updateData.scheduledTime = input.scheduledTime;
  }
  if (input.daysOfWeek !== undefined) updateData.daysOfWeek = input.daysOfWeek;
  if (input.notes !== undefined) updateData.notes = input.notes;
  if (input.isActive !== undefined) updateData.isActive = input.isActive;

  const [updated] = await db
    .update(therapyItems)
    .set(updateData)
    .where(eq(therapyItems.id, id))
    .returning();

  return { item: updated ?? null };
}

/** Deletes a therapy item after verifying its parent therapy belongs to `userId`. */
export async function deleteUserTherapyItem(userId: string, id: string) {
  const existing = await getUserTherapyItemById(userId, id);
  if (!existing) {
    return null;
  }

  const [deleted] = await db
    .delete(therapyItems)
    .where(eq(therapyItems.id, id))
    .returning({ id: therapyItems.id });

  return deleted ?? null;
}
