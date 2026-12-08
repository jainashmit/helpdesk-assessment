import { NextResponse } from "next/server";

import { getDashboardService } from "@/services/dashboard";
import { requireUser } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/errors";

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json(await getDashboardService(user));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
