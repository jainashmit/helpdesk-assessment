import { Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import type { DbTransaction } from "@/data/ticket-repository";

export function findCategoryById(id: string, transaction?: DbTransaction) {
  return (transaction ?? db).category.findUnique({ where: { id } });
}

export function findCategories() {
  return db.category.findMany({ orderBy: { name: "asc" } });
}

export function createCategory(data: Prisma.CategoryUncheckedCreateInput) {
  return db.category.create({ data });
}

export function updateCategoryById(
  id: string,
  data: Prisma.CategoryUncheckedUpdateInput,
) {
  return db.category.update({ where: { id }, data });
}
