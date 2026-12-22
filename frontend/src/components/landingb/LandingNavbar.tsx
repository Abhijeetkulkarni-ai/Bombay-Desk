"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, Moon, Sun, X } from "lucide-react";

const NAV_LINKS = [
  { label: "Platform", href: "#platform" },
  { label: "Workflows", href: "#workflows" },
  { label: "Pricing", href: "#pricing" },
  { label: "Hardware", href: "#hardware" },
];

export function LandingNavbar() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "light") {
      setTheme("light");
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (next === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  };

  return (
    <header
      className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm transition-colors duration-[var(--transition-fast)]"
      role="banner"
    >
      <div className="mx-auto flex h-16 max-w-[var(--content-max-width)] items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Brand Lockup */}
        <Link
          href="/"
          className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <span
            aria-hidden="true"
            className="flex h-[34px] w-[34px] items-center justify-center rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)]"
          >
            <span className="h-3 w-3 rounded-[3px] bg-[var(--accent)]" />
          </span>
          <span className="font-[var(--font-sans)] text-[15px] font-semibold tracking-[-0.02em] text-[var(--ink)]">
            Bombay Desk
          </span>
        </Link>

        {/* Center: Anchor Links */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[var(--muted)] transition-colors duration-[var(--transition-fast)] hover:text-[var(--ink)]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right: Theme Toggle + Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark"
                ? "Switch to Day Counter light theme"
                : "Switch to Evening Floor dark theme"
            }
            className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--ink-secondary)] transition-colors duration-[var(--transition-fast)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <Link
            href="/login"
            className="app-button inline-flex h-9 items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] px-3.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors duration-[var(--transition-fast)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
          >
            Sign In
          </Link>

          <Link
            href="#cta"
            className="app-button-primary inline-flex h-9 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--ink)] transition-colors duration-[var(--transition-fast)] hover:bg-[var(--accent-hover)]"
          >
            Book a Demo
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark"
                ? "Switch to Day Counter light theme"
                : "Switch to Evening Floor dark theme"
            }
            className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--ink-secondary)]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--ink)]"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-[var(--radius-control)] px-3 py-2.5 text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-[var(--border)] pt-4">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="app-button inline-flex h-10 w-full items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] text-sm font-medium text-[var(--ink-secondary)]"
            >
              Sign In
            </Link>
            <Link
              href="#cta"
              onClick={() => setMobileOpen(false)}
              className="app-button-primary inline-flex h-10 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-sm font-medium text-[var(--ink)]"
            >
              Book a Demo
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}