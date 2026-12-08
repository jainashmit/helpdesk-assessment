"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { apiRequest, ClientApiError } from "@/lib/client-api";
import { EmptyState, ErrorState, LoadingRows } from "@/components/StatePanel";
import { FlagBadge, PriorityBadge, StatusBadge } from "@/components/StatusBadge";
import type { ActivityRecord, CommentRecord, TicketRecord, UserRecord } from "@/lib/types";
import { STATUS_TRANSITIONS, getStatusTransition, type TicketStatusValue, type UserRoleValue } from "@/lib/workflow";

type Props = { ticketId: string; user: { id: string; role: UserRoleValue } };

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, { weekday: "short", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function activityLabel(action: string) {
  const labels: Record<string, string> = { CREATED: "Ticket created", STATUS_CHANGED: "Status changed", ASSIGNED: "Ticket assigned", UNASSIGNED: "Ticket unassigned", TAKEN: "Ticket taken by agent", COMMENT_ADDED: "Comment added", INTERNAL_COMMENT_ADDED: "Internal note added", ESCALATED: "Ticket escalated", ESCALATION_CLEARED: "Escalation cleared" };
  return labels[action] ?? action.replaceAll("_", " ");
}

export default function TicketDetailClient({ ticketId, user }: Props) {
  const [ticket, setTicket] = useState<TicketRecord | null>(null);
  const [comments, setComments] = useState<CommentRecord[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [agents, setAgents] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [resolutionSummary, setResolutionSummary] = useState("");
  const [reopenComment, setReopenComment] = useState("");
  const [escalationReason, setEscalationReason] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [isInternal, setIsInternal] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [nextTicket, nextComments, nextActivities] = await Promise.all([apiRequest<TicketRecord>(`/api/tickets/${ticketId}`), apiRequest<CommentRecord[]>(`/api/tickets/${ticketId}/comments`), apiRequest<ActivityRecord[]>(`/api/tickets/${ticketId}/activity`)]);
      setTicket(nextTicket); setComments(nextComments); setActivities(nextActivities);
      if (user.role === "ADMIN" || user.role === "MANAGER") setAgents(await apiRequest<UserRecord[]>("/api/users?role=AGENT"));
    } catch (requestError) { setError(requestError instanceof ClientApiError ? requestError.message : "Ticket details could not be loaded."); }
    finally { setLoading(false); }
  }, [ticketId, user.role]);

  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);

  const allowedTransitions = useMemo(() => {
    if (!ticket) return [];
    return STATUS_TRANSITIONS.filter((rule) => {
      if (rule.from !== ticket.status || !rule.roles.includes(user.role)) return false;
      if (rule.assignedAgentOnly && user.role === "AGENT" && ticket.assignedToId !== user.id) return false;
      if (rule.ticketCreatorOnly && user.role === "EMPLOYEE" && ticket.createdBy.id !== user.id) return false;
      return true;
    });
  }, [ticket, user.id, user.role]);

  async function runAction(label: string, callback: () => Promise<void>) {
    setBusy(label); setError(""); setMessage("");
    try { await callback(); setMessage("Saved successfully."); await load(); }
    catch (requestError) { setError(requestError instanceof ClientApiError ? requestError.message : "The action could not be completed."); }
    finally { setBusy(""); }
  }

  function runTransition(toStatus: TicketStatusValue) {
    const rule = getStatusTransition(ticket?.status ?? "NEW", toStatus);
    const body: { toStatus: TicketStatusValue; resolutionSummary?: string; comment?: string } = { toStatus };
    if (rule?.requiresResolutionSummary) body.resolutionSummary = resolutionSummary;
    if (rule?.requiresComment) body.comment = reopenComment;
    return runAction(`status-${toStatus}`, async () => { await apiRequest(`/api/tickets/${ticketId}/status`, { method: "POST", body: JSON.stringify(body) }); setResolutionSummary(""); setReopenComment(""); });
  }

  if (loading && !ticket) return <LoadingRows rows={7} />;
  if (error && !ticket) return <ErrorState message={error} />;
  if (!ticket) return <EmptyState title="Ticket unavailable" description="This ticket could not be found or is not visible to your account." />;

  const staff = user.role !== "EMPLOYEE";
  return <div>
    <div className="mb-6 flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-start lg:justify-between"><div><Link className="text-sm font-medium text-accent hover:underline" href="/tickets">← Back to tickets</Link><div className="mt-3 flex flex-wrap items-center gap-2"><span className="font-mono text-sm text-muted">{ticket.ticketNumber}</span><StatusBadge status={ticket.status} /><PriorityBadge priority={ticket.priority} />{ticket.isEscalated ? <FlagBadge>Escalated</FlagBadge> : null}{ticket.isOverdue ? <FlagBadge tone="warning">Overdue</FlagBadge> : null}</div><h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">{ticket.title}</h1><p className="mt-2 text-sm text-muted">Created by {ticket.createdBy.name} · {formatDate(ticket.createdAt)}</p></div><div className="flex flex-wrap gap-2">{user.role === "AGENT" && !ticket.assignedTo ? <button className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60" disabled={Boolean(busy)} onClick={() => void runAction("take", async () => { await apiRequest(`/api/tickets/${ticketId}/take`, { method: "POST" }); })}>{busy === "take" ? "Taking…" : "Take ownership"}</button> : null}<Link className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-background" href="/tickets">Back to list</Link></div></div>
    {message ? <div className="mb-4 rounded-md border border-success/30 bg-success/10 p-3 text-sm text-success" role="status">{message}</div> : null}{error ? <div className="mb-4 rounded-md border border-danger/30 bg-danger/10 p-3 text-sm text-danger" role="alert">{error}</div> : null}
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]"><div className="space-y-6">
      <section className="rounded-md border border-border bg-surface p-5"><h2 className="text-base font-semibold text-foreground">Ticket details</h2><p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-foreground">{ticket.description}</p><dl className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-2"><div><dt className="text-xs uppercase tracking-wide text-muted">Category</dt><dd className="mt-1 text-sm text-foreground">{ticket.category.name}</dd></div><div><dt className="text-xs uppercase tracking-wide text-muted">Assignee</dt><dd className="mt-1 text-sm text-foreground">{ticket.assignedTo?.name ?? "Unassigned"}</dd></div><div><dt className="text-xs uppercase tracking-wide text-muted">Due date</dt><dd className={ticket.isOverdue ? "mt-1 text-sm font-medium text-danger" : "mt-1 text-sm text-foreground"}>{formatDate(ticket.dueDate)}</dd></div><div><dt className="text-xs uppercase tracking-wide text-muted">Resolved at</dt><dd className="mt-1 text-sm text-foreground">{ticket.resolvedAt ? formatDate(ticket.resolvedAt) : "Not resolved"}</dd></div></dl>{ticket.resolutionSummary ? <div className="mt-5 rounded-md bg-background p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Resolution summary</p><p className="mt-2 whitespace-pre-wrap text-sm text-foreground">{ticket.resolutionSummary}</p></div> : null}</section>
      <section className="rounded-md border border-border bg-surface p-5"><h2 className="text-base font-semibold text-foreground">Comments</h2><div className="mt-4 space-y-4">{comments.length === 0 ? <p className="text-sm text-muted">No comments yet.</p> : comments.map((comment) => <article className="rounded-md border border-border bg-background p-4" key={comment.id}><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium text-foreground">{comment.author.name}{comment.isInternal ? <span className="ml-2 rounded-full bg-warning/10 px-2 py-1 text-xs text-warning">Internal note</span> : null}</p><time className="text-xs text-muted">{formatDate(comment.createdAt)}</time></div><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground">{comment.body}</p></article>)}</div><form className="mt-5 border-t border-border pt-5" onSubmit={(event) => { event.preventDefault(); void runAction("comment", async () => { await apiRequest(`/api/tickets/${ticketId}/comments`, { method: "POST", body: JSON.stringify({ body: commentBody, isInternal }) }); setCommentBody(""); }); }}><label className="block"><span className="mb-1.5 block text-sm font-medium text-foreground">Add a comment</span><textarea className="min-h-24 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted focus:ring-2 focus:ring-accent/30" value={commentBody} onChange={(event) => setCommentBody(event.target.value)} placeholder="Write an update or question…" /></label>{staff ? <label className="mt-3 flex items-center gap-2 text-sm text-foreground"><input checked={isInternal} onChange={(event) => setIsInternal(event.target.checked)} type="checkbox" />Internal note</label> : null}<button className="mt-3 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60" disabled={!commentBody.trim() || busy === "comment"} type="submit">{busy === "comment" ? "Adding…" : "Add comment"}</button></form></section>
      <section className="rounded-md border border-border bg-surface p-5"><h2 className="text-base font-semibold text-foreground">Activity history</h2><p className="mt-1 text-sm text-muted">A clear record of who changed what and when.</p>{activities.length === 0 ? <p className="mt-4 text-sm text-muted">No activity yet.</p> : <ol className="relative mt-5 space-y-5 border-l border-border pl-6">{activities.map((activity) => <li className="relative" key={activity.id}><span className="absolute -left-[25px] top-1.5 size-2 rounded-full bg-accent ring-4 ring-surface" /><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-semibold text-foreground">{activityLabel(activity.action)}</p><p className="mt-1 text-xs text-muted">By {activity.actor.name} · {formatDate(activity.createdAt)}</p></div>{activity.toStatus ? <div className="flex flex-wrap items-center gap-2">{activity.fromStatus ? <><StatusBadge status={activity.fromStatus} /><span className="text-muted" aria-label="changed to">→</span></> : null}<StatusBadge status={activity.toStatus} /></div> : null}</div>{activity.comment ? <div className="mt-3 rounded-md border-l-2 border-accent bg-background px-3 py-2 text-sm leading-6 text-foreground">{activity.comment}</div> : null}</li>)}</ol>}</section>
    </div><aside className="space-y-6">
      <section className="rounded-md border border-border bg-surface p-5"><h2 className="text-base font-semibold text-foreground">Actions</h2><p className="mt-1 text-sm text-muted">Only actions allowed for your role and this ticket state are shown.</p>{allowedTransitions.length === 0 ? <p className="mt-3 text-sm text-muted">There are no status actions available right now.</p> : <div className="mt-4 space-y-3">{allowedTransitions.some((rule) => rule.to === "RESOLVED") ? <label className="block"><span className="mb-1.5 block text-sm font-medium text-foreground">Resolution summary</span><textarea className="min-h-24 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30" value={resolutionSummary} onChange={(event) => setResolutionSummary(event.target.value)} placeholder="At least 10 characters" /></label> : null}{allowedTransitions.some((rule) => rule.to === "OPEN" && ticket.status === "RESOLVED") ? <label className="block"><span className="mb-1.5 block text-sm font-medium text-foreground">Reopen comment</span><textarea className="min-h-20 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30" value={reopenComment} onChange={(event) => setReopenComment(event.target.value)} placeholder="Explain why it needs to be reopened" /></label> : null}{allowedTransitions.map((rule) => { const label = ticket.status === "RESOLVED" && rule.to === "OPEN" ? "Reopen ticket" : `Move to ${rule.to.replaceAll("_", " ")}`; return <button className="w-full rounded-md border border-border px-3 py-2 text-left text-sm font-medium text-foreground hover:bg-background disabled:opacity-60" disabled={Boolean(busy)} key={rule.to} onClick={() => void runTransition(rule.to)} type="button">{busy === `status-${rule.to}` ? "Saving…" : label}</button>; })}</div>}</section>
      {user.role === "ADMIN" || user.role === "MANAGER" ? <section className="rounded-md border border-border bg-surface p-5"><h2 className="text-base font-semibold text-foreground">Assignment</h2><label className="mt-3 block"><span className="mb-1.5 block text-sm font-medium text-foreground">Assign to</span><select className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30" value={ticket.assignedTo?.id ?? ""} onChange={(event) => void runAction("assign", async () => { await apiRequest(`/api/tickets/${ticketId}/assign`, { method: "POST", body: JSON.stringify({ assigneeId: event.target.value || null }) }); })}><option value="">Unassigned</option>{agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name} · {agent.email}</option>)}</select></label></section> : null}
      {staff ? <section className="rounded-md border border-border bg-surface p-5"><h2 className="text-base font-semibold text-foreground">Escalation</h2><p className="mt-2 text-sm text-muted">Flag this ticket when it needs extra attention.</p>{ticket.isEscalated ? <><p className="mt-3 text-sm font-medium text-warning">This ticket is escalated.</p>{user.role === "ADMIN" || user.role === "MANAGER" ? <button className="mt-3 rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-background" onClick={() => void runAction("clear-escalation", async () => { await apiRequest(`/api/tickets/${ticketId}/escalate`, { method: "POST", body: JSON.stringify({ clear: true }) }); })} type="button">Clear escalation</button> : null}</> : <><label className="mt-3 block"><span className="mb-1.5 block text-sm font-medium text-foreground">Reason</span><textarea className="min-h-20 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30" value={escalationReason} onChange={(event) => setEscalationReason(event.target.value)} placeholder="Why should this be escalated?" /></label><button className="mt-3 rounded-md bg-accent px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60" disabled={!escalationReason.trim() || Boolean(busy)} onClick={() => void runAction("escalate", async () => { await apiRequest(`/api/tickets/${ticketId}/escalate`, { method: "POST", body: JSON.stringify({ reason: escalationReason }) }); setEscalationReason(""); })} type="button">Escalate</button></>}</section> : null}
    </aside></div>
  </div>;
}


