import { NextResponse } from "next/server";

import { escalateTicketService } from "@/services/ticket-service";
import { apiErrorResponse } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { escalationSchema, parseJsonBody, parsePathId } from "@/lib/validation";

type EscalateRouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: EscalateRouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const input = await parseJsonBody(request, escalationSchema);
    const ticket = await escalateTicketService(user, parsePathId(id), input);
    return NextResponse.json({
      message: input.clear ? "Ticket escalation cleared." : "Ticket escalated successfully.",
      ticket,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
