import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/errors";

export async function GET() {
  try {
    const user = await requireUser();

    return NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
