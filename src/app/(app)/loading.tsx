import { LoadingRows } from "@/components/StatePanel";

export default function Loading() {
  return <div className="space-y-6"><div className="h-9 w-48 animate-pulse rounded bg-surface" /><LoadingRows rows={4} /></div>;
}
