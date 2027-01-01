import type { NextRequest } from "next/server";
import {
  jsonApiBadRequest,
  jsonApiFromZodError,
  jsonApiNotFound,
  jsonApiResponse,
  jsonApiUnauthorized,
  parseJsonApiRequestBody,
} from "@/lib/jsonapi/response";
import { getServerSession } from "@/lib/session";
import {
  createUserTherapyItem,
  listUserTherapyItems,
} from "@/lib/therapies/dal";
import {
  createTherapyItemPayloadSchema,
  uuidParamSchema,
} from "@/lib/therapies/schemas";
import { serializeTherapyItem } from "@/lib/therapies/serializer";

/**
 * `GET /api/v1/therapy-items` — Lists dose items owned by the authenticated user.
 * Supports `?filter[therapyId]=<uuid>` to narrow results to a single therapy.
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const therapyId = request.nextUrl.searchParams.get("filter[therapyId]");
  if (therapyId && !uuidParamSchema.safeParse(therapyId).success) {
    return jsonApiBadRequest(
      "filter[therapyId] must be a valid UUID.",
      "filter[therapyId]"
    );
  }

  const items = await listUserTherapyItems(
    session.user.id,
    therapyId ?? undefined
  );

  return jsonApiResponse({
    data: items.map(serializeTherapyItem),
    meta: { total: items.length },
    links: {
      self: therapyId
        ? `/api/v1/therapy-items?filter[therapyId]=${therapyId}`
        : "/api/v1/therapy-items",
    },
  });
}

/**
 * `POST /api/v1/therapy-items` — Creates a therapy dose item linked to a therapy and medication (`201 Created`).
 * Returns `404` if either referenced resource does not belong to the authenticated user.
 */
export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const parsedBody = await parseJsonApiRequestBody(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const validation = createTherapyItemPayloadSchema.safeParse(parsedBody.body);
  if (!validation.success) {
    return jsonApiFromZodError(validation.error);
  }

  const therapyId = validation.data.data.relationships.therapy.data.id;
  const medicationId = validation.data.data.relationships.medication.data.id;

  const result = await createUserTherapyItem(
    session.user.id,
    therapyId,
    medicationId,
    validation.data.data.attributes
  );

  if ("therapyNotFound" in result) {
    return jsonApiNotFound("Referenced therapy not found.");
  }

  if ("medicationNotFound" in result) {
    return jsonApiNotFound("Referenced medication not found.");
  }

  const resource = serializeTherapyItem(result.item);
  return jsonApiResponse(
    {
      data: resource,
      links: { self: resource.links?.self },
    },
    {
      status: 201,
      headers: {
        Location: `/api/v1/therapy-items/${result.item.id}`,
      },
    }
  );
}
