import { z } from "zod";

import { validationError } from "@/lib/errors";

const id = z.string().trim().min(1, "An ID is required.").max(100);

export const ticketIdSchema = z.object({ id });

export const createTicketSchema = z
  .object({
    title: z
      .string("Title is required.")
      .trim()
      .min(5, "Title must be at least 5 characters long.")
      .max(150, "Title must be 150 characters or fewer."),
    description: z
      .string("Description is required.")
      .trim()
      .min(10, "Description must be at least 10 characters long.")
      .max(5000, "Description must be 5000 characters or fewer."),
    categoryId: id,
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  })
  .strict();

export const updateTicketSchema = z
  .object({
    title: z
      .string("Title must be text.")
      .trim()
      .min(5, "Title must be at least 5 characters long.")
      .max(150, "Title must be 150 characters or fewer.")
      .optional(),
    description: z
      .string("Description must be text.")
      .trim()
      .min(10, "Description must be at least 10 characters long.")
      .max(5000, "Description must be 5000 characters or fewer.")
      .optional(),
    categoryId: id.optional(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one editable field is required.",
  });

export const assignTicketSchema = z
  .object({
    assigneeId: id.nullable(),
  })
  .strict();

export const statusTransitionSchema = z
  .object({
    toStatus: z.enum(["NEW", "OPEN", "IN_PROGRESS", "ON_HOLD", "RESOLVED", "CLOSED"]),
    resolutionSummary: z
      .string()
      .trim()
      .min(10, "Resolution summary must be at least 10 characters long.")
      .max(5000, "Resolution summary must be 5000 characters or fewer.")
      .optional(),
    comment: z.string().trim().min(1, "Comment cannot be empty.").max(2000, "Comment must be 2000 characters or fewer.").optional(),
  })
  .strict();

export const commentSchema = z
  .object({
    body: z.string().trim().min(1, "Comment cannot be empty.").max(2000, "Comment must be 2000 characters or fewer."),
    isInternal: z.boolean().default(false),
  })
  .strict();

export const escalationSchema = z
  .object({
    reason: z.string().trim().min(3, "Escalation reason must be at least 3 characters long.").max(2000).optional(),
    clear: z.boolean().default(false),
  })
  .strict()
  .refine((value) => value.clear || value.reason !== undefined, {
    message: "An escalation reason is required unless you are clearing the escalation.",
    path: ["reason"],
  });

export const ticketListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(20),
    sortBy: z
      .enum(["createdAt", "updatedAt", "priority", "dueDate", "status"])
      .optional(),
    sortDir: z.enum(["asc", "desc"]).default("desc"),
    sort: z
      .enum(["createdAt", "updatedAt", "priority", "dueDate", "status"])
      .optional(),
    search: z.string().trim().max(150).optional(),
    status: z.enum(["NEW", "OPEN", "IN_PROGRESS", "ON_HOLD", "RESOLVED", "CLOSED"]).optional(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
    categoryId: id.optional(),
    assignedToId: z.string().trim().min(1).max(100).optional(),
    overdue: z.preprocess(
      (value) =>
        value === undefined
          ? false
          : value === "true"
            ? true
            : value === "false"
              ? false
              : value,
      z.boolean(),
    ),
  })
  .strict();

export const createCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    isActive: z.boolean().optional().default(true),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    id,
    name: z.string().trim().min(2).max(100).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => value.name !== undefined || value.isActive !== undefined, {
    message: "Name or isActive is required.",
  });

export const usersQuerySchema = z
  .object({
    role: z.enum(["ADMIN", "AGENT", "EMPLOYEE", "MANAGER"]).optional(),
  })
  .strict();

export const updateUserSchema = z
  .object({
    role: z.enum(["ADMIN", "AGENT", "EMPLOYEE", "MANAGER"]).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => value.role !== undefined || value.isActive !== undefined, {
    message: "Role or isActive is required.",
  });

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
  if (!result.success) {
    throw validationError(issuesToDetails(result.error));
  }

  return result.data;
}

export function parseQuery<T>(searchParams: URLSearchParams, schema: z.ZodType<T>) {
  const result = schema.safeParse(Object.fromEntries(searchParams.entries()));

  if (!result.success) {
    throw validationError(issuesToDetails(result.error));
  }

  return result.data;
}

export function parsePathId(value: string) {
  const result = id.safeParse(value);

  if (!result.success) {
    throw validationError(issuesToDetails(result.error));
  }

  return result.data;
}
