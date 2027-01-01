import type { therapies, therapyItems } from "@/db/schema";
import type { JsonApiDocument } from "@/lib/jsonapi/types";
import type {
  MedicationBoxResource,
  MedicationBoxView,
  MedicationResource,
  MedicationWithBoxes,
} from "@/lib/medications/types";
import type {
  TherapiesWorkspaceData,
  TherapyIncludedResource,
  TherapyItemResource,
  TherapyItemView,
  TherapyResource,
  TherapyWithItems,
} from "./types";

type TherapyRow = typeof therapies.$inferSelect;
type TherapyItemRow = typeof therapyItems.$inferSelect;

/** Serializes a database therapy item row into a JSON:API `therapy-items` resource. */
export function serializeTherapyItem(item: TherapyItemRow): TherapyItemResource {
  return {
    type: "therapy-items",
    id: item.id,
    attributes: {
      doseAmount: item.doseAmount,
      timeSlot: item.timeSlot,
      customTimeLabel: item.customTimeLabel,
      scheduledTime: item.scheduledTime,
      daysOfWeek: [...item.daysOfWeek].sort((a, b) => a - b),
      notes: item.notes,
      isActive: item.isActive,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    },
    relationships: {
      therapy: {
        data: { type: "therapies", id: item.therapyId },
        links: { related: `/api/v1/therapies/${item.therapyId}` },
      },
      medication: {
        data: { type: "medications", id: item.medicationId },
        links: { related: `/api/v1/medications/${item.medicationId}` },
      },
    },
    links: {
      self: `/api/v1/therapy-items/${item.id}`,
    },
  };
}

/**
 * Serializes a database therapy row into a JSON:API `therapies` resource.
 * Includes the `items` relationship linkage when `items` is provided.
 */
export function serializeTherapy(
  therapy: TherapyRow,
  items?: TherapyItemRow[]
): TherapyResource {
  return {
    type: "therapies",
    id: therapy.id,
    attributes: {
      name: therapy.name,
      description: therapy.description,
      isActive: therapy.isActive,
      startDate: therapy.startDate,
      endDate: therapy.endDate,
      createdAt: therapy.createdAt.toISOString(),
      updatedAt: therapy.updatedAt.toISOString(),
    },
    ...(items !== undefined
      ? {
          relationships: {
            items: {
              data: items.map((item) => ({
                type: "therapy-items" as const,
                id: item.id,
              })),
              links: {
                related: `/api/v1/therapy-items?filter[therapyId]=${therapy.id}`,
              },
            },
          },
        }
      : {}),
    links: {
      self: `/api/v1/therapies/${therapy.id}`,
    },
  };
}

/** Maps a database therapy item row into a plain UI view model. */
export function mapTherapyItemView(item: TherapyItemRow): TherapyItemView {
  return {
    id: item.id,
    therapyId: item.therapyId,
    medicationId: item.medicationId,
    doseAmount: item.doseAmount,
    timeSlot: item.timeSlot,
    customTimeLabel: item.customTimeLabel,
    scheduledTime: item.scheduledTime,
    daysOfWeek: [...item.daysOfWeek].sort((a, b) => a - b),
    notes: item.notes,
    isActive: item.isActive,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

/** Combines a database therapy row with its items into a plain UI view model. */
export function mapTherapyWithItems(
  therapy: TherapyRow,
  items: TherapyItemRow[]
): TherapyWithItems {
  return {
    id: therapy.id,
    name: therapy.name,
    description: therapy.description,
    isActive: therapy.isActive,
    startDate: therapy.startDate,
    endDate: therapy.endDate,
    createdAt: therapy.createdAt.toISOString(),
    updatedAt: therapy.updatedAt.toISOString(),
    items: items.map(mapTherapyItemView),
  };
}

/**
 * Deserializes a JSON:API compound document (`/api/v1/therapies?include=items,medications,boxes`)
 * into typed UI view models by resolving included `therapy-items`, `medications`, and `medication-boxes`.
 */
export function deserializeTherapiesDocument(
  document: JsonApiDocument<
    TherapyResource[],
    TherapyIncludedResource,
    { total?: number; defaultReorderLeadDays?: number }
  >
): TherapiesWorkspaceData {
  const itemMap = new Map<string, TherapyItemView>();
  const boxMap = new Map<string, MedicationBoxView>();
  const medResources: MedicationResource[] = [];

  for (const resource of document.included ?? []) {
    if (resource.type === "therapy-items") {
      const therapyRel = resource.relationships?.therapy?.data;
      const medicationRel = resource.relationships?.medication?.data;
      const therapyId =
        therapyRel && !Array.isArray(therapyRel) ? therapyRel.id : "";
      const medicationId =
        medicationRel && !Array.isArray(medicationRel) ? medicationRel.id : "";

      itemMap.set(resource.id, {
        id: resource.id,
        therapyId,
        medicationId,
        doseAmount: resource.attributes.doseAmount,
        timeSlot: resource.attributes.timeSlot,
        customTimeLabel: resource.attributes.customTimeLabel,
        scheduledTime: resource.attributes.scheduledTime,
        daysOfWeek: [...resource.attributes.daysOfWeek].sort((a, b) => a - b),
        notes: resource.attributes.notes,
        isActive: resource.attributes.isActive,
        createdAt: resource.attributes.createdAt,
        updatedAt: resource.attributes.updatedAt,
      });
    } else if (resource.type === "medication-boxes") {
      const boxResource = resource as MedicationBoxResource;
      const medRel = boxResource.relationships?.medication?.data;
      const medicationId = medRel && !Array.isArray(medRel) ? medRel.id : "";

      boxMap.set(boxResource.id, {
        id: boxResource.id,
        medicationId,
        initialUnits: boxResource.attributes.initialUnits,
        remainingUnits: boxResource.attributes.remainingUnits,
        expiresAt: boxResource.attributes.expiresAt,
        status: boxResource.attributes.status,
        notes: boxResource.attributes.notes,
        createdAt: boxResource.attributes.createdAt,
        updatedAt: boxResource.attributes.updatedAt,
      });
    } else if (resource.type === "medications") {
      medResources.push(resource);
    }
  }

  const therapiesList: TherapyWithItems[] = document.data.map((resource) => {
    const itemRefs = resource.relationships?.items?.data;
    const items: TherapyItemView[] = [];

    if (Array.isArray(itemRefs)) {
      for (const ref of itemRefs) {
        const item = itemMap.get(ref.id);
        if (item) {
          items.push(item);
        }
      }
    }

    return {
      id: resource.id,
      name: resource.attributes.name,
      description: resource.attributes.description,
      isActive: resource.attributes.isActive,
      startDate: resource.attributes.startDate,
      endDate: resource.attributes.endDate,
      createdAt: resource.attributes.createdAt,
      updatedAt: resource.attributes.updatedAt,
      items,
    };
  });

  const medicationsList: MedicationWithBoxes[] = medResources.map(
    (resource) => {
      const boxRefs = resource.relationships?.boxes?.data;
      const boxes: MedicationBoxView[] = [];

      if (Array.isArray(boxRefs)) {
        for (const ref of boxRefs) {
          const box = boxMap.get(ref.id);
          if (box) {
            boxes.push(box);
          }
        }
      } else {
        for (const box of boxMap.values()) {
          if (box.medicationId === resource.id) {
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
    }
  );

  const defaultReorderLeadDays =
    typeof document.meta?.defaultReorderLeadDays === "number"
      ? document.meta.defaultReorderLeadDays
      : 7;

  return {
    therapies: therapiesList,
    medications: medicationsList,
    defaultReorderLeadDays,
  };
}
