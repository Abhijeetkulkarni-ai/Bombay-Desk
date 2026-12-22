const STEPS = [
  {
    number: "01",
    title: "Connect Menu",
    description:
      "Import your items, categories, GST slabs, and add-on modifiers from a spreadsheet or existing POS export in minutes.",
  },
  {
    number: "02",
    title: "Map Floor & Printers",
    description:
      "Lay out dining zones, assign waiter PINs, and pair LAN or USB thermal printers to your kitchen and counter desks.",
  },
  {
    number: "03",
    title: "Go Live",
    description:
      "Open shift and start punching orders with live KDS sync, UPI settlements, and automatic end-of-day Z-reports.",
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="workflows"
      className="border-t border-[var(--border)] py-[var(--space-12)] sm:py-[var(--space-16)]"
    >
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--subtle)]">
          Simple Onboarding
        </p>
        <h2 className="mt-3 font-[var(--font-sans)] text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
          From menu upload to first bill in one afternoon.
        </h2>
      </div>

      <div className="mt-[var(--space-10)] rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
        <div className="grid gap-[var(--card-gap)] md:grid-cols-3">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface-raised)] p-[var(--card-padding)]"
            >
              <span className="font-[var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--accent)]">
                {step.number}
              </span>
              <h3 className="mt-4 font-[var(--font-sans)] text-lg font-medium tracking-[-0.015em] text-[var(--ink)]">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}