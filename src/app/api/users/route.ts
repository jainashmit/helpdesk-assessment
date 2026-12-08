import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { listUsersService } from "@/services/user-service";
import { requireUser } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/errors";
import { parseQuery, usersQuerySchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const query = parseQuery(request.nextUrl.searchParams, usersQuerySchema);
    return NextResponse.json(await listUsersService(user, query));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
