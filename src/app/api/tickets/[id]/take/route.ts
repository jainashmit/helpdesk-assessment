import { NextResponse } from "next/server";

import { takeTicketService } from "@/services/ticket-service";
import { apiErrorResponse } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { parsePathId } from "@/lib/validation";

type TakeRouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: TakeRouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const ticket = await takeTicketService(user, parsePathId(id));
    return NextResponse.json({ message: "Ticket taken successfully.", ticket });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
