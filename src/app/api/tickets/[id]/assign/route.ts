import { NextResponse } from "next/server";

import { assignTicketService } from "@/services/ticket-service";
import { apiErrorResponse } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { assignTicketSchema, parseJsonBody, parsePathId } from "@/lib/validation";

type AssignRouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: AssignRouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const input = await parseJsonBody(request, assignTicketSchema);
    const ticket = await assignTicketService(user, parsePathId(id), input);
    return NextResponse.json(ticket);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
