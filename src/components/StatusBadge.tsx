import type { TicketPriorityValue } from "@/lib/types";
import type { TicketStatusValue } from "@/lib/workflow";

const statusStyles: Record<TicketStatusValue, string> = {
  NEW: "border-accent/25 bg-accent/10 text-accent",
  OPEN: "border-success/25 bg-success/10 text-success",
  IN_PROGRESS: "border-warning/25 bg-warning/10 text-warning",
  ON_HOLD: "border-danger/25 bg-danger/10 text-danger",
  RESOLVED: "border-foreground/20 bg-foreground/10 text-foreground",
  CLOSED: "border-border bg-background text-muted",
};

const priorityStyles: Record<TicketPriorityValue, string> = {
  LOW: "bg-background text-muted",
  MEDIUM: "bg-warning/10 text-warning",
  HIGH: "bg-danger/10 text-danger",
  CRITICAL: "bg-danger/10 text-danger",
};

export function StatusBadge({ status }: { status: TicketStatusValue }) {
  return <span className={`inline-flex rounded-full border px-2 py-1 text-xs font-medium ${statusStyles[status]}`}>{status.replaceAll("_", " ")}</span>;
}

export function PriorityBadge({ priority }: { priority: TicketPriorityValue }) {
  return <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${priorityStyles[priority]}`}>{priority}</span>;
}

export function FlagBadge({ children, tone = "danger" }: { children: React.ReactNode; tone?: "danger" | "warning" }) {
  return <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${tone === "danger" ? "bg-danger/10 text-danger" : "bg-warning/10 text-warning"}`}>{children}</span>;
}
