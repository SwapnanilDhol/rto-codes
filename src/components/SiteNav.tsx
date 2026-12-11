"use client";

import Link from "next/link";
import { useTheme } from "@/components/ThemeProvider";

const navLinks = [
  { href: "/", label: "Lookup" },
  { href: "/states", label: "States" },
  { href: "/places", label: "Places" },
  { href: "/decode", label: "Decode" },
  { href: "/data", label: "Data" },
  { href: "/blog", label: "Blog" },
];

export default function SiteNav() {
  const { theme, toggleTheme } = useTheme();
  const navClass =
    "border-slate-200/70 bg-white/90 dark:border-white/10 dark:bg-[#020617]/95";
  const brandClass = "text-slate-950 dark:text-white";
  const linkClass =
    "text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white";
  const buttonClass =
    "text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white";

  return (
    <nav className={`flex h-[var(--site-nav-height)] w-full items-center justify-between border-b px-4 sm:px-6 ${navClass}`}>
      <div className="flex w-full items-center justify-between gap-2 sm:gap-6">
        <Link href="/" className={`shrink-0 text-sm font-semibold tracking-tight ${brandClass}`}>
          RTO.codes
        </Link>
        <div className="flex min-w-0 items-center gap-0.5 sm:gap-1">
          {/* Six links do not fit a phone, so the strip scrolls sideways there. */}
          <div className="scrollbar-none flex min-w-0 items-center gap-0.5 overflow-x-auto pr-4 [mask-image:linear-gradient(to_right,black_calc(100%-28px),transparent)] sm:gap-1 sm:pr-0 sm:[mask-image:none]">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`shrink-0 rounded-full px-2 py-1.5 text-sm font-medium transition sm:px-3 ${linkClass}`}
              >
                {link.label}
              </Link>
            ))}
          </div>
          <button
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            className={`ml-1 shrink-0 rounded-full p-2 transition sm:ml-2 ${buttonClass}`}
          >
            {theme === "dark" ? (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M12 3v2.25M12 18.75V21M4.72 4.72l1.59 1.59M17.69 17.69l1.59 1.59M3 12h2.25M18.75 12H21M4.72 19.28l1.59-1.59M17.69 6.31l1.59-1.59M15.75 12A3.75 3.75 0 118.25 12a3.75 3.75 0 017.5 0z"
                />
              </svg>
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M21 12.8A9 9 0 1111.2 3a7.5 7.5 0 009.8 9.8z"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </nav>
  );
}
