import PageHeader from "@/components/PageHeader";
import NewTicketForm from "@/components/NewTicketForm";
import { listCategoriesService } from "@/services/category-service";
import { requireUser } from "@/lib/auth";

export default async function NewTicketPage() {
  await requireUser();
  const categories = await listCategoriesService();
  return <div><PageHeader eyebrow="Request support" title="New ticket" description="Give the helpdesk enough detail to understand and resolve your request." /><NewTicketForm categories={categories} /></div>;
}
