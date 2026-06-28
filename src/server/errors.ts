export const ERROR_CODES = {
  CONFIGURATION: "CONFIGURATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  UPSTREAM: "UPSTREAM_ERROR",
  VALIDATION: "VALIDATION_ERROR",
  UNKNOWN: "UNKNOWN_ERROR",
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly statusCode: number,
    public readonly details: string[] = []
  ) {
    super(message);
    this.name = "AppError";
  }
}

export class UpstreamApiError extends AppError {
  constructor(message: string, statusCode: number, details: string[] = []) {
    super(ERROR_CODES.UPSTREAM, message, statusCode, details);
    this.name = "UpstreamApiError";
  }
}
