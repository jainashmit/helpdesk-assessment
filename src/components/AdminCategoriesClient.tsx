"use client";

import { useEffect, useState } from "react";

import { apiRequest, ClientApiError } from "@/lib/client-api";
import { EmptyState, ErrorState, LoadingRows } from "@/components/StatePanel";
import type { CategoryRecord } from "@/lib/types";

export default function AdminCategoriesClient() {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");

  async function load() { setLoading(true); try { setCategories(await apiRequest<CategoryRecord[]>("/api/categories")); setError(""); } catch (requestError) { setError(requestError instanceof ClientApiError ? requestError.message : "Categories could not be loaded."); } finally { setLoading(false); } }
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, []);
  async function create(event: React.FormEvent) { event.preventDefault(); setError(""); setMessage(""); try { const category = await apiRequest<CategoryRecord>("/api/categories", { method: "POST", body: JSON.stringify({ name, isActive: true }) }); setCategories((current) => [...current, category].sort((a, b) => a.name.localeCompare(b.name))); setName(""); setMessage("Category created successfully."); } catch (requestError) { setError(requestError instanceof ClientApiError ? requestError.message : "Category could not be created."); } }
  async function toggle(category: CategoryRecord) { setBusy(category.id); setError(""); try { const updated = await apiRequest<CategoryRecord>("/api/categories", { method: "PATCH", body: JSON.stringify({ id: category.id, isActive: !category.isActive }) }); setCategories((current) => current.map((item) => item.id === updated.id ? updated : item)); } catch (requestError) { setError(requestError instanceof ClientApiError ? requestError.message : "Category could not be updated."); } finally { setBusy(""); } }

  if (loading) return <LoadingRows rows={5} />;
  return <div className="space-y-5">{message ? <div className="rounded-md border border-success/30 bg-success/10 p-3 text-sm text-success">{message}</div> : null}{error ? <ErrorState message={error} /> : null}<form className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4 sm:flex-row sm:items-end" onSubmit={create}><label className="flex-1"><span className="mb-1.5 block text-sm font-medium text-foreground">New category name</span><input className="w-full rounded-md border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30" value={name} onChange={(event) => setName(event.target.value)} placeholder="For example, Facilities" /></label><button className="rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white hover:opacity-90" disabled={!name.trim()} type="submit">Add category</button></form>{categories.length === 0 ? <EmptyState title="No categories found" description="Create the first ticket category above." /> : <div className="overflow-hidden rounded-md border border-border bg-surface"><table className="w-full text-left text-sm"><thead className="border-b border-border bg-background text-xs uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Action</th></tr></thead><tbody className="divide-y divide-border">{categories.map((category) => <tr key={category.id}><td className="px-4 py-4 font-medium text-foreground">{category.name}</td><td className="px-4 py-4 text-muted">{category.isActive ? "Active" : "Inactive"}</td><td className="px-4 py-4"><button className="rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-background disabled:opacity-60" disabled={busy === category.id} onClick={() => void toggle(category)} type="button">{category.isActive ? "Deactivate" : "Activate"}</button></td></tr>)}</tbody></table></div>}</div>;
}
