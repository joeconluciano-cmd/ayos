"use client";

import { LayoutDashboard, LogOut, Menu, Plus, Ticket, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { CurrentUser } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { roleLabel } from "@/lib/labels";
import { isAdmin, isStaff } from "@/lib/permissions";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

export function Sidebar({ user }: { user: CurrentUser }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Each role sees only the pages it can use.
  const links = [
    ...(isStaff(user) ? [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] : []),
    { href: "/tickets", label: isStaff(user) ? "Tickets" : "My tickets", icon: Ticket },
    ...(isAdmin(user) ? [{ href: "/users", label: "Users", icon: Users }] : []),
  ];

  const initials = user.name.split(" ").map((p) => p[0]).slice(0, 2).join("");

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-bg/85 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/"><Logo /></Link>
        <button
          type="button"
          className="grid size-9 place-items-center rounded-lg border border-line"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </button>
      </div>

      <aside
        className={`${open ? "flex" : "hidden"} fixed inset-x-0 top-[61px] bottom-0 z-30 flex-col border-r border-line bg-bg p-4 lg:sticky lg:top-0 lg:flex lg:h-dvh`}
      >
        <Link href="/" className="mb-8 hidden px-2 pt-2 lg:block"><Logo /></Link>

        <Link href="/tickets/new" onClick={() => setOpen(false)} className="btn-primary mb-6">
          <Plus className="size-4" /> New ticket
        </Link>

        <nav aria-label="Main" className="flex-1">
          <ul className="space-y-1">
            {links.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || (href !== "/" && pathname.startsWith(href + "/") && !pathname.startsWith("/tickets/new"));
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                      active ? "bg-surface-2 text-fg" : "text-muted hover:bg-surface hover:text-fg"
                    }`}
                  >
                    <Icon className={`size-4 ${active ? "text-signal-ink" : ""}`} />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-line pt-4">
          <div className="flex items-center gap-3 px-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 font-mono text-xs" aria-hidden>
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{user.name}</span>
              <span className="block truncate text-xs text-muted">{roleLabel[user.role]}</span>
            </span>
            <ThemeToggle />
          </div>
          <form action={logout} className="mt-3">
            <button type="submit" className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted transition hover:bg-surface hover:text-fg">
              <LogOut className="size-4" /> Log out
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
