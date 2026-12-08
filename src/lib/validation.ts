import { z } from "zod";

import { validationError } from "@/lib/errors";
import {
  assignTicketSchema,
  commentSchema,
  createCategorySchema,
  createTicketSchema,
  escalationSchema,
  idSchema,
  statusTransitionSchema,
  ticketListQuerySchema,
  updateCategorySchema,
  updateTicketSchema,
  updateUserSchema,
  usersQuerySchema,
} from "@/lib/schemas";

export {
  assignTicketSchema,
  commentSchema,
  createCategorySchema,
  createTicketSchema,
  escalationSchema,
  statusTransitionSchema,
  ticketListQuerySchema,
  updateCategorySchema,
  updateTicketSchema,
  updateUserSchema,
  usersQuerySchema,
};

export const ticketIdSchema = z.object({ id: idSchema });

function issuesToDetails(error: z.ZodError) {
  return {
    issues: error.issues.map((issue) => ({
      code: issue.code,
      message: issue.message,
      path: issue.path,
    })),
  };
}

export async function parseJsonBody<T>(request: Request, schema: z.ZodType<T>) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw validationError({
      issues: [{ code: "invalid_json", message: "Request body must be valid JSON.", path: [] }],
    });
  }

  const result = schema.safeParse(body);
  if (!result.success) throw validationError(issuesToDetails(result.error));
  return result.data;
}

export function parseQuery<T>(searchParams: URLSearchParams, schema: z.ZodType<T>) {
  const input = Object.fromEntries(searchParams.entries());
  for (const [key, value] of Object.entries(input)) {
    if (value.trim() === "") delete input[key];
  }

  const result = schema.safeParse(input);
  if (!result.success) throw validationError(issuesToDetails(result.error));
  return result.data;
}

export function parsePathId(value: string) {
  const result = idSchema.safeParse(value);
  if (!result.success) throw validationError(issuesToDetails(result.error));
  return result.data;
}
