import { UserRole, type User } from "@prisma/client";
import type { z } from "zod";

import { findUserById, findUsers, updateUserById } from "@/data/user-repository";
import { forbiddenError, notFoundError } from "@/lib/errors";
import { updateUserSchema, usersQuerySchema } from "@/lib/validation";

type UsersQuery = z.infer<typeof usersQuerySchema>;
type UpdateUserInput = z.infer<typeof updateUserSchema>;

function assertCanListUsers(user: User) {
  if (user.role !== UserRole.ADMIN && user.role !== UserRole.MANAGER) {
    throw forbiddenError("Only managers and administrators can view users.");
  }
}

function assertAdmin(user: User) {
  if (user.role !== UserRole.ADMIN) {
    throw forbiddenError("Only administrators can manage users.");
  }
}

export function listUsersService(user: User, query: UsersQuery) {
  assertCanListUsers(user);
  return findUsers(query.role as UserRole | undefined);
}

export async function updateUserService(user: User, id: string, input: UpdateUserInput) {
  assertAdmin(user);

  const existing = await findUserById(id);
  if (!existing) {
    throw notFoundError("User not found.");
  }

  return updateUserById(id, {
    ...(input.role ? { role: input.role as UserRole } : {}),
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
  });
}
