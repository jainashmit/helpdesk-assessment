import PageHeader from "@/components/PageHeader";
import ForbiddenState from "@/components/ForbiddenState";
import AdminUsersClient from "@/components/AdminUsersClient";
import { requireUser } from "@/lib/auth";

export default async function AdminUsersPage() {
  const user = await requireUser();
  if (user.role !== "ADMIN") return <ForbiddenState />;
  return <div><PageHeader eyebrow="Administration" title="Users" description="Manage helpdesk roles and activation status. Changes take effect on the next request." /><div className="mb-5 rounded-md border border-accent/20 bg-accent/10 p-4 text-sm text-accent" role="note">Users appear here after their first login. New users start as EMPLOYEE. An admin can assign roles and deactivate users.</div><AdminUsersClient /></div>;
}
