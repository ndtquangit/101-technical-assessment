import { z } from "zod";

import { CONTENT_TYPES, HTTP_HEADERS, HTTP_STATUS } from "@/config/constants";
import { LANGUAGE } from "@/language/en";
import { UpstreamApiError } from "@/server/errors";

type HttpMethod = "GET" | "POST";
type HeaderMap = Record<string, string>;

interface UpstreamRequestOptions<TResponse> {
  baseUrl: string;
  path: string;
  method: HttpMethod;
  headers?: HeaderMap;
  query?: URLSearchParams;
  body?: BodyInit;
  schema: z.ZodType<TResponse>;
}

const EMPTY_RESPONSE_BODY = "";
const UPSTREAM_ERROR_PREVIEW_LENGTH = 240;

export async function requestUpstream<TResponse>({
  baseUrl,
  path,
  method,
  headers,
  query,
  body,
  schema,
}: UpstreamRequestOptions<TResponse>): Promise<TResponse> {
  const url = new URL(path, baseUrl);

  query?.forEach((value, key) => {
    if (value) {
      url.searchParams.set(key, value);
    }
  });

  const response = await fetch(url, {
    method,
    headers,
    body,
    cache: "no-store",
  });

  const responseText = await response.text();
  const responseBody = parseUpstreamBody(responseText);

  if (!response.ok) {
    throw new UpstreamApiError(
      LANGUAGE.errors.upstreamRejected,
      response.status,
      [createUpstreamErrorPreview(responseText)]
    );
  }

  const parsed = schema.safeParse(responseBody);

  if (!parsed.success) {
    throw new UpstreamApiError(
      LANGUAGE.errors.upstreamUnexpected,
      HTTP_STATUS.BAD_GATEWAY,
      parsed.error.issues.map((issue) => issue.path.join("."))
    );
  }

  return parsed.data;
}

export function createBearerHeaders(
  accessToken: string,
  additionalHeaders: HeaderMap = {}
): HeaderMap {
  return {
    [HTTP_HEADERS.AUTHORIZATION]: `Bearer ${accessToken}`,
    ...additionalHeaders,
  };
}

export function createJsonHeaders(additionalHeaders: HeaderMap = {}): HeaderMap {
  return {
    [HTTP_HEADERS.CONTENT_TYPE]: CONTENT_TYPES.JSON,
    ...additionalHeaders,
  };
}

function parseUpstreamBody(responseText: string): unknown {
  if (responseText === EMPTY_RESPONSE_BODY) {
    return null;
  }

  try {
    return JSON.parse(responseText) as unknown;
  } catch {
    return responseText;
  }
}

function createUpstreamErrorPreview(responseText: string): string {
  if (!responseText) {
    return LANGUAGE.errors.generic;
  }

  return responseText.slice(0, UPSTREAM_ERROR_PREVIEW_LENGTH);
}
