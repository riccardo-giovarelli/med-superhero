import type { NextRequest } from "next/server";
import {
  jsonApiFromZodError,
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
  createUserTherapy,
  getUserDefaultReorderLeadDays,
  listUserTherapies,
  listUserTherapyItems,
} from "@/lib/therapies/dal";
import { createTherapyPayloadSchema } from "@/lib/therapies/schemas";
import {
  serializeTherapy,
  serializeTherapyItem,
} from "@/lib/therapies/serializer";
import type { TherapyIncludedResource } from "@/lib/therapies/types";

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
 * `GET /api/v1/therapies` — Lists the authenticated user's therapies.
 * Supports `?include=items,medications,boxes` for compound JSON:API responses with deduplicated `included`.
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return jsonApiUnauthorized();
  }

  const includes = parseIncludeParam(request);
  const includeItems = includes.has("items");
  const includeMedications = includes.has("medications");
  const includeBoxes = includes.has("boxes");

  const [therapyRows, defaultReorderLeadDays] = await Promise.all([
    listUserTherapies(session.user.id),
    getUserDefaultReorderLeadDays(session.user.id),
  ]);

  if (!includeItems && !includeMedications && !includeBoxes) {
    return jsonApiResponse({
      data: therapyRows.map((therapy) => serializeTherapy(therapy)),
      meta: { total: therapyRows.length, defaultReorderLeadDays },
      links: { self: "/api/v1/therapies" },
    });
  }

  const [itemRows, medRows, boxRows] = await Promise.all([
    includeItems ? listUserTherapyItems(session.user.id) : Promise.resolve([]),
    includeMedications
      ? listUserMedications(session.user.id)
      : Promise.resolve([]),
    includeBoxes
      ? listUserMedicationBoxes(session.user.id)
      : Promise.resolve([]),
  ]);

  const itemsByTherapyId = new Map<string, typeof itemRows>();
  for (const item of itemRows) {
    const existing = itemsByTherapyId.get(item.therapyId);
    if (existing) {
      existing.push(item);
    } else {
      itemsByTherapyId.set(item.therapyId, [item]);
    }
  }

  const boxesByMedicationId = new Map<string, typeof boxRows>();
  for (const box of boxRows) {
    const existing = boxesByMedicationId.get(box.medicationId);
    if (existing) {
      existing.push(box);
    } else {
      boxesByMedicationId.set(box.medicationId, [box]);
    }
  }

  const data = therapyRows.map((therapy) =>
    serializeTherapy(
      therapy,
      includeItems ? (itemsByTherapyId.get(therapy.id) ?? []) : undefined
    )
  );

  const includedMap = new Map<string, TherapyIncludedResource>();
  for (const item of itemRows) {
    const resource = serializeTherapyItem(item);
    includedMap.set(`${resource.type}:${resource.id}`, resource);
  }
  for (const med of medRows) {
    const resource = serializeMedication(
      med,
      includeBoxes ? (boxesByMedicationId.get(med.id) ?? []) : undefined
    );
    includedMap.set(`${resource.type}:${resource.id}`, resource);
  }
  for (const box of boxRows) {
    const resource = serializeMedicationBox(box);
    includedMap.set(`${resource.type}:${resource.id}`, resource);
  }

  const includeQuery = [...includes].join(",");
  return jsonApiResponse({
    data,
    included: [...includedMap.values()],
    meta: { total: therapyRows.length, defaultReorderLeadDays },
    links: {
      self: includeQuery
        ? `/api/v1/therapies?include=${includeQuery}`
        : "/api/v1/therapies",
    },
  });
}

/**
 * `POST /api/v1/therapies` — Creates a new therapy resource (`201 Created` with `Location` header).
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

  const validation = createTherapyPayloadSchema.safeParse(parsedBody.body);
  if (!validation.success) {
    return jsonApiFromZodError(validation.error);
  }

  const created = await createUserTherapy(
    session.user.id,
    validation.data.data.attributes
  );
  const resource = serializeTherapy(created, []);

  return jsonApiResponse(
    {
      data: resource,
      links: { self: resource.links?.self },
    },
    {
      status: 201,
      headers: {
        Location: `/api/v1/therapies/${created.id}`,
      },
    }
  );
}
