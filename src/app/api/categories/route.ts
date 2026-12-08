import { NextResponse } from "next/server";

import {
  createCategoryService,
  listCategoriesService,
  updateCategoryService,
} from "@/services/category-service";
import { requireUser } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/errors";
import {
  createCategorySchema,
  parseJsonBody,
  updateCategorySchema,
} from "@/lib/validation";

export async function GET() {
  try {
    await requireUser();
    return NextResponse.json(await listCategoriesService());
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseJsonBody(request, createCategorySchema);
    return NextResponse.json(await createCategoryService(user, input), { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseJsonBody(request, updateCategorySchema);
    return NextResponse.json(await updateCategoryService(user, input));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
