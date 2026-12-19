"use client";

import {
  CreditCard,
  CalendarDays,
  CheckCircle2,
  Crown,
} from "lucide-react";

import {
  SettingsCard,
  SectionHeading,
} from "./settings-ui";

export interface SubscriptionSettingsData {
  planName: string;
  planStatus: string;
  billingCycle: string;
  nextBillingDate: string;
  amount: number;
  currency: string;
}

interface SubscriptionSettingsProps {
  data: SubscriptionSettingsData;
  onManageSubscription?: () => void;
  disabled?: boolean;
}

export function SubscriptionSettings({
  data,
  onManageSubscription,
  disabled = false,
}: SubscriptionSettingsProps) {
  const formattedAmount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: data.currency || "INR",
    maximumFractionDigits: 2,
  }).format(data.amount);

  return (
    <div>
      <SectionHeading
        title="Subscription"
        description="View your current Bombay Desk subscription information."
      />

      <SettingsCard
        title="Current plan"
        description="Your subscription overview."
      >
        <div className="flex items-start gap-4 rounded-lg bg-[#f1f5ef] p-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white text-[#527642]">
            <Crown className="h-6 w-6" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wide text-[#879188]">
              Active plan
            </p>
            <h3 className="mt-1 text-lg font-semibold text-[#244d3b]">
              {data.planName || "No plan information"}
            </h3>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-[#527642]">
              <CheckCircle2 className="h-4 w-4" />
              <span>{data.planStatus || "Status unavailable"}</span>
            </div>
          </div>
        </div>
      </SettingsCard>

      <SettingsCard
        title="Billing information"
        description="Review your subscription billing details."
      >
        <div className="divide-y divide-[#edf0eb]">
          <div className="flex items-center justify-between gap-4 py-3">
            <span className="text-sm text-[#879188]">Subscription amount</span>
            <span className="text-sm font-semibold text-[#34483a]">
              {formattedAmount}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <span className="text-sm text-[#879188]">Billing cycle</span>
            <span className="text-sm font-medium text-[#34483a]">
              {data.billingCycle || "Not available"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <span className="flex items-center gap-2 text-sm text-[#879188]">
              <CalendarDays className="h-4 w-4" />
              Next billing date
            </span>
            <span className="text-sm font-medium text-[#34483a]">
              {data.nextBillingDate || "Not available"}
            </span>
          </div>
        </div>
      </SettingsCard>

      <SettingsCard
        title="Manage subscription"
        description="Manage your plan and billing through the subscription service."
      >
        <button
          type="button"
          onClick={onManageSubscription}
          disabled={disabled || !onManageSubscription}
          className="inline-flex items-center gap-2 rounded-lg bg-[#527642] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#436236] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CreditCard className="h-4 w-4" />
          Manage subscription
        </button>
      </SettingsCard>
    </div>
  );
}
