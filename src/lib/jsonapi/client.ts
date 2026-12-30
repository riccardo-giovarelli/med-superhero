import {
  JSONAPI_MEDIA_TYPE,
  type JsonApiErrorDocument,
  type JsonApiErrorObject,
} from "./types";

/** Error raised by {@link jsonApiRequest} containing parsed JSON:API error objects. */
export class JsonApiClientError extends Error {
  readonly status: number;
  readonly errors: JsonApiErrorObject[];

  constructor(status: number, errors: JsonApiErrorObject[]) {
    const message =
      errors[0]?.detail ??
      errors[0]?.title ??
      `Request failed with status ${status}`;
    super(message);
    this.name = "JsonApiClientError";
    this.status = status;
    this.errors = errors;
  }

  /** Returns the first validation error matching `/data/attributes/<attributeName>`. */
  getFieldError(attributeName: string): JsonApiErrorObject | undefined {
    const pointer = `/data/attributes/${attributeName}`;
    return this.errors.find((error) => error.source?.pointer === pointer);
  }
}

export interface JsonApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

/**
 * Typed `fetch` wrapper for JSON:API v1.1 endpoints.
 * Sets `Accept` / `Content-Type` headers, handles `204 No Content`, and throws {@link JsonApiClientError} on HTTP errors.
 */
export async function jsonApiRequest<TResponse>(
  url: string,
  options: JsonApiRequestOptions = {}
): Promise<TResponse> {
  const { body, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);
  headers.set("Accept", JSONAPI_MEDIA_TYPE);

  if (body !== undefined) {
    headers.set("Content-Type", JSONAPI_MEDIA_TYPE);
  }

  const response = await fetch(url, {
    ...rest,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (response.status === 204) {
    return undefined as TResponse;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson =
    contentType.toLowerCase().includes(JSONAPI_MEDIA_TYPE) ||
    contentType.toLowerCase().includes("application/json");

  if (!response.ok) {
    if (isJson) {
      try {
        const errorDoc = (await response.json()) as Partial<JsonApiErrorDocument>;
        if (Array.isArray(errorDoc.errors) && errorDoc.errors.length > 0) {
          throw new JsonApiClientError(response.status, errorDoc.errors);
        }
      } catch (error) {
        if (error instanceof JsonApiClientError) {
          throw error;
        }
      }
    }

    throw new JsonApiClientError(response.status, [
      {
        status: String(response.status),
        code: "HTTP_ERROR",
        title: response.statusText || "Request Error",
        detail: `Request failed with status ${response.status}.`,
      },
    ]);
  }

  if (!isJson) {
    throw new JsonApiClientError(response.status, [
      {
        status: String(response.status),
        code: "INVALID_RESPONSE",
        title: "Invalid Response",
        detail: "The server returned an unexpected response format.",
      },
    ]);
  }

  return (await response.json()) as TResponse;
}
