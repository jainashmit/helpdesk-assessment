import DashboardView from "@/components/DashboardView";
import { getDashboardService } from "@/services/dashboard";
import { requireUser } from "@/lib/auth";

export default async function DashboardPage() {
  const user = await requireUser();
  const metrics = await getDashboardService(user);
  return <DashboardView metrics={JSON.parse(JSON.stringify(metrics))} />;
}
