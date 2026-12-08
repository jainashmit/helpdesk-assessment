import { Prisma, type UserRole } from "@prisma/client";

import { db } from "@/lib/db";
import type { DbTransaction } from "@/data/ticket-repository";

export function findUserById(id: string, transaction?: DbTransaction) {
  return (transaction ?? db).user.findUnique({ where: { id } });
}

export function findUsers(role?: UserRole) {
  return db.user.findMany({
    where: role ? { role } : undefined,
    orderBy: [{ name: "asc" }, { email: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });
}

export function updateUserById(id: string, data: Prisma.UserUncheckedUpdateInput) {
  return db.user.update({
    where: { id },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}
