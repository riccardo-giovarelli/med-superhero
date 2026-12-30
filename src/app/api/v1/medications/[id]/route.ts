import type { NextRequest } from "next/server";
import {
  jsonApiBadRequest,
  jsonApiConflict,
  jsonApiFromZodError,
  jsonApiNoContent,
  jsonApiNotFound,
  jsonApiResponse,
  jsonApiUnauthorized,
  parseJsonApiRequestBody,
} from "@/lib/jsonapi/response";
import {
  deleteUserMedication,
  getUserMedicationById,
  listUserMedicationBoxes,
  updateUserMedication,
} from "@/lib/medications/dal";
import {
  updateMedicationPayloadSchema,
  uuidParamSchema,
} from "@/lib/medications/schemas";
import {
  serializeMedication,
  serializeMedicationBox,
} from "@/lib/medications/serializer";
import { getServerSession } from "@/lib/session";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * `GET /api/v1/medications/[id]` — Retrieves a single medication owned by the authenticated user.
 * Supports `?include=boxes` to populate `included`. Returns `400` on invalid UUID or `404` if not found.
 */
export async function GET(request: NextRequest, context: RouteContext) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return jsonApiBadRequest("Medication id must be a valid UUID.", "id");
  }

  const medication = await getUserMedicationById(session.user.id, id);
  if (!medication) {
    return jsonApiNotFound("Medication not found.");
  }

  const includeParam = request.nextUrl.searchParams.get("include") ?? "";
  const includeBoxes = includeParam
    .split(",")
    .map((part) => part.trim())
    .includes("boxes");

  if (!includeBoxes) {
    return jsonApiResponse({
      data: serializeMedication(medication),
      links: { self: `/api/v1/medications/${medication.id}` },
    });
  }

  const boxes = await listUserMedicationBoxes(session.user.id, medication.id);
  return jsonApiResponse({
    data: serializeMedication(medication, boxes),
    included: boxes.map(serializeMedicationBox),
    links: { self: `/api/v1/medications/${medication.id}?include=boxes` },
  });
}

/**
 * `PATCH /api/v1/medications/[id]` — Partially updates a medication resource.
 * Returns `409 Conflict` if `data.id` is provided and does not match the URL identifier.
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return jsonApiBadRequest("Medication id must be a valid UUID.", "id");
  }

  const parsedBody = await parseJsonApiRequestBody(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const validation = updateMedicationPayloadSchema.safeParse(parsedBody.body);
  if (!validation.success) {
    return jsonApiFromZodError(validation.error);
  }

  if (validation.data.data.id && validation.data.data.id !== id) {
    return jsonApiConflict(
      "The payload data.id does not match the medication id in the URL."
    );
  }

  const updated = await updateUserMedication(
    session.user.id,
    id,
    validation.data.data.attributes
  );
  if (!updated) {
    return jsonApiNotFound("Medication not found.");
  }

  const boxes = await listUserMedicationBoxes(session.user.id, updated.id);
  return jsonApiResponse({
    data: serializeMedication(updated, boxes),
    included: boxes.map(serializeMedicationBox),
    links: { self: `/api/v1/medications/${updated.id}` },
  });
}

/**
 * `DELETE /api/v1/medications/[id]` — Deletes a medication and returns `204 No Content`.
 */
export async function DELETE(_request: NextRequest, context: RouteContext) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return jsonApiBadRequest("Medication id must be a valid UUID.", "id");
  }

  const deleted = await deleteUserMedication(session.user.id, id);
  if (!deleted) {
    return jsonApiNotFound("Medication not found.");
  }

  return jsonApiNoContent();
}
