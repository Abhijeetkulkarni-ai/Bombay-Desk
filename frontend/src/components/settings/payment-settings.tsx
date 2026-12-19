
"use client";

import {
  CreditCard,
  Banknote,
  Smartphone,
  Wallet,
} from "lucide-react";

import {
  SettingsCard,
  SettingsToggle,
  SectionHeading,
} from "./settings-ui";

export interface PaymentSettingsData {
  enableCash: boolean;
  enableUPI: boolean;
  enableCard: boolean;
  enableWallet: boolean;
  requirePaymentConfirmation: boolean;
  allowPartialPayments: boolean;
}

interface PaymentSettingsProps {
  data: PaymentSettingsData;
  onChange: (field: keyof PaymentSettingsData, value: boolean) => void;
  disabled?: boolean;
}

const paymentMethods = [
  {
    key: "enableCash" as const,
    label: "Cash",
    description: "Accept cash payments at the restaurant.",
    icon: Banknote,
  },
  {
    key: "enableUPI" as const,
    label: "UPI",
    description: "Accept UPI payments through supported applications.",
    icon: Smartphone,
  },
  {
    key: "enableCard" as const,
    label: "Credit and debit cards",
    description: "Accept card payments through your payment terminal.",
    icon: CreditCard,
  },
  {
    key: "enableWallet" as const,
    label: "Digital wallets",
    description: "Accept supported digital wallet payments.",
    icon: Wallet,
  },
];

export function PaymentSettings({
  data,
  onChange,
  disabled = false,
}: PaymentSettingsProps) {
  return (
    <div className="space-y-5">
      <SectionHeading
        title="Payment settings"
        description="Manage the payment methods available to your restaurant."
      />

      <SettingsCard
        title="Accepted payment methods"
        description="Enable or disable payment methods supported by your restaurant."
      >
        <div className="divide-y divide-[var(--border)]">
          {paymentMethods.map((method) => {
            const Icon = method.icon;

            return (
              <div
                key={method.key}
                className="flex items-center gap-3 py-3"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-raised)] text-[var(--accent)]">
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--ink)]">
                    {method.label}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {method.description}
                  </p>
                </div>

                <SettingsToggle
                  label=""
                  checked={data[method.key]}
                  onChange={(value) => onChange(method.key, value)}
                  disabled={disabled}
                />
              </div>
            );
          })}
        </div>
      </SettingsCard>

      <SettingsCard
        title="Payment preferences"
        description="Configure additional payment handling behavior."
      >
        <div className="divide-y divide-[var(--border)]">
          <SettingsToggle
            label="Require payment confirmation"
            description="Require confirmation before marking a payment as completed."
            checked={data.requirePaymentConfirmation}
            onChange={(value) =>
              onChange("requirePaymentConfirmation", value)
            }
            disabled={disabled}
          />

          <SettingsToggle
            label="Allow partial payments"
            description="Allow a bill to be settled through multiple payments."
            checked={data.allowPartialPayments}
            onChange={(value) =>
              onChange("allowPartialPayments", value)
            }
            disabled={disabled}
          />
        </div>
      </SettingsCard>
    </div>
  );
}
