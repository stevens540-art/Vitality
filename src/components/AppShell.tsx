"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const links = [
  { href: "/", label: "Today" },
  { href: "/food", label: "Food" },
  { href: "/trackers", label: "Trackers" },
  { href: "/coach", label: "Coach" },
  { href: "/apple-health", label: "Health" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <header className="mb-8 flex items-end justify-between gap-4 animate-rise">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[var(--ink-soft)]">
            Daily wellness
          </p>
          <Link href="/" className="brand-font mt-1 block text-4xl text-[var(--leaf-deep)] sm:text-5xl">
            Vitality
          </Link>
        </div>
        <nav className="hidden items-center gap-1 rounded-full border border-[var(--line)] bg-white/60 p-1 backdrop-blur md:flex">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-4 py-2 text-sm transition ${
                  active
                    ? "bg-[var(--leaf-deep)] text-white"
                    : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main>{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-[rgba(245,248,244,0.92)] px-3 py-2 backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-xl px-2 py-2 text-center text-xs font-medium ${
                  active ? "bg-[var(--leaf-deep)] text-white" : "text-[var(--ink-soft)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
