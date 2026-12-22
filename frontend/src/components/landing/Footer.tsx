"use client";

import { ArrowUpRight, Mail } from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";

const FOOTER_LINKS = {
  product: [
    { label: "POS", href: "#product" },
    { label: "Tables", href: "#platform" },
    { label: "Kitchen", href: "#platform" },
    { label: "Inventory", href: "#platform" },
    { label: "Reports", href: "#platform" },
  ],
  company: [
    { label: "Features", href: "#platform" },
    { label: "How it works", href: "#workflows" },
    { label: "Pricing", href: "#pricing" },
    { label: "Contact", href: "#cta" },
  ],
  account: [
    { label: "Sign in", href: "/login" },
    { label: "Create account", href: "/register" },
  ],
} as const;

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-[var(--border)] bg-[var(--surface)] font-sans text-[var(--ink)]">
      {/* Subtle Ambient Glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-40 -top-40 h-[380px] w-[380px] rounded-full bg-[var(--accent-soft)] opacity-35 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-[var(--content-max-width)] px-4 sm:px-6 lg:px-8">
        {/* Main Footer */}
        <div className="border-b border-[var(--border)] py-14 lg:py-16">
          <div className="grid gap-12 lg:grid-cols-[1.4fr_2fr] lg:gap-16">
            {/* Brand Column */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5 }}
            >
              <Link href="/" className="inline-flex items-center">
                <BombayDeskLogo size={38} showName showSubtitle />
              </Link>

              <p className="mt-5 max-w-[360px] text-sm leading-relaxed text-[var(--muted)]">
                The smarter way to run your restaurant. Manage orders, tables,
                kitchen operations, and billing from one connected platform.
              </p>

              {/* Launch Offer Pill */}
              <div className="mt-6 inline-flex items-center gap-2 rounded-[var(--radius-badge)] border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--ok)]" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                  Founding 50 · First year free
                </span>
              </div>

              {/* Social Links */}
              <div className="mt-6 flex items-center gap-2">
                <SocialLink href="#" label="Instagram">
                  <InstagramIcon />
                </SocialLink>

                <SocialLink href="#" label="LinkedIn">
                  <span className="text-[11px] font-bold tracking-tight">
                    in
                  </span>
                </SocialLink>

                <SocialLink href="#" label="X">
                  <span className="text-[13px] font-medium">𝕏</span>
                </SocialLink>

                <SocialLink href="mailto:hello@bombaydesk.in" label="Email">
                  <Mail size={14} />
                </SocialLink>
              </div>
            </motion.div>

            {/* Link Columns */}
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
              <FooterColumn title="Product" links={FOOTER_LINKS.product} />
              <FooterColumn title="Company" links={FOOTER_LINKS.company} />
              <FooterColumn title="Account" links={FOOTER_LINKS.account} />
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[var(--subtle)]">
            © {new Date().getFullYear()} Bombay Desk. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[var(--muted)]">
            <Link
              href="#"
              className="transition-colors duration-[var(--transition-fast)] hover:text-[var(--ink)]"
            >
              Privacy
            </Link>
            <Link
              href="#"
              className="transition-colors duration-[var(--transition-fast)] hover:text-[var(--ink)]"
            >
              Terms
            </Link>
            <Link
              href="#cta"
              className="transition-colors duration-[var(--transition-fast)] hover:text-[var(--ink)]"
            >
              Contact
            </Link>
          </div>
        </div>

        {/* Final Brand Line */}
        <div className="border-t border-[var(--border)] py-4">
          <div className="flex flex-col items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--subtle)] sm:flex-row">
            <p>Built for better restaurant operations</p>
            <div className="flex items-center gap-2 font-mono">
              <span>Simple</span>
              <span className="h-1 w-1 rounded-full bg-[var(--border-strong)]" />
              <span>Connected</span>
              <span className="h-1 w-1 rounded-full bg-[var(--border-strong)]" />
              <span>Smarter</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: readonly { label: string; href: string }[];
}) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--subtle)]">
        {title}
      </p>

      <ul className="mt-4 space-y-3">
        {links.map((link) => (
          <li key={link.label}>
            <Link
              href={link.href}
              className="group inline-flex items-center gap-1 text-sm text-[var(--muted)] transition-colors duration-[var(--transition-fast)] hover:text-[var(--ink)]"
            >
              {link.label}
              <ArrowUpRight
                size={12}
                className="opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)] group-hover:opacity-100"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SocialLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--muted)] transition-colors duration-[var(--transition-fast)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
    >
      {children}
    </Link>
  );
}

function InstagramIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  );
}