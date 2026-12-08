import Link from "next/link";

export default function NotFound() {
  return <main className="min-h-screen bg-background px-6 py-20 text-center"><p className="text-sm font-semibold text-accent">404</p><h1 className="mt-2 text-2xl font-semibold text-foreground">Page not found</h1><p className="mt-2 text-sm text-muted">The page you requested does not exist.</p><Link className="mt-6 inline-flex rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90" href="/">Return home</Link></main>;
}
