import Link from "next/link";
import { Check } from "lucide-react";

const PLANS = [
  {
    name: "Counter",
    price: "1,499",
    cadence: "/ month",
    description: "For cafés, QSRs, and single-counter kitchens.",
    recommended: false,
    cta: "Start Free Trial",
    features: [
      "1 counter terminal + unlimited items",
      "Dynamic UPI QR & split payments",
      "Thermal bill & KOT printing",
      "Daily GST & Z-report exports",
    ],
  },
  {
    name: "Floor & Kitchen",
    price: "2,999",
    cadence: "/ month",
    description: "For full-service dining rooms with waiter & KDS sync.",
    recommended: true,
    cta: "Start 14-Day Trial",
    features: [
      "Unlimited waiter tablets & floor zones",
      "Real-time Kitchen Display System (KDS)",
      "Role-based staff PINs & void approvals",
      "Table QR self-ordering ready",
      "Priority WhatsApp & phone support",
    ],
  },
  {
    name: "Multi-Outlet",
    price: "Custom",
    cadence: "per outlet",
    description: "For restaurant groups needing centralized oversight.",
    recommended: false,
    cta: "Contact Sales",
    features: [
      "Unified menu & pricing push",
      "Cross-outlet revenue & stock analytics",
      "Dedicated onboarding engineer",
      "Custom ERP & accounting integrations",
    ],
  },
];

export function PricingSection() {
  return (
    <section
      id="pricing"
      className="border-t border-[var(--border)] py-[var(--space-12)] sm:py-[var(--space-16)]"
    >
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--subtle)]">
          Transparent Pricing
        </p>
        <h2 className="mt-3 font-[var(--font-sans)] text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
          Predictable per-outlet plans. No hidden commissions.
        </h2>
        <p className="mt-3 text-base text-[var(--muted)]">
          Cancel or switch tiers anytime. Prices exclude applicable GST.
        </p>
      </div>

      <div className="mt-[var(--space-10)] grid gap-[var(--card-gap)] lg:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`app-card flex flex-col rounded-[var(--radius-card)] border bg-[var(--surface)] p-[var(--card-padding)] transition-colors duration-[var(--transition-normal)] ${
              plan.recommended
                ? "border-[var(--accent)]"
                : "border-[var(--border)] hover:border-[var(--border-strong)]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-[var(--font-sans)] text-lg font-medium text-[var(--ink)]">
                {plan.name}
              </h3>
              {plan.recommended && (
                <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                  />
                  Recommended
                </span>
              )}
            </div>

            <p className="mt-2 text-sm text-[var(--muted)]">
              {plan.description}
            </p>

            <div className="mt-6 flex items-baseline gap-1.5 border-y border-[var(--border)] py-5">
              {plan.price !== "Custom" && (
                <span className="font-[var(--font-mono)] text-lg text-[var(--muted)]">
                  ₹
                </span>
              )}
              <span className="font-[var(--font-mono)] text-3xl font-semibold tabular-nums tracking-[-0.02em] text-[var(--ink)]">
                {plan.price}
              </span>
              <span className="text-sm text-[var(--subtle)]">
                {plan.cadence}
              </span>
            </div>

            <ul className="mt-6 flex-1 space-y-3">
              {plan.features.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-[var(--ink-secondary)]"
                >
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ok)]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <Link
              href="#cta"
              className={`mt-8 inline-flex h-10 w-full items-center justify-center rounded-[var(--radius-button)] text-sm font-medium transition-colors duration-[var(--transition-fast)] ${
                plan.recommended
                  ? "app-button-primary bg-[var(--accent)] text-[var(--ink)] hover:bg-[var(--accent-hover)]"
                  : "app-button border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
              }`}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}