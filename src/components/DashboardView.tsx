import Link from "next/link";

import PageHeader from "@/components/PageHeader";
import { EmptyState } from "@/components/StatePanel";
import { FlagBadge, PriorityBadge, StatusBadge } from "@/components/StatusBadge";
import type { DashboardMetrics, TicketPriorityValue } from "@/lib/types";
import type { TicketStatusValue } from "@/lib/workflow";

const statusColors: Record<TicketStatusValue, string> = { NEW: "bg-accent", OPEN: "bg-success", IN_PROGRESS: "bg-warning", ON_HOLD: "bg-danger", RESOLVED: "bg-foreground", CLOSED: "bg-muted" };
const priorityColors: Record<TicketPriorityValue, string> = { LOW: "bg-muted", MEDIUM: "bg-warning", HIGH: "bg-danger", CRITICAL: "bg-danger" };

function MetricCard({ label, value, detail }: { label: string; value: string | number; detail?: string }) {
  return <div className="rounded-md border border-border bg-surface p-4 shadow-sm"><p className="text-sm text-muted">{label}</p><p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">{value}</p>{detail ? <p className="mt-1 text-xs text-muted">{detail}</p> : null}</div>;
}

function BarList<T extends string>({ values, colors }: { values: Record<T, number>; colors: Record<T, string> }) {
  const entries = Object.entries(values) as Array<[T, number]>;
  const max = Math.max(...entries.map(([, value]) => value), 1);
  return <div className="space-y-3">{entries.map(([key, value]) => <div key={key}><div className="mb-1 flex justify-between text-xs"><span className="text-muted">{key.replaceAll("_", " ")}</span><span className="font-medium text-foreground">{value}</span></div><div className="h-2 rounded-full bg-background"><div className={`h-2 rounded-full ${colors[key]}`} style={{ width: `${Math.max((value / max) * 100, value ? 6 : 0)}%` }} /></div></div>)}</div>;
}

export default function DashboardView({ metrics }: { metrics: DashboardMetrics }) {
  return <div><PageHeader eyebrow="Overview" title="Dashboard" description="A quick view of the tickets in your helpdesk workspace." action={<Link className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90" href="/tickets/new">Create ticket</Link>} />
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><MetricCard label="Total tickets" value={metrics.totalTickets} /><MetricCard label="Overdue" value={metrics.overdueCount} detail="Open work past its due date" /><MetricCard label="Unassigned" value={metrics.unassignedCount} /><MetricCard label="Assigned to me" value={metrics.assignedToMe} detail="Agent metric" /><MetricCard label="Escalated" value={metrics.escalatedCount} /><MetricCard label="Average resolution" value={metrics.averageResolutionHours === null ? "—" : `${metrics.averageResolutionHours}h`} detail="Resolved and closed tickets" /></section>
    <section className="mt-6 grid gap-6 lg:grid-cols-2"><div className="rounded-md border border-border bg-surface p-5"><h2 className="mb-5 text-base font-semibold text-foreground">Tickets by status</h2><BarList values={metrics.countsByStatus} colors={statusColors} /></div><div className="rounded-md border border-border bg-surface p-5"><h2 className="mb-5 text-base font-semibold text-foreground">Tickets by priority</h2><BarList values={metrics.countsByPriority} colors={priorityColors} /></div></section>
    <section className="mt-6 rounded-md border border-border bg-surface p-5"><div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-base font-semibold text-foreground">Most overdue</h2><p className="mt-1 text-sm text-muted">The five open tickets furthest past their due date.</p></div><Link className="text-sm font-medium text-accent hover:underline" href="/tickets">View all tickets</Link></div>{metrics.mostOverdueTickets.length === 0 ? <EmptyState title="No overdue tickets" description="Everything visible to you is within its due date." /> : <div className="divide-y divide-border">{metrics.mostOverdueTickets.map((ticket) => <Link className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between" href={`/tickets/${ticket.id}`} key={ticket.id}><div><p className="text-sm font-medium text-foreground">{ticket.ticketNumber} · {ticket.title}</p><p className="mt-1 text-xs text-muted">Due {new Date(ticket.dueDate).toLocaleString()}</p></div><div className="flex items-center gap-2"><StatusBadge status={ticket.status} /><PriorityBadge priority={ticket.priority} />{ticket.isEscalated ? <FlagBadge>Escalated</FlagBadge> : null}</div></Link>)}</div>}</section>
  </div>;
}
