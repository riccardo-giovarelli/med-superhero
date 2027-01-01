import type { medicationBoxes, medications } from "@/db/schema";
import type { JsonApiDocument } from "@/lib/jsonapi/types";
import type {
  MedicationBoxResource,
  MedicationBoxView,
  MedicationResource,
  MedicationWithBoxes,
} from "./types";

type MedicationRow = typeof medications.$inferSelect;
type MedicationBoxRow = typeof medicationBoxes.$inferSelect;

/** Serializes a database medication box row into a JSON:API `medication-boxes` resource. */
export function serializeMedicationBox(
  box: MedicationBoxRow
): MedicationBoxResource {
  return {
    type: "medication-boxes",
    id: box.id,
    attributes: {
      initialUnits: box.initialUnits,
      remainingUnits: box.remainingUnits,
      expiresAt: box.expiresAt,
      status: box.status,
      notes: box.notes,
      createdAt: box.createdAt.toISOString(),
      updatedAt: box.updatedAt.toISOString(),
    },
    relationships: {
      medication: {
        data: { type: "medications", id: box.medicationId },
        links: { related: `/api/v1/medications/${box.medicationId}` },
      },
    },
    links: {
      self: `/api/v1/medication-boxes/${box.id}`,
    },
  };
}

/**
 * Serializes a database medication row into a JSON:API `medications` resource.
 * Includes the `boxes` relationship linkage when `boxes` is provided.
 */
export function serializeMedication(
  medication: MedicationRow,
  boxes?: MedicationBoxRow[]
): MedicationResource {
  return {
    type: "medications",
    id: medication.id,
    attributes: {
      name: medication.name,
      activeIngredient: medication.activeIngredient,
      dosage: medication.dosage,
      dosageUnit: medication.dosageUnit,
      unitType: medication.unitType,
      unitsPerBox: medication.unitsPerBox,
      reorderLeadDays: medication.reorderLeadDays,
      notes: medication.notes,
      createdAt: medication.createdAt.toISOString(),
      updatedAt: medication.updatedAt.toISOString(),
    },
    ...(boxes !== undefined
      ? {
          relationships: {
            boxes: {
              data: boxes.map((box) => ({
                type: "medication-boxes" as const,
                id: box.id,
              })),
              links: {
                related: `/api/v1/medication-boxes?filter[medicationId]=${medication.id}`,
              },
            },
          },
        }
      : {}),
    links: {
      self: `/api/v1/medications/${medication.id}`,
    },
  };
}

/** Maps a database box row into a plain UI view model with ISO timestamp strings. */
export function mapMedicationBoxView(box: MedicationBoxRow): MedicationBoxView {
  return {
    id: box.id,
    medicationId: box.medicationId,
    initialUnits: box.initialUnits,
    remainingUnits: box.remainingUnits,
    expiresAt: box.expiresAt,
    status: box.status,
    notes: box.notes,
    createdAt: box.createdAt.toISOString(),
    updatedAt: box.updatedAt.toISOString(),
  };
}

/** Combines a medication row with its boxes into a plain UI view model. */
export function mapMedicationWithBoxes(
  medication: MedicationRow,
  boxes: MedicationBoxRow[]
): MedicationWithBoxes {
  return {
    id: medication.id,
    name: medication.name,
    activeIngredient: medication.activeIngredient,
    dosage: medication.dosage,
    dosageUnit: medication.dosageUnit,
    unitType: medication.unitType,
    unitsPerBox: medication.unitsPerBox,
    reorderLeadDays: medication.reorderLeadDays,
    notes: medication.notes,
    createdAt: medication.createdAt.toISOString(),
    updatedAt: medication.updatedAt.toISOString(),
    boxes: boxes.map(mapMedicationBoxView),
  };
}

/**
 * Deserializes a JSON:API compound document (`/api/v1/medications?include=boxes`)
 * into UI view models by resolving `relationships.boxes` against `included`.
 */
export function deserializeMedicationsDocument(
  document: JsonApiDocument<MedicationResource[], MedicationBoxResource>
): MedicationWithBoxes[] {
  const includedMap = new Map<string, MedicationBoxView>();

  for (const item of document.included ?? []) {
    if (item.type !== "medication-boxes") continue;
    const medicationRel = item.relationships?.medication?.data;
    const medicationId =
      medicationRel && !Array.isArray(medicationRel) ? medicationRel.id : "";

    includedMap.set(item.id, {
      id: item.id,
      medicationId,
      initialUnits: item.attributes.initialUnits,
      remainingUnits: item.attributes.remainingUnits,
      expiresAt: item.attributes.expiresAt,
      status: item.attributes.status,
      notes: item.attributes.notes,
      createdAt: item.attributes.createdAt,
      updatedAt: item.attributes.updatedAt,
    });
  }

  return document.data.map((resource) => {
    const boxRefs = resource.relationships?.boxes?.data;
    const boxes: MedicationBoxView[] = [];

    if (Array.isArray(boxRefs)) {
      for (const ref of boxRefs) {
        const box = includedMap.get(ref.id);
        if (box) {
          boxes.push(box);
        }
      }
    }

    return {
      id: resource.id,
      name: resource.attributes.name,
      activeIngredient: resource.attributes.activeIngredient,
      dosage: resource.attributes.dosage,
      dosageUnit: resource.attributes.dosageUnit ?? null,
      unitType: resource.attributes.unitType,
      unitsPerBox: resource.attributes.unitsPerBox,
      reorderLeadDays: resource.attributes.reorderLeadDays,
      notes: resource.attributes.notes,
      createdAt: resource.attributes.createdAt,
      updatedAt: resource.attributes.updatedAt,
      boxes,
    };
  });
}
