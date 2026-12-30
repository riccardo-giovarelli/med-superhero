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
  deleteUserMedicationBox,
  getUserMedicationBoxById,
  updateUserMedicationBox,
} from "@/lib/medications/dal";
import {
  updateBoxPayloadSchema,
  uuidParamSchema,
} from "@/lib/medications/schemas";
import { serializeMedicationBox } from "@/lib/medications/serializer";
import { getServerSession } from "@/lib/session";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * `GET /api/v1/medication-boxes/[id]` — Retrieves a single box owned by the authenticated user.
 */
export async function GET(_request: NextRequest, context: RouteContext) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return jsonApiBadRequest("Medication box id must be a valid UUID.", "id");
  }

  const box = await getUserMedicationBoxById(session.user.id, id);
  if (!box) {
    return jsonApiNotFound("Medication box not found.");
  }

  return jsonApiResponse({
    data: serializeMedicationBox(box),
    links: { self: `/api/v1/medication-boxes/${box.id}` },
  });
}

/**
 * `PATCH /api/v1/medication-boxes/[id]` — Updates a box's stock, expiration date, status, or notes.
 * Returns `409 Conflict` on `data.id` mismatch and `422` if `remainingUnits` exceeds `initialUnits`.
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return jsonApiBadRequest("Medication box id must be a valid UUID.", "id");
  }

  const parsedBody = await parseJsonApiRequestBody(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const validation = updateBoxPayloadSchema.safeParse(parsedBody.body);
  if (!validation.success) {
    return jsonApiFromZodError(validation.error);
  }

  if (validation.data.data.id && validation.data.data.id !== id) {
    return jsonApiConflict(
      "The payload data.id does not match the medication box id in the URL."
    );
  }

  const result = await updateUserMedicationBox(
    session.user.id,
    id,
    validation.data.data.attributes
  );

  if ("notFound" in result) {
    return jsonApiNotFound("Medication box not found.");
  }

  if ("invalidRemainingUnits" in result) {
    return jsonApiError(
      [
        {
          status: "422",
          code: "VALIDATION_ERROR",
          title: "Invalid attribute",
          detail: "Remaining units cannot exceed initial units.",
          source: { pointer: "/data/attributes/remainingUnits" },
        },
      ],
      422
    );
  }

  if (!result.box) {
    return jsonApiNotFound("Medication box not found.");
  }

  return jsonApiResponse({
    data: serializeMedicationBox(result.box),
    links: { self: `/api/v1/medication-boxes/${result.box.id}` },
  });
}

/**
 * `DELETE /api/v1/medication-boxes/[id]` — Deletes a medication box and returns `204 No Content`.
 */
export async function DELETE(_request: NextRequest, context: RouteContext) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return jsonApiBadRequest("Medication box id must be a valid UUID.", "id");
  }

  const deleted = await deleteUserMedicationBox(session.user.id, id);
  if (!deleted) {
    return jsonApiNotFound("Medication box not found.");
  }

  return jsonApiNoContent();
}
