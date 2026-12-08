import Link from "next/link";

export default function AppNotFound() {
  return <div className="mx-auto max-w-xl py-16 text-center"><p className="text-sm font-semibold text-accent">404</p><h1 className="mt-2 text-2xl font-semibold text-foreground">We could not find that page</h1><p className="mt-2 text-sm text-muted">The link may be outdated, or the ticket may not be available to your account.</p><Link className="mt-6 inline-flex rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90" href="/dashboard">Back to dashboard</Link></div>;
}
