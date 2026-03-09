"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/src/lib/utils";

const NAV_LINKS = [
  { href: "/client-portal/orders", label: "My Orders" },
  { href: "/client-portal/preferences", label: "My Preferences" },
];

export default function ClientPortalLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col">
      {/* Branded header */}
      <header className="bg-[#FF8401] sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex items-center h-14 gap-6">
            {/* Logo */}
            <Link
              href="/client-portal"
              className="flex items-center gap-2.5 shrink-0"
            >
              <div className="flex items-center justify-center w-8 h-8 bg-white/20 rounded-lg">
                <span className="text-white font-bold text-base leading-none select-none">π</span>
              </div>
              <div className="hidden sm:block">
                <div className="text-white font-bold text-sm leading-tight">Pi Surveying</div>
                <div className="text-orange-100 text-[10px] leading-tight">Client Portal</div>
              </div>
            </Link>

            {/* Nav */}
            <nav className="flex items-center gap-1 ml-4">
              {NAV_LINKS.map((link) => {
                const active = pathname?.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                      active
                        ? "bg-white/20 text-white"
                        : "text-orange-100 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200 py-6 mt-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center text-xs text-zinc-400 space-y-1">
          <p>© {new Date().getFullYear()} Pi Surveying. All rights reserved.</p>
          <p>
            Questions?{" "}
            <a href="mailto:info@pisurveying.com" className="text-[#FF8401] hover:underline">
              info@pisurveying.com
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
