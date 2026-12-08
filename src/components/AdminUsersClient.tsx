"use client";

import { useEffect, useState } from "react";

import { apiRequest, ClientApiError } from "@/lib/client-api";
import { EmptyState, ErrorState, LoadingRows } from "@/components/StatePanel";
import type { UserRecord } from "@/lib/types";

export default function AdminUsersClient() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  async function load() { setLoading(true); try { setUsers(await apiRequest<UserRecord[]>("/api/users")); setError(""); } catch (requestError) { setError(requestError instanceof ClientApiError ? requestError.message : "Users could not be loaded."); } finally { setLoading(false); } }
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, []);

  async function update(id: string, input: { role?: string; isActive?: boolean }) { setBusy(id); setError(""); try { const updated = await apiRequest<UserRecord>(`/api/users/${id}`, { method: "PATCH", body: JSON.stringify(input) }); setUsers((current) => current.map((user) => user.id === id ? updated : user)); } catch (requestError) { setError(requestError instanceof ClientApiError ? requestError.message : "User could not be updated."); } finally { setBusy(""); } }

  if (loading) return <LoadingRows rows={7} />;
  if (error && users.length === 0) return <ErrorState message={error} />;
  if (users.length === 0) return <EmptyState title="No users found" description="Users appear here after they sign in for the first time." />;
  return <div>{error ? <div className="mb-4"><ErrorState message={error} /></div> : null}<div className="overflow-hidden rounded-md border border-border bg-surface"><div className="overflow-x-auto"><table className="min-w-[700px] w-full text-left text-sm"><thead className="border-b border-border bg-background text-xs uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Created</th></tr></thead><tbody className="divide-y divide-border">{users.map((user) => <tr key={user.id}><td className="px-4 py-4"><p className="font-medium text-foreground">{user.name}</p><p className="mt-1 text-xs text-muted">{user.email}</p></td><td className="px-4 py-4"><select className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground" disabled={busy === user.id} value={user.role} onChange={(event) => void update(user.id, { role: event.target.value })}><option>ADMIN</option><option>MANAGER</option><option>AGENT</option><option>EMPLOYEE</option></select></td><td className="px-4 py-4"><label className="inline-flex items-center gap-2 text-sm text-foreground"><input checked={user.isActive} disabled={busy === user.id} onChange={(event) => void update(user.id, { isActive: event.target.checked })} type="checkbox" />Active</label></td><td className="px-4 py-4 text-muted">{new Date(user.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div></div></div>;
}
