import Link from "next/link";
import { ArrowRight } from "lucide-react";

const FOOTER_COLUMNS = [
  {
    heading: "Product",
    links: [
      { label: "Platform", href: "#platform" },
      { label: "Workflows", href: "#workflows" },
      { label: "Pricing", href: "#pricing" },
      { label: "Hardware", href: "#hardware" },
    ],
  },
  {
    heading: "Operations",
    links: [
      { label: "Dine-In POS", href: "#platform" },
      { label: "Kitchen Display", href: "#platform" },
      { label: "QR Self-Ordering", href: "#platform" },
      { label: "Z-Reports & GST", href: "#platform" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "Book a Demo", href: "#cta" },
      { label: "Sign In", href: "/login" },
      { label: "Support", href: "#cta" },
      { label: "Privacy", href: "#" },
    ],
  },
];

export function CtaFooterSection() {
  return (
    <>
      <section
        id="cta"
        className="border-t border-[var(--border)] py-[var(--space-12)] sm:py-[var(--space-16)]"
      >
        <div
          id="hardware"
          className="rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center sm:px-10 sm:py-16"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--subtle)]">
            Ready for Friday Rush
          </p>
          <h2 className="mx-auto mt-3 max-w-xl font-[var(--font-sans)] text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
            Bring calm, predictable speed to your floor.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-base text-[var(--muted)]">
            Works on the tablets, laptops, and ESC/POS thermal printers you
            already own. See a tailored walkthrough in 15 minutes.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/demo"
              className="app-button-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--accent)] px-6 text-sm font-medium text-[var(--ink)] transition-colors duration-[var(--transition-fast)] hover:bg-[var(--accent-hover)] sm:w-auto"
            >
              Book a Live Demo
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/login"
              className="app-button inline-flex h-11 w-full items-center justify-center rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface-raised)] px-6 text-sm font-medium text-[var(--ink-secondary)] transition-colors duration-[var(--transition-fast)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] sm:w-auto"
            >
              Sign In to Desk
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[var(--content-max-width)] px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            {/* Brand Lockup */}
            <div>
              <Link href="/" className="inline-flex items-center gap-3">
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
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-[var(--muted)]">
                Modern restaurant POS and floor operations built for fast
                service and clean reconciliation.
              </p>
            </div>

            {/* Links */}
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--subtle)]">
                  {col.heading}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-sm text-[var(--muted)] transition-colors duration-[var(--transition-fast)] hover:text-[var(--ink)]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-6 text-xs text-[var(--subtle)] sm:flex-row">
            <p>© {new Date().getFullYear()} Bombay Desk. All rights reserved.</p>
            <p className="font-[var(--font-mono)]">
              Evening Floor · Day Counter
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}