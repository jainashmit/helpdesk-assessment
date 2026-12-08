import { NextResponse } from "next/server";

import { listTicketActivityService } from "@/services/ticket-history-service";
import { apiErrorResponse } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { parsePathId } from "@/lib/validation";

type ActivityRouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: ActivityRouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;
    return NextResponse.json(await listTicketActivityService(user, parsePathId(id)));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
