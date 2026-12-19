
"use client";

import {
  Store,
  GitBranch,
  Building2,
  Monitor,
  ShoppingBag,
  Table2,
  ChefHat,
  Receipt,
  CreditCard,
  FileText,
  Printer,
  Users,
  ShieldCheck,
  Bell,
  Crown,
  LockKeyhole,
  UserRound,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

export type SettingsSection =
  | "general"
  | "branches"
  | "business"
  | "pos"
  | "orders"
  | "tables"
  | "kitchen"
  | "tax"
  | "payments"
  | "receipts"
  | "print-design"
  | "staff"
  | "permissions"
  | "notifications"
  | "subscription"
  | "security"
  | "account";

interface NavigationItem {
  id: SettingsSection;
  label: string;
  description: string;
  icon: LucideIcon;
}

const navigationGroups: {
  title: string;
  items: NavigationItem[];
}[] = [
  {
    title: "RESTAURANT",
    items: [
      {
        id: "general",
        label: "General",
        description: "Restaurant profile and preferences",
        icon: Store,
      },
      {
        id: "branches",
        label: "Branches",
        description: "Manage restaurant locations",
        icon: GitBranch,
      },
      {
        id: "business",
        label: "Business",
        description: "Business information",
        icon: Building2,
      },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      {
        id: "pos",
        label: "Point of Sale",
        description: "POS configuration",
        icon: Monitor,
      },
      {
        id: "orders",
        label: "Orders",
        description: "Order preferences",
        icon: ShoppingBag,
      },
      {
        id: "tables",
        label: "Tables",
        description: "Table management",
        icon: Table2,
      },
      {
        id: "kitchen",
        label: "Kitchen",
        description: "Kitchen and printing preferences",
        icon: ChefHat,
      },
    ],
  },
  {
    title: "BILLING",
    items: [
      {
        id: "tax",
        label: "Taxes",
        description: "Tax configuration",
        icon: Receipt,
      },
      {
        id: "payments",
        label: "Payments",
        description: "Payment methods",
        icon: CreditCard,
      },
      {
        id: "receipts",
        label: "Receipts",
        description: "Receipt preferences",
        icon: FileText,
      },
      {
        id: "print-design",
        label: "Print Design",
        description: "Design KOT and invoices",
        icon: Printer,
      },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      {
        id: "staff",
        label: "Staff",
        description: "Staff management",
        icon: Users,
      },
      {
        id: "permissions",
        label: "Permissions",
        description: "Roles and access",
        icon: ShieldCheck,
      },
      {
        id: "notifications",
        label: "Notifications",
        description: "Notification preferences",
        icon: Bell,
      },
      {
        id: "subscription",
        label: "Subscription",
        description: "Plan and billing",
        icon: Crown,
      },
    ],
  },
  {
    title: "PERSONAL",
    items: [
      {
        id: "security",
        label: "Security",
        description: "Account security",
        icon: LockKeyhole,
      },
      {
        id: "account",
        label: "My Account",
        description: "Personal account details",
        icon: UserRound,
      },
    ],
  },
];

interface SettingsNavigationProps {
  activeSection: SettingsSection;
  onSectionChange: (section: SettingsSection) => void;
  className?: string;
}

export function SettingsNavigation({
  activeSection,
  onSectionChange,
  className = "",
}: SettingsNavigationProps) {
  return (
    <nav
      aria-label="Settings navigation"
      className={`w-full min-w-0 max-w-full lg:px-3 ${className}`}
    >
      {/* Mobile navigation */}
      <div className="flex w-full min-w-0 gap-2 overflow-x-auto pb-3 lg:hidden">
        {navigationGroups.flatMap((group) =>
          group.items.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSectionChange(item.id)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--ink)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          }),
        )}
      </div>

      {/* Desktop sidebar */}
      <div className="hidden min-w-0 space-y-6 lg:block">
        {navigationGroups.map((group) => (
          <div key={group.title} className="min-w-0">
            <p className="mb-2 truncate px-2 text-[10px] font-semibold tracking-[0.12em] text-[var(--subtle)]">
              {group.title}
            </p>

            <div className="min-w-0 space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSectionChange(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`group flex w-full min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left transition ${
                      active
                        ? "bg-[var(--surface-raised)] text-[var(--ink)]"
                        : "text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        active
                          ? "text-[var(--accent)]"
                          : "text-[var(--subtle)] group-hover:text-[var(--accent)]"
                      }`}
                    />

                    <span className="min-w-0 flex-1 overflow-hidden">
                      <span className="block truncate text-sm font-medium">
                        {item.label}
                      </span>

                      <span className="mt-0.5 block truncate text-[11px] text-[var(--subtle)]">
                        {item.description}
                      </span>
                    </span>

                    {active && (
                      <span className="h-5 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </nav>
  );
}
