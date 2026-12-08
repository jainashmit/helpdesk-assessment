import Link from "next/link";

import PageHeader from "@/components/PageHeader";
import TicketFilters from "@/components/TicketFilters";
import TicketTable from "@/components/TicketTable";
import { listCategoriesService } from "@/services/category-service";
import { listTicketsService } from "@/services/ticket-service";
import { listUsersService } from "@/services/user-service";
import { requireUser } from "@/lib/auth";
import { parseQuery, ticketListQuerySchema } from "@/lib/validation";
import type { UserRecord } from "@/lib/types";

type TicketsPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function toUrlSearchParams(input: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) if (typeof value === "string") params.set(key, value);
  return params;
}

export default async function TicketsPage({ searchParams }: TicketsPageProps) {
  const user = await requireUser();
  const rawParams = toUrlSearchParams(await searchParams);
  const query = parseQuery(rawParams, ticketListQuerySchema);
  const [result, categories, users] = await Promise.all([
    listTicketsService(user, query),
    listCategoriesService(),
    user.role === "ADMIN" || user.role === "MANAGER" ? listUsersService(user, {}) : Promise.resolve([] as UserRecord[]),
  ]);
  const assigneeOptions = users.length > 0 ? users : user.role === "AGENT" ? [{ id: user.id, name: user.name, email: user.email }] : [];
  const activeCategories = categories.filter((category) => category.isActive);
  return <div><PageHeader eyebrow="Work queue" title="Tickets" description="Search, filter, and open the tickets visible to your role." action={<Link className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90" href="/tickets/new">New ticket</Link>} /><div className="space-y-5"><TicketFilters query={query} categories={activeCategories} users={assigneeOptions} /><TicketTable result={JSON.parse(JSON.stringify(result))} searchParams={rawParams} /></div></div>;
}
