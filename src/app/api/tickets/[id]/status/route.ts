import { NextResponse } from "next/server";

import { transitionTicketService } from "@/services/ticket-service";
import { apiErrorResponse } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { parseJsonBody, parsePathId, statusTransitionSchema } from "@/lib/validation";

type StatusRouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: StatusRouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const input = await parseJsonBody(request, statusTransitionSchema);
    const ticket = await transitionTicketService(user, parsePathId(id), input);
    return NextResponse.json({ message: "Ticket status updated successfully.", ticket });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
