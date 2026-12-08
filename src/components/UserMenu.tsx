"use client";

import { useEffect, useRef, useState } from "react";

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "U";
}

export default function UserMenu({ user }: { user: { name: string; email: string; role: string } }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", escape); };
  }, []);

  return <div className="relative" ref={menuRef}><button aria-expanded={open} aria-haspopup="menu" aria-label="Open account menu" className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-2 py-1.5 text-left text-foreground transition-colors hover:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30" onClick={() => setOpen((value) => !value)} type="button"><span className="grid size-7 place-items-center rounded-full bg-accent/15 text-xs font-semibold text-accent">{initials(user.name)}</span><span className="max-w-32 truncate text-sm font-medium">{user.name}</span></button><div aria-hidden={!open} className={`absolute right-0 z-40 mt-2 w-64 origin-top-right rounded-md border border-border bg-surface p-2 shadow-lg transition-all duration-150 ${open ? "visible translate-y-0 opacity-100" : "pointer-events-none invisible -translate-y-1 opacity-0"}`} role="menu"><div className="border-b border-border px-3 py-2"><p className="truncate text-sm font-semibold text-foreground">{user.name}</p><p className="mt-0.5 truncate text-xs text-muted">{user.email}</p><span className="mt-2 inline-flex rounded-full bg-accent/10 px-2 py-1 text-xs font-medium text-accent">{user.role}</span></div><a className="mt-2 flex items-center rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-background" href="/auth/logout" role="menuitem">Log out</a></div></div>;
}
