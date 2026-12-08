import { NextResponse } from "next/server";

import { getTicketService, updateTicketService } from "@/services/ticket-service";
import { apiErrorResponse } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { parseJsonBody, parsePathId, updateTicketSchema } from "@/lib/validation";

type TicketRouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: TicketRouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const ticket = await getTicketService(user, parsePathId(id));
    return NextResponse.json(ticket);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: TicketRouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const input = await parseJsonBody(request, updateTicketSchema);
    const ticket = await updateTicketService(user, parsePathId(id), input);
    return NextResponse.json(ticket);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
