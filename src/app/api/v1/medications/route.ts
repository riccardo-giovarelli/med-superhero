import type { NextRequest } from "next/server";
import {
  jsonApiFromZodError,
  jsonApiResponse,
  jsonApiUnauthorized,
  parseJsonApiRequestBody,
} from "@/lib/jsonapi/response";
import {
  createUserMedication,
  listUserMedicationBoxes,
  listUserMedications,
} from "@/lib/medications/dal";
import { createMedicationPayloadSchema } from "@/lib/medications/schemas";
import {
  serializeMedication,
  serializeMedicationBox,
} from "@/lib/medications/serializer";
import type { MedicationBoxResource } from "@/lib/medications/types";
import { getServerSession } from "@/lib/session";

/**
 * `GET /api/v1/medications` — Lists the authenticated user's medications.
 * Supports `?include=boxes` to return a JSON:API compound document with boxes in `included`.
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const includeParam = request.nextUrl.searchParams.get("include") ?? "";
  const includeBoxes = includeParam
    .split(",")
    .map((part) => part.trim())
    .includes("boxes");

  const medRows = await listUserMedications(session.user.id);

  if (!includeBoxes) {
    return jsonApiResponse({
      data: medRows.map((med) => serializeMedication(med)),
      meta: { total: medRows.length },
      links: { self: "/api/v1/medications" },
    });
  }

  const boxRows = await listUserMedicationBoxes(session.user.id);
  const boxesByMedicationId = new Map<string, typeof boxRows>();
  for (const box of boxRows) {
    const existing = boxesByMedicationId.get(box.medicationId);
    if (existing) {
      existing.push(box);
    } else {
      boxesByMedicationId.set(box.medicationId, [box]);
    }
  }

  const data = medRows.map((med) =>
    serializeMedication(med, boxesByMedicationId.get(med.id) ?? [])
  );
  const included: MedicationBoxResource[] = boxRows.map(serializeMedicationBox);

  return jsonApiResponse({
    data,
    included,
    meta: { total: medRows.length, totalBoxes: boxRows.length },
    links: { self: "/api/v1/medications?include=boxes" },
  });
}

/**
 * `POST /api/v1/medications` — Creates a new medication resource (`201 Created` with `Location` header).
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

  const validation = createMedicationPayloadSchema.safeParse(parsedBody.body);
  if (!validation.success) {
    return jsonApiFromZodError(validation.error);
  }

  const created = await createUserMedication(
    session.user.id,
    validation.data.data.attributes
  );
  const resource = serializeMedication(created, []);

  return jsonApiResponse(
    {
      data: resource,
      links: { self: resource.links?.self },
    },
    {
      status: 201,
      headers: {
        Location: `/api/v1/medications/${created.id}`,
      },
    }
  );
}
