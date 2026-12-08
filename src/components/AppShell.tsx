import Link from "next/link";
import type { User } from "@prisma/client";

import ThemeToggle from "@/components/ThemeToggle";
import UserMenu from "@/components/UserMenu";
import MainNav from "@/components/MainNav";

const baseLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tickets", label: "Tickets" },
  { href: "/tickets/new", label: "New ticket" },
];

export default function AppShell({ user, children }: { user: User; children: React.ReactNode }) {
  const adminLinks = user.role === "ADMIN"
    ? [{ href: "/admin/users", label: "Users" }, { href: "/admin/categories", label: "Categories" }]
    : [];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link className="mr-1 text-base font-semibold tracking-tight text-foreground" href="/dashboard">
            IT Helpdesk
          </Link>
          <div className="order-3 w-full overflow-x-auto sm:order-none sm:w-auto"><MainNav links={[...baseLinks, ...adminLinks]} /></div>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <UserMenu user={{ name: user.name, email: user.email, role: user.role }} />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
