import PageHeader from "@/components/PageHeader";
import ForbiddenState from "@/components/ForbiddenState";
import AdminCategoriesClient from "@/components/AdminCategoriesClient";
import { requireUser } from "@/lib/auth";

export default async function AdminCategoriesPage() {
  const user = await requireUser();
  if (user.role !== "ADMIN") return <ForbiddenState />;
  return <div><PageHeader eyebrow="Administration" title="Categories" description="Keep the ticket categories simple and useful for reporting." /><AdminCategoriesClient /></div>;
}
