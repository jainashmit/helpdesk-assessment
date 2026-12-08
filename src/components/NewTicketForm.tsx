"use client";

import Link from "next/link";
import { useState } from "react";

import { apiRequest, ClientApiError } from "@/lib/client-api";
import { createTicketSchema } from "@/lib/schemas";
import type { CategoryRecord, TicketRecord } from "@/lib/types";

type FormValues = { title: string; description: string; categoryId: string; priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" };

export default function NewTicketForm({ categories }: { categories: CategoryRecord[] }) {
  const [values, setValues] = useState<FormValues>({ title: "", description: "", categoryId: "", priority: "MEDIUM" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [created, setCreated] = useState<TicketRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function update(field: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");
    setCreated(null);
    const result = createTicketSchema.safeParse(values);
    if (!result.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of result.error.issues) nextErrors[String(issue.path[0] ?? "form")] = issue.message;
      setErrors(nextErrors);
      return;
    }
    setIsSubmitting(true);
    try {
      const ticket = await apiRequest<TicketRecord>("/api/tickets", { method: "POST", body: JSON.stringify(result.data) });
      setCreated(ticket);
      setValues({ title: "", description: "", categoryId: "", priority: "MEDIUM" });
    } catch (error) {
      setSubmitError(error instanceof ClientApiError ? error.message : "Ticket could not be created.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const fieldClass = "w-full rounded-md border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted focus:ring-2 focus:ring-accent/30";
  return <div className="max-w-3xl rounded-md border border-border bg-surface p-5 shadow-sm sm:p-6">
    {created ? <div className="mb-5 rounded-md border border-success/30 bg-success/10 p-4 text-sm text-success" role="status">Ticket <Link className="font-semibold underline" href={`/tickets/${created.id}`}>{created.ticketNumber}</Link> was created successfully.</div> : null}
    {submitError ? <div className="mb-5 rounded-md border border-danger/30 bg-danger/10 p-4 text-sm text-danger" role="alert">{submitError}</div> : null}
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      <label className="block"><span className="mb-1.5 block text-sm font-medium text-foreground">Title</span><input className={fieldClass} value={values.title} onChange={(event) => update("title", event.target.value)} placeholder="Briefly describe the issue" />{errors.title ? <span className="mt-1 block text-sm text-danger">{errors.title}</span> : null}</label>
      <label className="block"><span className="mb-1.5 block text-sm font-medium text-foreground">Description</span><textarea className={`${fieldClass} min-h-36 resize-y`} value={values.description} onChange={(event) => update("description", event.target.value)} placeholder="Include what happened, when it started, and any useful context." />{errors.description ? <span className="mt-1 block text-sm text-danger">{errors.description}</span> : null}</label>
      <div className="grid gap-5 sm:grid-cols-2"><label className="block"><span className="mb-1.5 block text-sm font-medium text-foreground">Category</span><select className={fieldClass} value={values.categoryId} onChange={(event) => update("categoryId", event.target.value)}><option value="">Select a category</option>{categories.filter((category) => category.isActive).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>{errors.categoryId ? <span className="mt-1 block text-sm text-danger">{errors.categoryId}</span> : null}</label><label className="block"><span className="mb-1.5 block text-sm font-medium text-foreground">Priority</span><select className={fieldClass} value={values.priority} onChange={(event) => update("priority", event.target.value)}><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option></select>{errors.priority ? <span className="mt-1 block text-sm text-danger">{errors.priority}</span> : null}</label></div>
      <div className="flex flex-wrap gap-2"><button className="rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting} type="submit">{isSubmitting ? "Creating…" : "Create ticket"}</button><Link className="rounded-md border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-background" href="/tickets">Cancel</Link></div>
    </form>
  </div>;
}
