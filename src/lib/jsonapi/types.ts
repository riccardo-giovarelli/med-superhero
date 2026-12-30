/** Standard media type required for all JSON:API v1.1 requests and responses. */
export const JSONAPI_MEDIA_TYPE = "application/vnd.api+json";
/** Supported JSON:API specification version. */
export const JSONAPI_VERSION = "1.1";

export interface JsonApiInfo {
  version: typeof JSONAPI_VERSION;
}

export interface JsonApiLinks {
  self?: string;
  related?: string;
}

export interface JsonApiResourceIdentifier<TType extends string = string> {
  type: TType;
  id: string;
}

export interface JsonApiRelationship<TType extends string = string> {
  data?:
    | JsonApiResourceIdentifier<TType>
    | JsonApiResourceIdentifier<TType>[]
    | null;
  links?: JsonApiLinks;
}

/** Core JSON:API v1.1 resource object. */
export interface JsonApiResource<
  TType extends string = string,
  TAttributes extends object = Record<string, unknown>,
  TRelationships extends Record<string, JsonApiRelationship> = Record<
    string,
    JsonApiRelationship
  >,
> {
  type: TType;
  id: string;
  attributes: TAttributes;
  relationships?: TRelationships;
  links?: JsonApiLinks;
}

export interface JsonApiErrorSource {
  pointer?: string;
  parameter?: string;
}

/** Standardized JSON:API v1.1 error entry. */
export interface JsonApiErrorObject {
  status: string;
  code: string;
  title: string;
  detail: string;
  source?: JsonApiErrorSource;
}

/** Top-level JSON:API v1.1 document envelope for successful responses. */
export interface JsonApiDocument<
  TData,
  TIncluded extends JsonApiResource<
    string,
    object,
    Record<string, JsonApiRelationship>
  > = JsonApiResource,
  TMeta extends object = Record<string, unknown>,
> {
  jsonapi: JsonApiInfo;
  data: TData;
  included?: TIncluded[];
  meta?: TMeta;
  links?: JsonApiLinks;
}

/** Top-level JSON:API v1.1 document envelope for error responses. */
export interface JsonApiErrorDocument {
  jsonapi: JsonApiInfo;
  errors: JsonApiErrorObject[];
}
