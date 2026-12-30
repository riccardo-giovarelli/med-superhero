import type { NextRequest } from "next/server";
import {
  jsonApiBadRequest,
  jsonApiFromZodError,
  jsonApiNotFound,
  jsonApiResponse,
  jsonApiUnauthorized,
  parseJsonApiRequestBody,
} from "@/lib/jsonapi/response";
import {
  createUserMedicationBox,
  listUserMedicationBoxes,
} from "@/lib/medications/dal";
import {
  createBoxPayloadSchema,
  uuidParamSchema,
} from "@/lib/medications/schemas";
import { serializeMedicationBox } from "@/lib/medications/serializer";
import { getServerSession } from "@/lib/session";

/**
 * `GET /api/v1/medication-boxes` — Lists boxes owned by the authenticated user.
 * Supports `?filter[medicationId]=<uuid>` to narrow results to a single medication.
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const medicationId = request.nextUrl.searchParams.get("filter[medicationId]");
  if (medicationId && !uuidParamSchema.safeParse(medicationId).success) {
    return jsonApiBadRequest(
      "filter[medicationId] must be a valid UUID.",
      "filter[medicationId]"
    );
  }

  const boxes = await listUserMedicationBoxes(
    session.user.id,
    medicationId ?? undefined
  );

  return jsonApiResponse({
    data: boxes.map(serializeMedicationBox),
    meta: { total: boxes.length },
    links: {
      self: medicationId
        ? `/api/v1/medication-boxes?filter[medicationId]=${medicationId}`
        : "/api/v1/medication-boxes",
    },
  });
}

/**
 * `POST /api/v1/medication-boxes` — Creates a box linked via `relationships.medication` (`201 Created`).
 * Returns `404` if the referenced medication does not exist or belongs to another user.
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

  const validation = createBoxPayloadSchema.safeParse(parsedBody.body);
  if (!validation.success) {
    return jsonApiFromZodError(validation.error);
  }

  const medicationId = validation.data.data.relationships.medication.data.id;
  const created = await createUserMedicationBox(
    session.user.id,
    medicationId,
    validation.data.data.attributes
  );

  if (!created) {
    return jsonApiNotFound("Referenced medication not found.");
  }

  const resource = serializeMedicationBox(created);
  return jsonApiResponse(
    {
      data: resource,
      links: { self: resource.links?.self },
    },
    {
      status: 201,
      headers: {
        Location: `/api/v1/medication-boxes/${created.id}`,
      },
    }
  );
}
