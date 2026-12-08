"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { CategoryRecord, UserRecord } from "@/lib/types";

export default function TicketFilters({ query, categories, users }: { query: Record<string, string | number | boolean | undefined>; categories: CategoryRecord[]; users: Array<Pick<UserRecord, "id" | "name" | "email">> }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const [key, value] of formData.entries()) if (typeof value === "string" && value !== "") params.set(key, value);
    params.set("page", "1");
    startTransition(() => router.replace(`/tickets?${params.toString()}`, { scroll: false }));
  }
  return <form className="rounded-md border border-border bg-surface p-4" onSubmit={applyFilters}><div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
    <label className="lg:col-span-2"><span className="mb-1 block text-sm font-medium text-foreground">Search</span><input className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none ring-accent/30 placeholder:text-muted focus:ring-2" defaultValue={String(query.search ?? "")} name="search" placeholder="Ticket ID or title" /></label>
    <label><span className="mb-1 block text-sm font-medium text-foreground">Status</span><select className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30" defaultValue={String(query.status ?? "")} name="status"><option value="">All statuses</option>{["NEW", "OPEN", "IN_PROGRESS", "ON_HOLD", "RESOLVED", "CLOSED"].map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></label>
    <label><span className="mb-1 block text-sm font-medium text-foreground">Priority</span><select className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30" defaultValue={String(query.priority ?? "")} name="priority"><option value="">All priorities</option>{["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((value) => <option key={value}>{value}</option>)}</select></label>
    <label><span className="mb-1 block text-sm font-medium text-foreground">Category</span><select className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30" defaultValue={String(query.categoryId ?? "")} name="categoryId"><option value="">All categories</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
    <label><span className="mb-1 block text-sm font-medium text-foreground">Assignee</span><select className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30" defaultValue={String(query.assignedToId ?? "")} name="assignedToId"><option value="">All assignees</option><option value="unassigned">Unassigned</option>{users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</select></label>
    <label className="flex items-end gap-2 pb-2"><input defaultChecked={query.overdue === "true" || query.overdue === true} name="overdue" type="checkbox" value="true" /><span className="text-sm font-medium text-foreground">Overdue only</span></label>
  </div><div className="mt-4 flex flex-wrap items-center gap-2"><button className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60" disabled={isPending} type="submit">{isPending ? "Applying…" : "Apply filters"}</button><Link className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-background" href="/tickets">Clear</Link><span className="text-xs text-muted">Results update without a full browser refresh.</span></div></form>;
}
