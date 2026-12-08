import PageHeader from "@/components/PageHeader";
import ForbiddenState from "@/components/ForbiddenState";
import AdminUsersClient from "@/components/AdminUsersClient";
import { requireUser } from "@/lib/auth";

export default async function AdminUsersPage() {
  const user = await requireUser();
  if (user.role !== "ADMIN") return <ForbiddenState />;
  return <div><PageHeader eyebrow="Administration" title="Users" description="Manage helpdesk roles and activation status. Changes take effect on the next request." /><AdminUsersClient /></div>;
}
