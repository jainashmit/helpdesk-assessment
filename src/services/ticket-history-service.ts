import { UserRole, type User } from "@prisma/client";
import type { z } from "zod";

import { createComment, findComments } from "@/data/comment-repository";
import { findActivities } from "@/data/activity-repository";
import { createTicketActivity, findTicketById, runInTransaction } from "@/data/ticket-repository";
import { forbiddenError, notFoundError } from "@/lib/errors";
import { canViewTicket } from "@/lib/permissions";
import { commentSchema } from "@/lib/validation";

type CommentInput = z.infer<typeof commentSchema>;

async function getVisibleTicket(user: User, id: string) {
  const ticket = await findTicketById(id);
  if (!ticket || !canViewTicket(user, ticket)) {
    throw notFoundError("Ticket not found.");
  }
  return ticket;
}

export async function addTicketCommentService(user: User, id: string, input: CommentInput) {
  await getVisibleTicket(user, id);

  if (input.isInternal && user.role === UserRole.EMPLOYEE) {
    throw forbiddenError("Employees cannot create internal notes.");
  }

  const comment = await runInTransaction(async (transaction) => {
    const created = await createComment(transaction, {
      ticketId: id,
      authorId: user.id,
      body: input.body,
      isInternal: input.isInternal,
    });

    await createTicketActivity(transaction, {
      ticketId: id,
      actorId: user.id,
      action: input.isInternal ? "INTERNAL_COMMENT_ADDED" : "COMMENT_ADDED",
      comment: input.isInternal ? "Internal note added." : input.body,
    });

    return created;
  });

  return comment;
}

export async function listTicketCommentsService(user: User, id: string) {
  await getVisibleTicket(user, id);
  const includeInternal = user.role !== UserRole.EMPLOYEE;
  return findComments(id, includeInternal);
}

export async function listTicketActivityService(user: User, id: string) {
  await getVisibleTicket(user, id);
  return findActivities(id);
}
