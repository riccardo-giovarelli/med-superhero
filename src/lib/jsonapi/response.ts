import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import {
  JSONAPI_MEDIA_TYPE,
  JSONAPI_VERSION,
  type JsonApiDocument,
  type JsonApiErrorDocument,
  type JsonApiErrorObject,
  type JsonApiLinks,
  type JsonApiRelationship,
  type JsonApiResource,
} from "./types";

interface JsonApiResponseOptions {
  status?: number;
  headers?: HeadersInit;
}

/**
 * Builds a JSON:API v1.1 success response with `Content-Type: application/vnd.api+json`.
 */
export function jsonApiResponse<
  TData,
  TIncluded extends JsonApiResource<
    string,
    object,
    Record<string, JsonApiRelationship>
  > = JsonApiResource,
  TMeta extends object = Record<string, unknown>,
>(
  payload: {
    data: TData;
    included?: TIncluded[];
    meta?: TMeta;
    links?: JsonApiLinks;
  },
  options: JsonApiResponseOptions = {}
): NextResponse<JsonApiDocument<TData, TIncluded, TMeta>> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", JSONAPI_MEDIA_TYPE);

  const body: JsonApiDocument<TData, TIncluded, TMeta> = {
    jsonapi: { version: JSONAPI_VERSION },
    data: payload.data,
    ...(payload.included && payload.included.length > 0
      ? { included: payload.included }
      : {}),
    ...(payload.meta ? { meta: payload.meta } : {}),
    ...(payload.links ? { links: payload.links } : {}),
  };

  return NextResponse.json(body, {
    status: options.status ?? 200,
    headers,
  });
}

/** Returns an empty HTTP `204 No Content` response. */
export function jsonApiNoContent(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

/**
 * Builds a standardized JSON:API v1.1 error response envelope.
 */
export function jsonApiError(
  errors: JsonApiErrorObject[],
  status: number
): NextResponse<JsonApiErrorDocument> {
  const body: JsonApiErrorDocument = {
    jsonapi: { version: JSONAPI_VERSION },
    errors,
  };

  return NextResponse.json(body, {
    status,
    headers: {
      "Content-Type": JSONAPI_MEDIA_TYPE,
    },
  });
}

/** Returns a `401 Unauthorized` JSON:API error response. */
export function jsonApiUnauthorized(
  detail = "Authentication is required to access this resource."
): NextResponse<JsonApiErrorDocument> {
  return jsonApiError(
    [
      {
        status: "401",
        code: "UNAUTHORIZED",
        title: "Unauthorized",
        detail,
      },
    ],
    401
  );
}

/** Returns a `404 Not Found` JSON:API error response. */
export function jsonApiNotFound(
  detail = "The requested resource was not found."
): NextResponse<JsonApiErrorDocument> {
  return jsonApiError(
    [
      {
        status: "404",
        code: "NOT_FOUND",
        title: "Not Found",
        detail,
      },
    ],
    404
  );
}

/** Returns a `400 Bad Request` JSON:API error response, optionally scoped to a query parameter. */
export function jsonApiBadRequest(
  detail = "The request could not be processed.",
  parameter?: string
): NextResponse<JsonApiErrorDocument> {
  return jsonApiError(
    [
      {
        status: "400",
        code: "BAD_REQUEST",
        title: "Bad Request",
        detail,
        ...(parameter ? { source: { parameter } } : {}),
      },
    ],
    400
  );
}

/** Returns a `409 Conflict` JSON:API error response for URL vs. payload ID mismatches. */
export function jsonApiConflict(
  detail = "The resource identifier does not match the endpoint URL."
): NextResponse<JsonApiErrorDocument> {
  return jsonApiError(
    [
      {
        status: "409",
        code: "CONFLICT",
        title: "Conflict",
        detail,
        source: { pointer: "/data/id" },
      },
    ],
    409
  );
}

/** Returns a `415 Unsupported Media Type` JSON:API error response. */
export function jsonApiUnsupportedMediaType(): NextResponse<JsonApiErrorDocument> {
  return jsonApiError(
    [
      {
        status: "415",
        code: "UNSUPPORTED_MEDIA_TYPE",
        title: "Unsupported Media Type",
        detail: `Requests must use Content-Type: ${JSONAPI_MEDIA_TYPE}.`,
      },
    ],
    415
  );
}

/**
 * Maps Zod validation issues into HTTP `422` JSON:API errors with `source.pointer` paths.
 */
export function jsonApiFromZodError(
  error: ZodError,
  pointerPrefix = ""
): NextResponse<JsonApiErrorDocument> {
  const errors: JsonApiErrorObject[] = error.issues.map((issue) => {
    const path = issue.path.map((segment) => String(segment)).join("/");
    const pointer = path ? `${pointerPrefix}/${path}` : pointerPrefix || "/";

    return {
      status: "422",
      code: "VALIDATION_ERROR",
      title: "Invalid attribute",
      detail: issue.message,
      source: { pointer },
    };
  });

  return jsonApiError(errors, 422);
}

/**
 * Enforces `application/vnd.api+json` content negotiation and parses the JSON body.
 * Returns HTTP `415` on unsupported media type or `400` on malformed JSON.
 */
export async function parseJsonApiRequestBody(
  request: Request
): Promise<
  | { ok: true; body: unknown }
  | { ok: false; response: NextResponse<JsonApiErrorDocument> }
> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes(JSONAPI_MEDIA_TYPE)) {
    return { ok: false, response: jsonApiUnsupportedMediaType() };
  }

  try {
    const body: unknown = await request.json();
    return { ok: true, body };
  } catch {
    return {
      ok: false,
      response: jsonApiBadRequest("Request body must contain valid JSON."),
    };
  }
}
