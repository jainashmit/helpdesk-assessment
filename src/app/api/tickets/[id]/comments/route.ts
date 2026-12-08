import { NextResponse } from "next/server";

import { addTicketCommentService, listTicketCommentsService } from "@/services/ticket-history-service";
import { apiErrorResponse } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { commentSchema, parseJsonBody, parsePathId } from "@/lib/validation";

type CommentsRouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: CommentsRouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;
    return NextResponse.json(await listTicketCommentsService(user, parsePathId(id)));
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request, { params }: CommentsRouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const input = await parseJsonBody(request, commentSchema);
    const comment = await addTicketCommentService(user, parsePathId(id), input);
    return NextResponse.json({ message: "Comment added successfully.", comment }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
