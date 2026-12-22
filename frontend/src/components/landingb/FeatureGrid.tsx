import {
  CreditCard,
  FileBarChart2,
  Flame,
  Printer,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";

const FEATURES = [
  {
    icon: ReceiptText,
    title: "Fast Counter & Table Billing",
    description:
      "Punch dine-in, takeaway, and delivery orders in seconds with short-code search, inline modifiers, and optimistic UI updates.",
  },
  {
    icon: Flame,
    title: "Kitchen Display Sync",
    description:
      "Route items to hot, cold, and bar stations automatically. Track ticket aging with clear color-coded bump states.",
  },
  {
    icon: ShieldCheck,
    title: "Role-Based Staff Permissions",
    description:
      "Keep waiters focused on ordering and serving while restricting discounts, voids, and cash-drawer opens to counter managers.",
  },
  {
    icon: CreditCard,
    title: "Split Payments & UPI",
    description:
      "Generate dynamic table-specific UPI QR codes, split bills evenly or by item, and mix cash, card, and digital tenders cleanly.",
  },
  {
    icon: FileBarChart2,
    title: "End-of-Day Z-Reports",
    description:
      "Close shifts in under two minutes with automated GST summaries, tender breakdowns, void audits, and cash variance logs.",
  },
  {
    icon: Printer,
    title: "Thermal Printer Reliability",
    description:
      "Persistent ESC/POS queueing retries dropped Wi-Fi or LAN printers automatically so no KOT or customer bill disappears mid-rush.",
  },
];

export function FeatureGrid() {
  return (
    <section
      id="platform"
      className="border-t border-[var(--border)] py-[var(--space-12)] sm:py-[var(--space-16)]"
    >
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--subtle)]">
          Platform Capabilities
        </p>
        <h2 className="mt-3 font-[var(--font-sans)] text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
          Everything needed to keep peak service calm.
        </h2>
        <p className="mt-3 text-base text-[var(--muted)]">
          Designed around real floor bottlenecks—zero clutter, readable under
          dim dining lights or bright counter glare.
        </p>
      </div>

      <div className="mt-[var(--space-10)] grid gap-[var(--card-gap)] sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <article
              key={feature.title}
              className="app-card rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface)] p-[var(--card-padding)] transition-colors duration-[var(--transition-normal)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-raised)]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] bg-[var(--accent-soft)] text-[var(--accent)]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>

              <h3 className="mt-5 font-[var(--font-sans)] text-lg font-medium tracking-[-0.015em] text-[var(--ink)]">
                {feature.title}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                {feature.description}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}