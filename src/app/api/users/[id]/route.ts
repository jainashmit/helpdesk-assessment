import { NextResponse } from "next/server";

import { updateUserService } from "@/services/user-service";
import { requireUser } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/errors";
import { parseJsonBody, parsePathId, updateUserSchema } from "@/lib/validation";

type UserRouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: UserRouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const input = await parseJsonBody(request, updateUserSchema);
    return NextResponse.json(await updateUserService(user, parsePathId(id), input));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
