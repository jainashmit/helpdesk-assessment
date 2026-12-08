import { notFound } from "next/navigation";

import TicketDetailClient from "@/components/TicketDetailClient";
import { getTicketService } from "@/services/ticket-service";
import { requireUser } from "@/lib/auth";

type TicketPageProps = { params: Promise<{ id: string }> };

export default async function TicketDetailPage({ params }: TicketPageProps) {
  const user = await requireUser();
  const { id } = await params;
  const ticket = await getTicketService(user, id);
  if (!ticket) notFound();
  return <TicketDetailClient ticketId={ticket.id} user={{ id: user.id, role: user.role }} />;
}
