"use client";

import { ErrorState } from "@/components/StatePanel";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <div className="mx-auto max-w-xl py-12"><ErrorState message="This screen could not be loaded. Please try again." /><button className="mt-4 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90" onClick={reset}>Try again</button></div>;
}
