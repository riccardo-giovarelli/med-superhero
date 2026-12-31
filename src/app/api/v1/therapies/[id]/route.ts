import type { NextRequest } from "next/server";
import {
  jsonApiBadRequest,
  jsonApiConflict,
  jsonApiError,
  jsonApiFromZodError,
  jsonApiNoContent,
  jsonApiNotFound,
  jsonApiResponse,
  jsonApiUnauthorized,
  parseJsonApiRequestBody,
} from "@/lib/jsonapi/response";
import {
  listUserMedicationBoxes,
  listUserMedications,
} from "@/lib/medications/dal";
import {
  serializeMedication,
  serializeMedicationBox,
} from "@/lib/medications/serializer";
import { getServerSession } from "@/lib/session";
import {
  deleteUserTherapy,
  getUserTherapyById,
  listUserTherapyItems,
  updateUserTherapy,
} from "@/lib/therapies/dal";
import {
  updateTherapyPayloadSchema,
  uuidParamSchema,
} from "@/lib/therapies/schemas";
import {
  serializeTherapy,
  serializeTherapyItem,
} from "@/lib/therapies/serializer";
import type { TherapyIncludedResource } from "@/lib/therapies/types";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** Parses a comma-separated JSON:API `?include=` query string into a normalized set. */
function parseIncludeParam(request: NextRequest): Set<string> {
  const raw = request.nextUrl.searchParams.get("include") ?? "";
  return new Set(
    raw
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
  );
}

/**
 * `GET /api/v1/therapies/[id]` — Retrieves a single therapy owned by the authenticated user.
 * Supports `?include=items,medications,boxes` to populate deduplicated `included` resources.
 */
export async function GET(request: NextRequest, context: RouteContext) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return jsonApiBadRequest("Therapy id must be a valid UUID.", "id");
  }

  const therapy = await getUserTherapyById(session.user.id, id);
  if (!therapy) {
    return jsonApiNotFound("Therapy not found.");
  }

  const includes = parseIncludeParam(request);
  const includeItems = includes.has("items");
  const includeMedications = includes.has("medications");
  const includeBoxes = includes.has("boxes");

  if (!includeItems && !includeMedications && !includeBoxes) {
    return jsonApiResponse({
      data: serializeTherapy(therapy),
      links: { self: `/api/v1/therapies/${therapy.id}` },
    });
  }

  const items = await listUserTherapyItems(session.user.id, therapy.id);
  const referencedMedIds = new Set(items.map((item) => item.medicationId));

  const [medRows, boxRows] = await Promise.all([
    includeMedications
      ? listUserMedications(session.user.id)
      : Promise.resolve([]),
    includeBoxes
      ? listUserMedicationBoxes(session.user.id)
      : Promise.resolve([]),
  ]);

  const relevantMeds = medRows.filter((med) => referencedMedIds.has(med.id));
  const relevantBoxes = boxRows.filter((box) =>
    referencedMedIds.has(box.medicationId)
  );

  const boxesByMedId = new Map<string, typeof relevantBoxes>();
  for (const box of relevantBoxes) {
    const existing = boxesByMedId.get(box.medicationId);
    if (existing) {
      existing.push(box);
    } else {
      boxesByMedId.set(box.medicationId, [box]);
    }
  }

  const includedMap = new Map<string, TherapyIncludedResource>();
  if (includeItems) {
    for (const item of items) {
      const resource = serializeTherapyItem(item);
      includedMap.set(`${resource.type}:${resource.id}`, resource);
    }
  }
  for (const med of relevantMeds) {
    const resource = serializeMedication(
      med,
      includeBoxes ? (boxesByMedId.get(med.id) ?? []) : undefined
    );
    includedMap.set(`${resource.type}:${resource.id}`, resource);
  }
  for (const box of relevantBoxes) {
    const resource = serializeMedicationBox(box);
    includedMap.set(`${resource.type}:${resource.id}`, resource);
  }

  const includeQuery = [...includes].join(",");
  return jsonApiResponse({
    data: serializeTherapy(therapy, includeItems ? items : undefined),
    included: [...includedMap.values()],
    links: {
      self: includeQuery
        ? `/api/v1/therapies/${therapy.id}?include=${includeQuery}`
        : `/api/v1/therapies/${therapy.id}`,
    },
  });
}

/**
 * `PATCH /api/v1/therapies/[id]` — Partially updates a therapy resource.
 * Returns `409 Conflict` on `data.id` mismatch and `422` when `endDate < startDate`.
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return jsonApiBadRequest("Therapy id must be a valid UUID.", "id");
  }

  const parsedBody = await parseJsonApiRequestBody(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const validation = updateTherapyPayloadSchema.safeParse(parsedBody.body);
  if (!validation.success) {
    return jsonApiFromZodError(validation.error);
  }

  if (validation.data.data.id && validation.data.data.id !== id) {
    return jsonApiConflict(
      "The payload data.id does not match the therapy id in the URL."
    );
  }

  const result = await updateUserTherapy(
    session.user.id,
    id,
    validation.data.data.attributes
  );

  if ("notFound" in result) {
    return jsonApiNotFound("Therapy not found.");
  }

  if ("invalidDateRange" in result) {
    return jsonApiError(
      [
        {
          status: "422",
          code: "VALIDATION_ERROR",
          title: "Invalid attribute",
          detail: "End date cannot be earlier than start date.",
          source: { pointer: "/data/attributes/endDate" },
        },
      ],
      422
    );
  }

  if (!result.therapy) {
    return jsonApiNotFound("Therapy not found.");
  }

  const items = await listUserTherapyItems(session.user.id, result.therapy.id);
  return jsonApiResponse({
    data: serializeTherapy(result.therapy, items),
    included: items.map(serializeTherapyItem),
    links: { self: `/api/v1/therapies/${result.therapy.id}` },
  });
}

/**
 * `DELETE /api/v1/therapies/[id]` — Deletes a therapy and returns `204 No Content`.
 */
export async function DELETE(_request: NextRequest, context: RouteContext) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return jsonApiBadRequest("Therapy id must be a valid UUID.", "id");
  }

  const deleted = await deleteUserTherapy(session.user.id, id);
  if (!deleted) {
    return jsonApiNotFound("Therapy not found.");
  }

  return jsonApiNoContent();
}
