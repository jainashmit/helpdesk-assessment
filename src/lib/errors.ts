import { NextResponse } from "next/server";

export type ApiErrorDetails = Record<string, unknown>;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: ApiErrorDetails,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function unauthenticatedError() {
  return new ApiError(
    401,
    "UNAUTHENTICATED",
    "Authentication is required.",
  );
}

export function forbiddenError(
  message = "You are not allowed to perform this action.",
) {
  return new ApiError(403, "FORBIDDEN", message);
}

export function notFoundError(message = "The requested resource was not found.") {
  return new ApiError(404, "NOT_FOUND", message);
}

export function conflictError(message: string, details?: ApiErrorDetails) {
  return new ApiError(409, "CONFLICT", message, details);
}

export function validationError(details: ApiErrorDetails) {
  const issues = details.issues;
  const firstIssue = Array.isArray(issues) ? issues[0] : undefined;
  const message =
    firstIssue && typeof firstIssue === "object" && "message" in firstIssue
      ? String(firstIssue.message)
      : "Please correct the highlighted request fields.";

  return new ApiError(400, "VALIDATION_ERROR", message, details);
}

export function apiErrorResponse(error: unknown) {
  if (error instanceof ApiError) {
    const body: {
      error: {
        code: string;
        message: string;
        details?: ApiErrorDetails;
      };
    } = {
      error: {
        code: error.code,
        message: error.message,
      },
    };

    if (error.details) {
      body.error.details = error.details;
    }

    return NextResponse.json(body, { status: error.status });
  }

  console.error(error);

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    },
    { status: 500 },
  );
}
