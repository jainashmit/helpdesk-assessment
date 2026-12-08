import Link from "next/link";

import { EmptyState } from "@/components/StatePanel";
import { FlagBadge, PriorityBadge, StatusBadge } from "@/components/StatusBadge";
import type { TicketListResponse } from "@/lib/types";

function sortHref(current: URLSearchParams, field: string) {
  const next = new URLSearchParams(current);
  const direction = current.get("sort") === field && current.get("sortDir") === "asc" ? "desc" : "asc";
  next.set("sort", field);
  next.set("sortDir", direction);
  next.set("page", "1");
  return `/tickets?${next.toString()}`;
}

function PageLink({ href, children, disabled }: { href: string; children: React.ReactNode; disabled?: boolean }) {
  return disabled ? <span className="rounded-md border border-border px-3 py-2 text-sm text-muted opacity-50">{children}</span> : <Link className="rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-background" href={href}>{children}</Link>;
}

export default function TicketTable({ result, searchParams }: { result: TicketListResponse; searchParams: URLSearchParams }) {
  const previous = new URLSearchParams(searchParams);
  previous.set("page", String(Math.max(result.page - 1, 1)));
  const next = new URLSearchParams(searchParams);
  next.set("page", String(Math.min(result.page + 1, result.totalPages || 1)));

  if (result.data.length === 0) return <EmptyState title="No tickets found" description="Try changing the filters or create a new ticket." />;

  const columns: Array<[string, string]> = [["Ticket", "ticketNumber"], ["Status", "status"], ["Priority", "priority"], ["Category", "category"], ["Assignee", "assignee"], ["Due", "dueDate"], ["Action", "action"]];
  return <div className="overflow-hidden rounded-md border border-border bg-surface"><div className="overflow-x-auto"><table className="min-w-[980px] w-full text-left text-sm"><thead className="border-b border-border bg-background text-xs uppercase tracking-wide text-muted"><tr>{columns.map(([label, field]) => <th className="px-4 py-3 font-semibold" key={field}>{["category", "assignee", "action"].includes(field) ? label : <Link className="hover:text-foreground" href={sortHref(searchParams, field === "ticketNumber" ? "createdAt" : field)}>{label}</Link>}</th>)}</tr></thead><tbody className="divide-y divide-border">{result.data.map((ticket) => <tr className="align-top hover:bg-background/70" key={ticket.id}><td className="px-4 py-4"><Link className="font-medium text-accent hover:underline" href={`/tickets/${ticket.id}`}>{ticket.ticketNumber}</Link><p className="mt-1 max-w-xs text-foreground">{ticket.title}</p>{ticket.isEscalated ? <div className="mt-2"><FlagBadge>Escalated</FlagBadge></div> : null}</td><td className="px-4 py-4"><StatusBadge status={ticket.status} /></td><td className="px-4 py-4"><PriorityBadge priority={ticket.priority} /></td><td className="px-4 py-4 text-muted">{ticket.category.name}</td><td className="px-4 py-4 text-muted">{ticket.assignedTo?.name ?? "Unassigned"}</td><td className="px-4 py-4"><p className={ticket.isOverdue ? "font-medium text-danger" : "text-muted"}>{new Date(ticket.dueDate).toLocaleDateString()}</p>{ticket.isOverdue ? <div className="mt-1"><FlagBadge tone="warning">Overdue</FlagBadge></div> : null}</td><td className="px-4 py-4"><Link className="inline-flex rounded-md bg-accent px-3 py-2 text-xs font-semibold text-white hover:opacity-90" href={`/tickets/${ticket.id}`}>View details</Link></td></tr>)}</tbody></table></div><div className="flex flex-col gap-3 border-t border-border px-4 py-3 text-sm text-muted sm:flex-row sm:items-center sm:justify-between"><span>Showing {(result.page - 1) * result.pageSize + 1}–{Math.min(result.page * result.pageSize, result.total)} of {result.total}</span><div className="flex gap-2"><PageLink disabled={result.page <= 1} href={`/tickets?${previous.toString()}`}>Previous</PageLink><span className="px-2 py-2">Page {result.page} of {Math.max(result.totalPages, 1)}</span><PageLink disabled={result.page >= result.totalPages} href={`/tickets?${next.toString()}`}>Next</PageLink></div></div></div>;
}
