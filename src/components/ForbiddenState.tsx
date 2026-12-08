import Link from "next/link";

export default function ForbiddenState() {
  return <div className="mx-auto max-w-xl py-16 text-center"><p className="text-sm font-semibold text-warning">403</p><h1 className="mt-2 text-2xl font-semibold text-foreground">You do not have access to this area</h1><p className="mt-2 text-sm text-muted">Your account is signed in, but its helpdesk role does not permit this screen.</p><Link className="mt-6 inline-flex rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90" href="/dashboard">Back to dashboard</Link></div>;
}
