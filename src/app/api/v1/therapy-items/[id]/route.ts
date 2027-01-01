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
import { getServerSession } from "@/lib/session";
import {
  deleteUserTherapyItem,
  getUserTherapyItemById,
  updateUserTherapyItem,
} from "@/lib/therapies/dal";
import {
  updateTherapyItemPayloadSchema,
  uuidParamSchema,
} from "@/lib/therapies/schemas";
import { serializeTherapyItem } from "@/lib/therapies/serializer";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * `GET /api/v1/therapy-items/[id]` — Retrieves a single therapy dose item owned by the authenticated user.
 */
export async function GET(_request: NextRequest, context: RouteContext) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return jsonApiBadRequest("Therapy item id must be a valid UUID.", "id");
  }

  const item = await getUserTherapyItemById(session.user.id, id);
  if (!item) {
    return jsonApiNotFound("Therapy item not found.");
  }

  return jsonApiResponse({
    data: serializeTherapyItem(item),
    links: { self: `/api/v1/therapy-items/${item.id}` },
  });
}

/**
 * `PATCH /api/v1/therapy-items/[id]` — Partially updates a therapy dose item.
 * Returns `409` on `data.id` mismatch, `404` if missing, and `422` if `customTimeLabel` is absent for `"custom"`.
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return jsonApiBadRequest("Therapy item id must be a valid UUID.", "id");
  }

  const parsedBody = await parseJsonApiRequestBody(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const validation = updateTherapyItemPayloadSchema.safeParse(parsedBody.body);
  if (!validation.success) {
    return jsonApiFromZodError(validation.error);
  }

  if (validation.data.data.id && validation.data.data.id !== id) {
    return jsonApiConflict(
      "The payload data.id does not match the therapy item id in the URL."
    );
  }

  const result = await updateUserTherapyItem(
    session.user.id,
    id,
    validation.data.data.attributes ?? {},
    validation.data.data.relationships?.medication?.data.id
  );

  if ("notFound" in result) {
    return jsonApiNotFound("Therapy item not found.");
  }

  if ("medicationNotFound" in result) {
    return jsonApiNotFound("Referenced medication not found.");
  }

  if ("missingCustomTimeLabel" in result) {
    return jsonApiError(
      [
        {
          status: "422",
          code: "VALIDATION_ERROR",
          title: "Invalid attribute",
          detail: "Custom time label is required when time slot is custom.",
          source: { pointer: "/data/attributes/customTimeLabel" },
        },
      ],
      422
    );
  }

  if (!result.item) {
    return jsonApiNotFound("Therapy item not found.");
  }

  return jsonApiResponse({
    data: serializeTherapyItem(result.item),
    links: { self: `/api/v1/therapy-items/${result.item.id}` },
  });
}

/**
 * `DELETE /api/v1/therapy-items/[id]` — Deletes a therapy dose item and returns `204 No Content`.
 */
export async function DELETE(_request: NextRequest, context: RouteContext) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return jsonApiBadRequest("Therapy item id must be a valid UUID.", "id");
  }

  const deleted = await deleteUserTherapyItem(session.user.id, id);
  if (!deleted) {
    return jsonApiNotFound("Therapy item not found.");
  }

  return jsonApiNoContent();
}
