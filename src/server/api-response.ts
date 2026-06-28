import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { HTTP_STATUS } from "@/config/constants";
import { LANGUAGE } from "@/language/en";
import { ERROR_CODES, AppError } from "@/server/errors";

export interface ApiErrorBody {
  code: string;
  message: string;
  details: string[];
}

const DEFAULT_ERROR_STATUS = HTTP_STATUS.INTERNAL_SERVER_ERROR;

export function createValidationErrorResponse(error: ZodError): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    {
      code: ERROR_CODES.VALIDATION,
      message: LANGUAGE.errors.validation,
      details: error.issues.map((issue) => {
        const path = issue.path.join(".");
        return path ? `${path}: ${issue.message}` : issue.message;
      }),
    },
    { status: HTTP_STATUS.BAD_REQUEST }
  );
}

export function createErrorResponse(error: unknown): NextResponse<ApiErrorBody> {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        code: error.code,
        message: error.message,
        details: error.details,
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    return createValidationErrorResponse(error);
  }

  return NextResponse.json(
    {
      code: ERROR_CODES.UNKNOWN,
      message: LANGUAGE.errors.generic,
      details: [],
    },
    { status: DEFAULT_ERROR_STATUS }
  );
}
