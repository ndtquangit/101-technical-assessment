import { LANGUAGE } from "@/language/en";

interface RequestJsonOptions<TBody> {
  method?: "GET" | "POST";
  body?: TBody;
  signal?: AbortSignal;
}

interface ApiErrorPayload {
  code: string;
  message: string;
  details: string[];
}

const DEFAULT_METHOD = "GET";
const JSON_HEADERS = {
  "Content-Type": "application/json",
} as const;

export class ClientApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: string,
    public readonly details: string[]
  ) {
    super(message);
    this.name = "ClientApiError";
  }
}

export async function requestJson<TResponse, TBody = undefined>(
  url: string,
  options: RequestJsonOptions<TBody> = {}
): Promise<TResponse> {
  const response = await fetch(url, {
    method: options.method ?? DEFAULT_METHOD,
    headers: options.body ? JSON_HEADERS : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });

  const payload = await parseJsonResponse(response);

  if (!response.ok) {
    if (isApiErrorPayload(payload)) {
      throw new ClientApiError(
        payload.message,
        response.status,
        payload.code,
        payload.details
      );
    }

    throw new ClientApiError(
      LANGUAGE.errors.clientRequest,
      response.status,
      "CLIENT_REQUEST_ERROR",
      []
    );
  }

  return payload as TResponse;
}

function isApiErrorPayload(value: unknown): value is ApiErrorPayload {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.code === "string" &&
    typeof candidate.message === "string" &&
    Array.isArray(candidate.details)
  );
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();

  if (!text) {
    return null;
  }

  return JSON.parse(text) as unknown;
}
