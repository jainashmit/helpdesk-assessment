"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function MainNav({ links }: { links: Array<{ href: string; label: string }> }) {
  const pathname = usePathname();
  return <nav className="flex items-center gap-1 rounded-md border border-border bg-background p-1" aria-label="Main navigation">{links.map((link) => { const active = pathname === link.href || (link.href !== "/dashboard" && pathname.startsWith(`${link.href}/`)); return <Link className={`whitespace-nowrap rounded px-3 py-1.5 text-sm font-medium transition-colors ${active ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground"}`} href={link.href} key={link.href}>{link.label}</Link>; })}</nav>;
}
