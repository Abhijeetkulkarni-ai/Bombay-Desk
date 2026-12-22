"use client";

import {
  ArrowRight,
  ChevronDown,
  Menu,
  Moon,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";

const LINKS = [
  {
    label: "Product",
    href: "#product",
    dropdown: true,
    description: "One workspace for your restaurant",
  },
  {
    label: "Features",
    href: "#platform",
    description: "Everything your team needs",
  },
  {
    label: "Pricing",
    href: "#pricing",
    description: "Simple, transparent plans",
  },
  {
    label: "How it works",
    href: "#workflows",
    dropdown: true,
    description: "From order to payment",
  },
  {
    label: "Contact",
    href: "#cta",
    description: "Talk to our team",
  },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [dropdown, setDropdown] = useState<string | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "light") setTheme("light");
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdown(null);
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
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

  const closeMobile = () => setOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--surface)]/90 font-sans backdrop-blur-xl transition-colors duration-[var(--transition-fast)]">
      <div className="mx-auto flex h-[72px] max-w-[var(--content-max-width)] items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Lockup */}
        <Link
          href="/"
          onClick={closeMobile}
          className="flex min-w-0 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          aria-label="Bombay Desk home"
        >
          <BombayDeskLogo size={36} showName showSubtitle />
        </Link>

        {/* Desktop Nav */}
        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label="Main navigation"
        >
          {LINKS.map((link) => {
            const isOpen = dropdown === link.label;

            if (!link.dropdown) {
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className="rounded-[var(--radius-button)] px-3.5 py-2 text-[13px] font-medium text-[var(--muted)] transition-colors duration-[var(--transition-fast)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
                >
                  {link.label}
                </Link>
              );
            }

            return (
              <div
                key={link.label}
                className="relative"
                onMouseEnter={() => setDropdown(link.label)}
                onMouseLeave={() => setDropdown(null)}
              >
                <Link
                  href={link.href}
                  onFocus={() => setDropdown(link.label)}
                  className={`flex items-center gap-1.5 rounded-[var(--radius-button)] px-3.5 py-2 text-[13px] font-medium transition-colors duration-[var(--transition-fast)] ${
                    isOpen
                      ? "bg-[var(--surface-raised)] text-[var(--ink)]"
                      : "text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
                  }`}
                >
                  {link.label}
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[var(--accent)]" : ""
                    }`}
                  />
                </Link>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className="absolute left-1/2 top-full mt-2 w-[280px] -translate-x-1/2 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--surface)] p-1.5 backdrop-blur-xl"
                    >
                      <Link
                        href={link.href}
                        onClick={() => setDropdown(null)}
                        className="group flex items-start gap-3 rounded-[var(--radius-control)] p-3 transition-colors duration-[var(--transition-fast)] hover:bg-[var(--surface-raised)]"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--accent-soft)] text-[var(--accent)]">
                          <Sparkles size={15} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-[var(--ink)]">
                            {link.label}
                          </span>
                          <span className="mt-0.5 block text-xs leading-5 text-[var(--muted)]">
                            {link.description}
                          </span>
                        </span>
                        <ArrowRight
                          size={14}
                          className="ml-auto mt-1 shrink-0 text-[var(--subtle)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"
                        />
                      </Link>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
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
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <Link
            href="/login"
            className="app-button inline-flex h-9 items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] px-3.5 text-[13px] font-semibold text-[var(--ink-secondary)] transition-colors duration-[var(--transition-fast)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
          >
            Login
          </Link>

          <Link
            href="/register"
            className="app-button-primary group inline-flex h-9 items-center justify-center gap-1.5 rounded-[var(--radius-button)] bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--ink)] transition-colors duration-[var(--transition-fast)] hover:bg-[var(--accent-hover)]"
          >
            Start Free Trial
            <ArrowRight
              size={14}
              className="transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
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
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--ink)] transition-colors hover:border-[var(--border-strong)]"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={open ? "close" : "menu"}
                initial={{ opacity: 0, rotate: -45, scale: 0.85 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: 45, scale: 0.85 }}
                transition={{ duration: 0.14 }}
              >
                {open ? <X size={18} /> : <Menu size={18} />}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 top-[72px] -z-10 bg-[var(--bg)]/70 backdrop-blur-sm lg:hidden"
              onClick={closeMobile}
            />
            <motion.div
              id="mobile-navigation"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24 }}
              className="overflow-hidden border-t border-[var(--border)] bg-[var(--surface)] lg:hidden"
            >
              <nav
                className="mx-auto max-w-[var(--content-max-width)] px-4 py-4 sm:px-6"
                aria-label="Mobile navigation"
              >
                <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface-raised)] p-1.5">
                  {LINKS.map((link, index) => (
                    <motion.div
                      key={link.label}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.04 }}
                    >
                      <Link
                        href={link.href}
                        onClick={closeMobile}
                        className="flex min-h-[52px] items-center justify-between rounded-[var(--radius-control)] px-3.5 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-hover)]"
                      >
                        <span>
                          <span className="block">{link.label}</span>
                          <span className="mt-0.5 block text-[11px] font-normal text-[var(--muted)]">
                            {link.description}
                          </span>
                        </span>
                        <ArrowRight
                          size={15}
                          className="text-[var(--subtle)]"
                        />
                      </Link>
                    </motion.div>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <Link
                    href="/login"
                    onClick={closeMobile}
                    className="app-button flex h-11 items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface-raised)] text-sm font-semibold text-[var(--ink)]"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={closeMobile}
                    className="app-button-primary group flex h-11 items-center justify-center gap-1.5 rounded-[var(--radius-button)] bg-[var(--accent)] text-sm font-semibold text-[var(--ink)]"
                  >
                    Start Free Trial
                    <ArrowRight
                      size={14}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                </div>

                <p className="pb-1 pt-4 text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--subtle)]">
                  Built for modern restaurants
                </p>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}