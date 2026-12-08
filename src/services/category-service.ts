import { Prisma, UserRole, type User } from "@prisma/client";
import type { z } from "zod";

import {
  createCategory,
  findCategories,
  findCategoryById,
  updateCategoryById,
} from "@/data/category-repository";
import { conflictError, forbiddenError, notFoundError } from "@/lib/errors";
import { createCategorySchema, updateCategorySchema } from "@/lib/validation";

type CreateCategoryInput = z.infer<typeof createCategorySchema>;
type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

function assertAdmin(user: User) {
  if (user.role !== UserRole.ADMIN) {
    throw forbiddenError("Only administrators can manage categories.");
  }
}

export function listCategoriesService() {
  return findCategories();
}

export async function createCategoryService(user: User, input: CreateCategoryInput) {
  assertAdmin(user);

  try {
    return await createCategory({ name: input.name, isActive: input.isActive });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw conflictError("A category with that name already exists.");
    }
    throw error;
  }
}

export async function updateCategoryService(user: User, input: UpdateCategoryInput) {
  assertAdmin(user);

  const category = await findCategoryById(input.id);
  if (!category) {
    throw notFoundError("Category not found.");
  }

  const data: Prisma.CategoryUncheckedUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.isActive !== undefined) data.isActive = input.isActive;

  try {
    return await updateCategoryById(input.id, data);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw conflictError("A category with that name already exists.");
    }
    throw error;
  }
}
