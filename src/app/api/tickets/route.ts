import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { createTicketService, listTicketsService } from "@/services/ticket-service";
import { apiErrorResponse } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { createTicketSchema, parseJsonBody, parseQuery, ticketListQuerySchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseJsonBody(request, createTicketSchema);
    const ticket = await createTicketService(user, input);
    return NextResponse.json(ticket, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const query = parseQuery(request.nextUrl.searchParams, ticketListQuerySchema);
    const result = await listTicketsService(user, query);
    return NextResponse.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
