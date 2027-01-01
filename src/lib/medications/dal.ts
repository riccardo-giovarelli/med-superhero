import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { medicationBoxes, medications } from "@/db/schema";
import type {
  CreateBoxInput,
  CreateMedicationInput,
  UpdateBoxInput,
  UpdateMedicationInput,
} from "./schemas";
import { mapMedicationWithBoxes } from "./serializer";
import type { MedicationWithBoxes } from "./types";

/** Lists all medications owned by `userId`, ordered alphabetically by name. */
export async function listUserMedications(userId: string) {
  return db
    .select()
    .from(medications)
    .where(eq(medications.userId, userId))
    .orderBy(asc(medications.name));
}

/**
 * Fetches all medications and boxes owned by `userId` in parallel and groups boxes by medication.
 * Every query is scoped to `userId` to prevent cross-user access (IDOR).
 */
export async function listUserMedicationsWithBoxes(
  userId: string
): Promise<MedicationWithBoxes[]> {
  const [medRows, boxRows] = await Promise.all([
    db
      .select()
      .from(medications)
      .where(eq(medications.userId, userId))
      .orderBy(asc(medications.name)),
    db
      .select()
      .from(medicationBoxes)
      .where(eq(medicationBoxes.userId, userId))
      .orderBy(asc(medicationBoxes.expiresAt)),
  ]);

  const boxesByMedId = new Map<string, (typeof medicationBoxes.$inferSelect)[]>();
  for (const box of boxRows) {
    const existing = boxesByMedId.get(box.medicationId);
    if (existing) {
      existing.push(box);
    } else {
      boxesByMedId.set(box.medicationId, [box]);
    }
  }

  return medRows.map((med) =>
    mapMedicationWithBoxes(med, boxesByMedId.get(med.id) ?? [])
  );
}

/** Fetches a single medication owned by `userId`, or `null` if not found. */
export async function getUserMedicationById(userId: string, id: string) {
  const [row] = await db
    .select()
    .from(medications)
    .where(and(eq(medications.userId, userId), eq(medications.id, id)))
    .limit(1);

  return row ?? null;
}

/** Inserts a new medication scoped to `userId`. */
export async function createUserMedication(
  userId: string,
  input: CreateMedicationInput
) {
  const [created] = await db
    .insert(medications)
    .values({
      userId,
      name: input.name,
      activeIngredient: input.activeIngredient ?? null,
      dosage: input.dosage,
      dosageUnit: input.dosageUnit ?? null,
      unitType: input.unitType,
      unitsPerBox: input.unitsPerBox,
      reorderLeadDays: input.reorderLeadDays ?? null,
      notes: input.notes ?? null,
    })
    .returning();

  return created;
}

/** Updates fields on a medication owned by `userId`; returns `null` if missing or owned by another user. */
export async function updateUserMedication(
  userId: string,
  id: string,
  input: UpdateMedicationInput
) {
  const updateData: Partial<typeof medications.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.name !== undefined) updateData.name = input.name;
  if (input.activeIngredient !== undefined) {
    updateData.activeIngredient = input.activeIngredient;
  }
  if (input.dosage !== undefined) updateData.dosage = input.dosage;
  if (input.dosageUnit !== undefined) updateData.dosageUnit = input.dosageUnit;
  if (input.unitType !== undefined) updateData.unitType = input.unitType;
  if (input.unitsPerBox !== undefined) updateData.unitsPerBox = input.unitsPerBox;
  if (input.reorderLeadDays !== undefined) {
    updateData.reorderLeadDays = input.reorderLeadDays;
  }
  if (input.notes !== undefined) updateData.notes = input.notes;

  const [updated] = await db
    .update(medications)
    .set(updateData)
    .where(and(eq(medications.userId, userId), eq(medications.id, id)))
    .returning();

  return updated ?? null;
}

/** Deletes a medication owned by `userId` (cascading its boxes and therapy items). */
export async function deleteUserMedication(userId: string, id: string) {
  const [deleted] = await db
    .delete(medications)
    .where(and(eq(medications.userId, userId), eq(medications.id, id)))
    .returning({ id: medications.id });

  return deleted ?? null;
}

/** Lists boxes owned by `userId`, optionally filtered by `medicationId`, ordered by earliest expiration date. */
export async function listUserMedicationBoxes(
  userId: string,
  medicationId?: string
) {
  const conditions = [eq(medicationBoxes.userId, userId)];
  if (medicationId) {
    conditions.push(eq(medicationBoxes.medicationId, medicationId));
  }

  return db
    .select()
    .from(medicationBoxes)
    .where(and(...conditions))
    .orderBy(asc(medicationBoxes.expiresAt));
}

/** Fetches a single medication box owned by `userId`, or `null` if not found. */
export async function getUserMedicationBoxById(userId: string, id: string) {
  const [row] = await db
    .select()
    .from(medicationBoxes)
    .where(and(eq(medicationBoxes.userId, userId), eq(medicationBoxes.id, id)))
    .limit(1);

  return row ?? null;
}

/**
 * Creates a medication box after verifying `medicationId` belongs to `userId`.
 * Defaults `remainingUnits` to `initialUnits` and sets `status` to `"depleted"` when starting at `0`.
 */
export async function createUserMedicationBox(
  userId: string,
  medicationId: string,
  input: CreateBoxInput
) {
  const ownerMedication = await getUserMedicationById(userId, medicationId);
  if (!ownerMedication) {
    return null;
  }

  const remainingUnits = input.remainingUnits ?? input.initialUnits;
  const status = input.status ?? (remainingUnits === 0 ? "depleted" : "active");

  const [created] = await db
    .insert(medicationBoxes)
    .values({
      userId,
      medicationId,
      initialUnits: input.initialUnits,
      remainingUnits,
      expiresAt: input.expiresAt,
      status,
      notes: input.notes ?? null,
    })
    .returning();

  return created;
}

/**
 * Updates a box owned by `userId` while enforcing `remainingUnits <= initialUnits`.
 * Automatically transitions status between `"active"` and `"depleted"` when `remainingUnits` reaches or leaves `0`
 * unless an explicit `status` is supplied.
 */
export async function updateUserMedicationBox(
  userId: string,
  id: string,
  input: UpdateBoxInput
) {
  const existing = await getUserMedicationBoxById(userId, id);
  if (!existing) {
    return { notFound: true as const };
  }

  const nextInitialUnits = input.initialUnits ?? existing.initialUnits;
  const nextRemainingUnits = input.remainingUnits ?? existing.remainingUnits;

  if (nextRemainingUnits > nextInitialUnits) {
    return { invalidRemainingUnits: true as const };
  }

  let nextStatus = input.status ?? existing.status;
  if (input.status === undefined && input.remainingUnits !== undefined) {
    if (nextRemainingUnits === 0) {
      nextStatus = "depleted";
    } else if (existing.status === "depleted" && nextRemainingUnits > 0) {
      nextStatus = "active";
    }
  }

  const updateData: Partial<typeof medicationBoxes.$inferInsert> = {
    initialUnits: nextInitialUnits,
    remainingUnits: nextRemainingUnits,
    status: nextStatus,
    updatedAt: new Date(),
  };

  if (input.expiresAt !== undefined) updateData.expiresAt = input.expiresAt;
  if (input.notes !== undefined) updateData.notes = input.notes;

  const [updated] = await db
    .update(medicationBoxes)
    .set(updateData)
    .where(and(eq(medicationBoxes.userId, userId), eq(medicationBoxes.id, id)))
    .returning();

  return { box: updated ?? null };
}

/** Deletes a medication box owned by `userId`. */
export async function deleteUserMedicationBox(userId: string, id: string) {
  const [deleted] = await db
    .delete(medicationBoxes)
    .where(and(eq(medicationBoxes.userId, userId), eq(medicationBoxes.id, id)))
    .returning({ id: medicationBoxes.id });

  return deleted ?? null;
}
