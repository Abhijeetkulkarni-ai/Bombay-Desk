"use client";

import {
  Bell,
  Building2,
  Check,
  ChevronRight,
  CreditCard,
  FileText,
  KeyRound,
  Laptop,
  Lock,
  Receipt,
  RefreshCw,
  Printer,
  Save,
  Settings2,
  ShieldCheck,
  Store,
  Table2,
  Utensils,
  Users,
  WalletCards,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  createBranch,
  deleteBranch,
  getBranches,
  getKitchenSettings,
  getSettings,
  RestaurantSettings,
  updateBranch,
  updateKitchenSettings,
  updateSettings,
  type Branch as ApiBranch,
  type KitchenPrintSettings as ApiKitchenPrintSettings,
  type SettingsResponse,
} from "@/lib/api/settings";

type SettingsSection =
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
  | "staff"
  | "permissions"
  | "notifications"
  | "subscription"
  | "security"
  | "account";

type AppSettings = {
  language: string;

  pos: {
    autoPrint: boolean;
    soundAlerts: boolean;
    openDrawer: boolean;
    allowDiscounts: boolean;
    showOrderNumber: boolean;
    defaultOrderType: string;
    defaultPayment: string;
  };

  orders: {
    autoAcceptOrders: boolean;
    enableReservations: boolean;
    orderNumberPrefix: string;
    startOrderNumber: string;
  };

  tables: {
    defaultCapacity: number;
    allowReservations: boolean;
    showTableStatus: boolean;
  };

  kitchen: {
    soundAlerts: boolean;
    showCookingTime: boolean;
  };

  tax: {
    gstEnabled: boolean;
    gstNumber: string;
    inclusiveTax: boolean;
  };

  payments: {
    cashEnabled: boolean;
    cardEnabled: boolean;
    upiEnabled: boolean;
  };

  receipts: {
    showRestaurantName: boolean;
    showAddress: boolean;
    showPhone: boolean;
    showGst: boolean;
  };

  notifications: {
    emailNotifications: boolean;
    orderNotifications: boolean;
    lowStockNotifications: boolean;
  };
};

type BranchForm = {
  name: string;
  code: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
};

type Branch = ApiBranch;
type KitchenPrintSettings = ApiKitchenPrintSettings;

const EMPTY_BRANCH_FORM: BranchForm = {
  name: "",
  code: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};

const EMPTY_SETTINGS: AppSettings = {
  language: "",
  pos: {
    autoPrint: false,
    soundAlerts: false,
    openDrawer: false,
    allowDiscounts: false,
    showOrderNumber: false,
    defaultOrderType: "",
    defaultPayment: "",
  },
  orders: {
    autoAcceptOrders: false,
    enableReservations: false,
    orderNumberPrefix: "",
    startOrderNumber: "",
  },
  tables: {
    defaultCapacity: 0,
    allowReservations: false,
    showTableStatus: false,
  },
  kitchen: {
    soundAlerts: false,
    showCookingTime: false,
  },
  tax: {
    gstEnabled: false,
    gstNumber: "",
    inclusiveTax: false,
  },
  payments: {
    cashEnabled: false,
    cardEnabled: false,
    upiEnabled: false,
  },
  receipts: {
    showRestaurantName: false,
    showAddress: false,
    showPhone: false,
    showGst: false,
  },
  notifications: {
    emailNotifications: false,
    orderNotifications: false,
    lowStockNotifications: false,
  },
};

const sections: {
  group: string;
  items: {
    id: SettingsSection;
    label: string;
    description: string;
    icon: React.ComponentType<{
      size?: number;
      strokeWidth?: number;
    }>;
  }[];
}[] = [
    {
      group: "Restaurant",
      items: [
        {
          id: "general",
          label: "General",
          description:
            "Restaurant profile and preferences",
          icon: Store,
        },
        {
          id: "branches",
          label: "Branches",
          description:
            "Manage locations",
          icon: Building2,
        },
        {
          id: "business",
          label: "Business Information",
          description:
            "Legal and contact details",
          icon: FileText,
        },
      ],
    },

    {
      group: "Operations",
      items: [
        {
          id: "pos",
          label: "POS",
          description:
            "Point of sale preferences",
          icon: Laptop,
        },
        {
          id: "orders",
          label: "Orders",
          description:
            "Order workflow settings",
          icon: Utensils,
        },
        {
          id: "tables",
          label: "Tables",
          description:
            "Floor and table settings",
          icon: Table2,
        },
        {
          id: "kitchen",
          label: "Kitchen",
          description:
            "Kitchen display settings",
          icon: Settings2,
        },
      ],
    },

    {
      group: "Finance",
      items: [
        {
          id: "tax",
          label: "Taxes & Billing",
          description:
            "Tax and billing configuration",
          icon: Receipt,
        },
        {
          id: "payments",
          label: "Payments",
          description:
            "Payment methods",
          icon: CreditCard,
        },
        {
          id: "receipts",
          label: "Receipts",
          description:
            "Receipt and invoice settings",
          icon: FileText,
        },
      ],
    },

    {
      group: "Team",
      items: [
        {
          id: "staff",
          label: "Staff & Roles",
          description:
            "Manage team access",
          icon: Users,
        },
        {
          id: "permissions",
          label: "Permissions",
          description:
            "Role permissions",
          icon: ShieldCheck,
        },
      ],
    },

    {
      group: "Communication",
      items: [
        {
          id: "notifications",
          label: "Notifications",
          description:
            "Alerts and notifications",
          icon: Bell,
        },
      ],
    },

    {
      group: "Account",
      items: [
        {
          id: "subscription",
          label: "Subscription",
          description:
            "Plan and billing",
          icon: WalletCards,
        },
        {
          id: "security",
          label: "Security",
          description:
            "Password and sessions",
          icon: Lock,
        },
        {
          id: "account",
          label: "Account",
          description:
            "Your account preferences",
          icon: KeyRound,
        },
      ],
    },
  ];

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (
    value: boolean,
  ) => void;
}) {
  return (
    <button
      type="button"
      onClick={() =>
        onChange(!checked)
      }
      className={`relative h-6 w-11 rounded-full transition ${checked
        ? "bg-[#246b45]"
        : "bg-[#d8dfd9]"
        }`}
      aria-pressed={checked}
    >
      <span
        className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${checked
          ? "left-6"
          : "left-1"
          }`}
      />
    </button>
  );
}

function Field({
  label,
  value,
  placeholder,
  type = "text",
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  type?: string;
  onChange: (
    value: string,
  ) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-[#27332c]">
        {label}
      </span>

      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) =>
          onChange(
            event.target.value,
          )
        }
        className="h-11 w-full rounded-xl border border-[#dfe6e1] bg-white px-4 text-sm text-[#17231d] outline-none transition focus:border-[#246b45] focus:ring-4 focus:ring-[#246b45]/10"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (
    value: string,
  ) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-[#27332c]">
        {label}
      </span>

      <select
        value={value}
        onChange={(event) =>
          onChange(
            event.target.value,
          )
        }
        className="h-11 w-full rounded-xl border border-[#dfe6e1] bg-white px-4 text-sm text-[#17231d] outline-none focus:border-[#246b45] focus:ring-4 focus:ring-[#246b45]/10"
      >
        {options.map(
          (option) => (
            <option
              key={option}
              value={option}
            >
              {option}
            </option>
          ),
        )}
      </select>
    </label>
  );
}

function SettingToggle({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (
    value: boolean,
  ) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-5 rounded-2xl border border-[#e1e7e1] bg-white p-5">
      <div>
        <p className="text-sm font-semibold text-[#26342c]">
          {title}
        </p>

        <p className="mt-1 max-w-2xl text-xs leading-5 text-[#87928b]">
          {description}
        </p>
      </div>

      <Toggle
        checked={checked}
        onChange={onChange}
      />
    </div>
  );
}

function SectionTitle({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2 className="text-lg font-semibold tracking-[-0.03em]">
        {title}
      </h2>

      <p className="mt-1 text-sm leading-6 text-[#7b877e]">
        {description}
      </p>
    </div>
  );
}

export default function SettingsPage() {
  const [
    activeSection,
    setActiveSection,
  ] = useState<SettingsSection>(
    "general",
  );

  const [data, setData] =
    useState<RestaurantSettings | null>(
      null,
    );

  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchForm, setBranchForm] = useState<BranchForm>(EMPTY_BRANCH_FORM);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [showBranchForm, setShowBranchForm] = useState(false);
  const [branchSaving, setBranchSaving] = useState(false);

  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);
  const [kitchenPrintSettings, setKitchenPrintSettings] =
    useState<KitchenPrintSettings | null>(null);
  const [kitchenSettingsLoading, setKitchenSettingsLoading] = useState(false);
  const [kitchenSettingsSaving, setKitchenSettingsSaving] = useState(false);

  const [
    settings,
    setSettings,
  ] =
    useState<AppSettings>(
      EMPTY_SETTINGS,
    );

  const [
    restaurantName,
    setRestaurantName,
  ] = useState("");

  const [phone, setPhone] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [address, setAddress] =
    useState("");

  const [city, setCity] =
    useState("");

  const [state, setState] =
    useState("");

  const [country, setCountry] =
    useState("");

  const [currency, setCurrency] =
    useState("");

  const [timezone, setTimezone] =
    useState("");

  const [gstNumber, setGstNumber] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [saved, setSaved] =
    useState(false);

  const [error, setError] =
    useState("");

  /* ---------------------------------------------------------------------- */
  /* Load                                                                    */
  /* ---------------------------------------------------------------------- */

  async function loadBranches() {
    const result = await getBranches();
    setBranches(result.branches ?? []);
  }

  async function loadKitchenPrintSettings(branchId: string) {
    setKitchenSettingsLoading(true);

    try {
      const result = await getKitchenSettings(branchId);

      setKitchenPrintSettings(result.settings);
    } finally {
      setKitchenSettingsLoading(false);
    }
  }

  async function updateKitchenPrintSetting(
    key: keyof Pick<
      KitchenPrintSettings,
      "auto_print_kot" | "manual_print_kot" | "kot_copies" | "print_preview"
    >,
    value: boolean | number,
  ) {
    if (!activeBranchId) {
      setError("Please select a branch first.");
      return;
    }

    const previous = kitchenPrintSettings;

    setKitchenSettingsSaving(true);
    setError("");

    setKitchenPrintSettings((current) =>
      current
        ? { ...current, [key]: value }
        : current,
    );

    try {
      const result = await updateKitchenSettings(activeBranchId, {
        [key]: value,
      });

      setKitchenPrintSettings(result.settings);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1800);
    } catch (err) {
      setKitchenPrintSettings(previous);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save kitchen settings.",
      );
    } finally {
      setKitchenSettingsSaving(false);
    }
  }

  async function loadSettings() {
    try {
      setLoading(true);
      setError("");

      const result =
        await getSettings();

      setData(result);

      setRestaurantName(
        result.restaurant.name ??
        "",
      );

      setPhone(
        result.restaurant.phone ??
        "",
      );

      setEmail(
        result.restaurant.email ??
        "",
      );

      setAddress(
        result.restaurant.address ??
        "",
      );

      setCity(
        result.restaurant.city ??
        "",
      );

      setState(
        result.restaurant.state ??
        "",
      );

      setCountry(
        result.restaurant.country ?? "",
      );

      setCurrency(
        result.restaurant.currency ?? "",
      );

      setTimezone(
        result.restaurant.timezone ?? "",
      );

      const remote =
        result.settings ?? {};

      setSettings({
        ...EMPTY_SETTINGS,

        ...remote,

        pos: {
          ...EMPTY_SETTINGS.pos,
          ...(remote.pos ?? {}),
        },

        orders: {
          ...EMPTY_SETTINGS.orders,
          ...(remote.orders ?? {}),
        },

        tables: {
          ...EMPTY_SETTINGS.tables,
          ...(remote.tables ?? {}),
        },

        kitchen: {
          ...EMPTY_SETTINGS.kitchen,
          ...(remote.kitchen ?? {}),
        },

        tax: {
          ...EMPTY_SETTINGS.tax,
          ...(remote.tax ?? {}),
        },

        payments: {
          ...EMPTY_SETTINGS.payments,
          ...(remote.payments ?? {}),
        },

        receipts: {
          ...EMPTY_SETTINGS.receipts,
          ...(remote.receipts ?? {}),
        },

        notifications: {
          ...EMPTY_SETTINGS.notifications,
          ...(remote.notifications ?? {}),
        },
      });

      setGstNumber(
        String(
          (
            remote.tax as
            | {
              gstNumber?: string;
            }
            | undefined
          )?.gstNumber ??
          "",
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load settings.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return;

    const resolveBranch = () => {
      const branchId = window.localStorage.getItem("active_branch_id");
      setActiveBranchId(branchId);
    };

    const handleBranchChange = (event: Event) => {
      const customEvent = event as CustomEvent<{ branchId?: string }>;
      const branchId =
        customEvent.detail?.branchId ??
        window.localStorage.getItem("active_branch_id");

      setActiveBranchId(branchId);
      setKitchenPrintSettings(null);
    };

    resolveBranch();

    window.addEventListener("branch-changed", handleBranchChange);
    window.addEventListener("storage", resolveBranch);

    void Promise.all([loadSettings(), loadBranches()]).catch((err) => {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load settings.",
      );
    });

    return () => {
      window.removeEventListener("branch-changed", handleBranchChange);
      window.removeEventListener("storage", resolveBranch);
    };
  }, []);

  useEffect(() => {
    if (!activeBranchId) {
      setKitchenPrintSettings(null);
      return;
    }

    void loadKitchenPrintSettings(activeBranchId).catch((err) => {
      setKitchenPrintSettings(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load kitchen settings.",
      );
    });
  }, [activeBranchId]);

  /* ---------------------------------------------------------------------- */
  /* Save                                                                    */
  /* ---------------------------------------------------------------------- */

  async function handleSave() {
    try {
      setSaving(true);
      setSaved(false);
      setError("");

      const nextSettings: AppSettings = {
        ...settings,

        tax: {
          ...settings.tax,
          gstNumber,
        },
      };

      const result =
        await updateSettings({
          restaurant: {
            name: restaurantName.trim(),
            phone:
              phone.trim() || null,
            email:
              email.trim() || null,
            address:
              address.trim() || null,
            city:
              city.trim() || null,
            state:
              state.trim() || null,
            country:
              country.trim() || null,
            currency,
            timezone,
          },

          settings:
            nextSettings as unknown as Record<
              string,
              unknown
            >,
        });

      setData((current) =>
        current
          ? {
            ...current,
            restaurant: result.restaurant ?? current.restaurant,
            settings: result.settings ?? current.settings,
          }
          : current,
      );

      setSettings(
        nextSettings,
      );

      setSaved(true);

      window.setTimeout(() => {
        setSaved(false);
      }, 3000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save settings.",
      );
    } finally {
      setSaving(false);
    }
  }

  const activeItem =
    useMemo(
      () =>
        sections
          .flatMap(
            (group) =>
              group.items,
          )
          .find(
            (item) =>
              item.id ===
              activeSection,
          ),
      [activeSection],
    );

  /* ---------------------------------------------------------------------- */
  /* Loading                                                                 */
  /* ---------------------------------------------------------------------- */

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f6f8f5]">
        <div className="flex min-h-screen items-center justify-center">
          <div className="flex items-center gap-3 rounded-2xl border border-[#e0e6df] bg-white px-5 py-4 text-sm font-medium text-[#526159] shadow-sm">
            <RefreshCw
              size={16}
              className="animate-spin"
            />
            Loading restaurant settings...
          </div>
        </div>
      </main>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* UI                                                                       */
  /* ---------------------------------------------------------------------- */

  return (
    <main className="min-h-screen bg-[#f6f8f5] text-[#17231d]">
      <div className="w-full p-5 sm:p-8">
        {/* Header */}

        <div className="mb-7 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6d786f]">
              <Settings2 size={14} />

              Workspace

              <ChevronRight size={13} />

              Settings
            </div>

            <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              Settings
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#758178]">
              Manage your restaurant,
              POS, operations, payments,
              team and account
              preferences from one
              place.
            </p>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#17231d] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#246b45] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <RefreshCw
                size={17}
                className="animate-spin"
              />
            ) : saved ? (
              <Check size={17} />
            ) : (
              <Save size={17} />
            )}

            {saving
              ? "Saving..."
              : saved
                ? "Changes Saved"
                : "Save Changes"}
          </button>
        </div>

        {/* Success */}

        {saved && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-[#cfe1d4] bg-[#edf7ef] px-4 py-3 text-sm font-medium text-[#246b45]">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#246b45] text-white">
              <Check size={15} />
            </div>

            Your restaurant
            settings have been
            saved successfully.
          </div>
        )}

        {/* Error */}

        {error && (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-[290px_minmax(0,1fr)]">
          {/* Settings navigation */}

          <aside className="h-fit rounded-3xl border border-[#e0e6df] bg-white p-3 shadow-[0_8px_30px_rgba(20,40,28,0.04)]">
            <div className="px-3 pb-3 pt-2">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#8a958c]">
                Configuration
              </p>
            </div>

            <div className="space-y-5">
              {sections.map(
                (group) => (
                  <div
                    key={
                      group.group
                    }
                  >
                    <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#a0aaa3]">
                      {group.group}
                    </p>

                    <div className="space-y-1">
                      {group.items.map(
                        (item) => {
                          const Icon =
                            item.icon;

                          const active =
                            activeSection ===
                            item.id;

                          return (
                            <button
                              key={
                                item.id
                              }
                              type="button"
                              onClick={() =>
                                setActiveSection(
                                  item.id,
                                )
                              }
                              className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition ${active
                                ? "bg-[#edf5ef] text-[#246b45]"
                                : "text-[#58665e] hover:bg-[#f7f9f7]"
                                }`}
                            >
                              <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${active
                                  ? "bg-[#dcebdc]"
                                  : "bg-[#f4f6f4]"
                                  }`}
                              >
                                <Icon
                                  size={
                                    16
                                  }
                                />
                              </span>

                              <span className="min-w-0 flex-1">
                                <span className="block text-xs font-semibold">
                                  {
                                    item.label
                                  }
                                </span>

                                <span className="mt-0.5 block truncate text-[10px] text-[#929c95]">
                                  {
                                    item.description
                                  }
                                </span>
                              </span>
                            </button>
                          );
                        },
                      )}
                    </div>
                  </div>
                ),
              )}
            </div>
          </aside>

          {/* Main settings */}

          <section className="min-w-0">
            <div className="rounded-3xl border border-[#e0e6df] bg-white p-6 shadow-[0_8px_30px_rgba(20,40,28,0.04)] sm:p-8">
              <div className="mb-8 flex items-start justify-between gap-5 border-b border-[#edf0ed] pb-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8a958c]">
                    {
                      activeItem?.label
                    }
                  </p>

                  <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em]">
                    {
                      activeItem?.label
                    }
                  </h2>

                  <p className="mt-2 text-sm text-[#7b877e]">
                    {
                      activeItem?.description
                    }
                  </p>
                </div>
              </div>

              {/* GENERAL */}

              {activeSection ===
                "general" && (
                  <div className="space-y-6">
                    <SectionTitle
                      title="Restaurant profile"
                      description="These details are stored directly against your restaurant."
                    />

                    <div className="grid gap-5 md:grid-cols-2">
                      <Field
                        label="Restaurant name"
                        value={
                          restaurantName
                        }
                        onChange={
                          setRestaurantName
                        }
                      />

                      <Field
                        label="Business phone"
                        value={
                          phone
                        }
                        onChange={
                          setPhone
                        }
                      />

                      <Field
                        label="Business email"
                        value={
                          email
                        }
                        type="email"
                        onChange={
                          setEmail
                        }
                      />

                      <SelectField
                        label="Currency"
                        value={
                          currency
                        }
                        options={currency ? [currency] : []}
                        onChange={
                          setCurrency
                        }
                      />

                      <SelectField
                        label="Timezone"
                        value={
                          timezone
                        }
                        options={timezone ? [timezone] : []}
                        onChange={
                          setTimezone
                        }
                      />

                      <SelectField
                        label="Language"
                        value={
                          settings.language
                        }
                        options={settings.language ? [settings.language] : []}
                        onChange={(
                          value,
                        ) =>
                          setSettings(
                            (
                              current,
                            ) => ({
                              ...current,
                              language:
                                value,
                            }),
                          )
                        }
                      />
                    </div>

                    <Field
                      label="Address"
                      value={
                        address
                      }
                      onChange={
                        setAddress
                      }
                    />

                    <div className="grid gap-5 md:grid-cols-3">
                      <Field
                        label="City"
                        value={
                          city
                        }
                        onChange={
                          setCity
                        }
                      />

                      <Field
                        label="State"
                        value={
                          state
                        }
                        onChange={
                          setState
                        }
                      />

                      <Field
                        label="Country"
                        value={
                          country
                        }
                        onChange={
                          setCountry
                        }
                      />
                    </div>
                  </div>
                )}

              {/* BRANCHES */}

              {activeSection === "branches" && (
                <div className="space-y-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <SectionTitle
                      title="Branches"
                      description="Create and manage multiple restaurant locations. Each branch can have its own tables, orders, kitchen and staff."
                    />

                    <button
                      type="button"
                      onClick={() => {
                        setEditingBranchId(null);
                        setBranchForm(EMPTY_BRANCH_FORM);
                        setShowBranchForm(true);
                      }}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#246b45] px-4 text-xs font-semibold text-white transition hover:bg-[#1d5939]"
                    >
                      <Building2 size={15} />
                      Add Branch
                    </button>
                  </div>

                  <div className="rounded-2xl border border-[#dce8df] bg-[#f7fbf8] p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e1efe5] text-[#246b45]">
                        <Store size={16} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#294037]">
                          Branch-based operations
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#718078]">
                          Your restaurant can have multiple locations. Orders,
                          tables and kitchen operations should use the selected
                          branch.
                        </p>
                      </div>
                    </div>
                  </div>

                  {showBranchForm && (
                    <div className="rounded-2xl border border-[#dfe7e1] bg-[#fafcfb] p-5">
                      <div className="mb-5 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-base font-semibold text-[#26362d]">
                            {editingBranchId ? "Edit branch" : "Create branch"}
                          </p>
                          <p className="mt-1 text-xs text-[#89958f]">
                            {editingBranchId
                              ? "Update this branch's information."
                              : "Add a new location to your restaurant."}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingBranchId(null);
                            setBranchForm(EMPTY_BRANCH_FORM);
                            setShowBranchForm(false);
                          }}
                          className="text-xs font-semibold text-[#77847d] hover:text-[#246b45]"
                        >
                          Close
                        </button>
                      </div>

                      <div className="grid gap-5 md:grid-cols-2">
                        <Field
                          label="Branch name"
                          value={branchForm.name}
                          placeholder="e.g. Panvel Main Branch"
                          onChange={(value) =>
                            setBranchForm((current) => ({
                              ...current,
                              name: value,
                            }))
                          }
                        />

                        <Field
                          label="Branch code"
                          value={branchForm.code}
                          placeholder="e.g. PANVEL01"
                          onChange={(value) =>
                            setBranchForm((current) => ({
                              ...current,
                              code: value.toUpperCase(),
                            }))
                          }
                        />

                        <Field
                          label="Phone"
                          value={branchForm.phone}
                          onChange={(value) =>
                            setBranchForm((current) => ({
                              ...current,
                              phone: value,
                            }))
                          }
                        />

                        <Field
                          label="City"
                          value={branchForm.city}
                          onChange={(value) =>
                            setBranchForm((current) => ({
                              ...current,
                              city: value,
                            }))
                          }
                        />

                        <Field
                          label="State"
                          value={branchForm.state}
                          onChange={(value) =>
                            setBranchForm((current) => ({
                              ...current,
                              state: value,
                            }))
                          }
                        />

                        <Field
                          label="Pincode"
                          value={branchForm.pincode}
                          onChange={(value) =>
                            setBranchForm((current) => ({
                              ...current,
                              pincode: value,
                            }))
                          }
                        />
                      </div>

                      <div className="mt-5">
                        <Field
                          label="Address"
                          value={branchForm.address}
                          onChange={(value) =>
                            setBranchForm((current) => ({
                              ...current,
                              address: value,
                            }))
                          }
                        />
                      </div>

                      <div className="mt-5 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBranchId(null);
                            setBranchForm(EMPTY_BRANCH_FORM);
                            setShowBranchForm(false);
                          }}
                          className="h-10 rounded-xl border border-[#dfe6e1] bg-white px-4 text-xs font-semibold text-[#66746c]"
                        >
                          Cancel
                        </button>

                        <button
                          type="button"
                          disabled={branchSaving || !branchForm.name.trim()}
                          onClick={async () => {
                            try {
                              setBranchSaving(true);
                              setError("");

                              const payload = {
                                name: branchForm.name.trim(),
                                code: branchForm.code.trim() || undefined,
                                phone: branchForm.phone.trim() || null,
                                address: branchForm.address.trim() || null,
                                city: branchForm.city.trim() || null,
                                state: branchForm.state.trim() || null,
                                pincode: branchForm.pincode.trim() || null,
                              };

                              if (editingBranchId) {
                                const result = await updateBranch(editingBranchId, payload);

                                setBranches((current) =>
                                  current.map((item) =>
                                    item.id === editingBranchId
                                      ? result.branch
                                      : item,
                                  ),
                                );
                              } else {
                                const result = await createBranch(payload);

                                setBranches((current) => [
                                  ...current,
                                  result.branch,
                                ]);
                              }

                              setEditingBranchId(null);
                              setBranchForm(EMPTY_BRANCH_FORM);
                              setShowBranchForm(false);
                              setSaved(true);
                              window.setTimeout(() => setSaved(false), 2500);
                            } catch (err) {
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : "Unable to save branch.",
                              );
                            } finally {
                              setBranchSaving(false);
                            }
                          }}
                          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#246b45] px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {branchSaving ? (
                            <RefreshCw size={14} className="animate-spin" />
                          ) : (
                            <Save size={14} />
                          )}
                          {branchSaving
                            ? "Saving..."
                            : editingBranchId
                              ? "Update Branch"
                              : "Create Branch"}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-3">
                    {branches.length ? (
                      branches.map((branch) => (
                        <div
                          key={branch.id}
                          className="rounded-2xl border border-[#e1e7e1] bg-white p-5"
                        >
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                            <div className="flex items-start gap-3">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf5ef] text-[#246b45]">
                                <Building2 size={18} />
                              </div>

                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-base font-semibold text-[#26362d]">
                                    {branch.name}
                                  </p>
                                  <span
                                    className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${branch.is_active
                                      ? "bg-[#e9f5ed] text-[#28764f]"
                                      : "bg-[#f1f3f2] text-[#7c8781]"
                                      }`}
                                  >
                                    {branch.is_active ? "Active" : "Inactive"}
                                  </span>
                                </div>

                                <p className="mt-1 text-xs text-[#89958f]">
                                  {branch.code || "No code"}
                                  {branch.city ? ` · ${branch.city}` : ""}
                                  {branch.state ? `, ${branch.state}` : ""}
                                </p>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBranchId(branch.id);
                                  setShowBranchForm(true);
                                  setBranchForm({
                                    name: branch.name,
                                    code: branch.code ?? "",
                                    phone: branch.phone ?? "",
                                    address: branch.address ?? "",
                                    city: branch.city ?? "",
                                    state: branch.state ?? "",
                                    pincode: branch.pincode ?? "",
                                  });
                                }}
                                className="h-9 rounded-xl border border-[#dfe6e1] bg-white px-3 text-xs font-semibold text-[#5e6c64] hover:bg-[#f7f9f8]"
                              >
                                Edit
                              </button>

                              {branch.is_active && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (
                                      !window.confirm(
                                        `Deactivate ${branch.name}?`,
                                      )
                                    ) {
                                      return;
                                    }

                                    try {
                                      setError("");
                                      await deleteBranch(branch.id);

                                      setBranches((current) =>
                                        current.map((item) =>
                                          item.id === branch.id
                                            ? { ...item, is_active: false }
                                            : item,
                                        ),
                                      );
                                    } catch (err) {
                                      setError(
                                        err instanceof Error
                                          ? err.message
                                          : "Unable to deactivate branch.",
                                      );
                                    }
                                  }}
                                  className="h-9 rounded-xl border border-[#f0d8d3] bg-[#fff8f6] px-3 text-xs font-semibold text-[#a45a4b] hover:bg-[#fff1ed]"
                                >
                                  Deactivate
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="mt-5 grid gap-3 sm:grid-cols-3">
                            <div className="rounded-xl bg-[#fafcfb] p-3">
                              <p className="text-[10px] uppercase tracking-[0.1em] text-[#9aa39e]">
                                Phone
                              </p>
                              <p className="mt-1 text-xs font-semibold text-[#435148]">
                                {branch.phone || "—"}
                              </p>
                            </div>

                            <div className="rounded-xl bg-[#fafcfb] p-3">
                              <p className="text-[10px] uppercase tracking-[0.1em] text-[#9aa39e]">
                                Address
                              </p>
                              <p className="mt-1 text-xs font-semibold text-[#435148]">
                                {branch.address || "—"}
                              </p>
                            </div>

                            <div className="rounded-xl bg-[#fafcfb] p-3">
                              <p className="text-[10px] uppercase tracking-[0.1em] text-[#9aa39e]">
                                Pincode
                              </p>
                              <p className="mt-1 text-xs font-semibold text-[#435148]">
                                {branch.pincode || "—"}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-2xl border border-dashed border-[#dfe6e1] p-10 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eef5f0] text-[#246b45]">
                          <Building2 size={20} />
                        </div>
                        <p className="mt-4 text-sm font-semibold text-[#34433b]">
                          No branches yet
                        </p>
                        <p className="mt-1 text-xs text-[#8a958f]">
                          Create your first branch to start managing locations.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBranchId(null);
                            setBranchForm(EMPTY_BRANCH_FORM);
                            setShowBranchForm(false);
                          }}
                          className="mt-4 rounded-xl bg-[#246b45] px-4 py-2.5 text-xs font-semibold text-white"
                        >
                          Create first branch
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* BUSINESS */}

              {activeSection ===
                "business" && (
                  <div className="space-y-6">
                    <SectionTitle
                      title="Business information"
                      description="Restaurant legal and business information."
                    />

                    <div className="grid gap-5 md:grid-cols-2">
                      <Field
                        label="Business name"
                        value={
                          restaurantName
                        }
                        onChange={
                          setRestaurantName
                        }
                      />

                      <Field
                        label="Business email"
                        value={
                          email
                        }
                        onChange={
                          setEmail
                        }
                      />

                      <Field
                        label="Business phone"
                        value={
                          phone
                        }
                        onChange={
                          setPhone
                        }
                      />

                      <Field
                        label="GSTIN"
                        value={
                          gstNumber
                        }
                        onChange={
                          setGstNumber
                        }
                      />
                    </div>

                    <Field
                      label="Registered address"
                      value={
                        address
                      }
                      onChange={
                        setAddress
                      }
                    />
                  </div>
                )}

              {/* POS */}

              {activeSection ===
                "pos" && (
                  <div className="space-y-5">
                    <SectionTitle
                      title="POS preferences"
                      description="Configure how your billing counter behaves."
                    />

                    <SettingToggle
                      title="Auto print receipt"
                      description="Automatically print a receipt after successful payment."
                      checked={
                        settings.pos
                          .autoPrint
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            pos: {
                              ...current.pos,
                              autoPrint:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="POS sound alerts"
                      description="Play a sound when orders or payments are completed."
                      checked={
                        settings.pos
                          .soundAlerts
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            pos: {
                              ...current.pos,
                              soundAlerts:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="Open cash drawer"
                      description="Open the cash drawer automatically after cash transactions."
                      checked={
                        settings.pos
                          .openDrawer
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            pos: {
                              ...current.pos,
                              openDrawer:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="Allow discounts"
                      description="Allow authorized staff to apply discounts during billing."
                      checked={
                        settings.pos
                          .allowDiscounts
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            pos: {
                              ...current.pos,
                              allowDiscounts:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="Show order number"
                      description="Display the order number prominently on the billing screen."
                      checked={
                        settings.pos
                          .showOrderNumber
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            pos: {
                              ...current.pos,
                              showOrderNumber:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <div className="grid gap-5 pt-2 md:grid-cols-2">
                      <SelectField
                        label="Default Order Type"
                        value={
                          settings.pos
                            .defaultOrderType
                        }
                        options={settings.pos.defaultOrderType ? [settings.pos.defaultOrderType] : []}
                        onChange={(
                          value,
                        ) =>
                          setSettings(
                            (
                              current,
                            ) => ({
                              ...current,
                              pos: {
                                ...current.pos,
                                defaultOrderType:
                                  value,
                              },
                            }),
                          )
                        }
                      />

                      <SelectField
                        label="Default Payment"
                        value={
                          settings.pos
                            .defaultPayment
                        }
                        options={settings.pos.defaultPayment ? [settings.pos.defaultPayment] : []}
                        onChange={(
                          value,
                        ) =>
                          setSettings(
                            (
                              current,
                            ) => ({
                              ...current,
                              pos: {
                                ...current.pos,
                                defaultPayment:
                                  value,
                              },
                            }),
                          )
                        }
                      />
                    </div>
                  </div>
                )}

              {/* ORDERS */}

              {activeSection ===
                "orders" && (
                  <div className="space-y-5">
                    <SectionTitle
                      title="Order settings"
                      description="Control how new orders are created and processed."
                    />

                    <SettingToggle
                      title="Auto-accept online orders"
                      description="Automatically accept incoming online orders."
                      checked={
                        settings.orders
                          .autoAcceptOrders
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            orders: {
                              ...current.orders,
                              autoAcceptOrders:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="Enable reservations"
                      description="Allow staff to create and manage table reservations."
                      checked={
                        settings.orders
                          .enableReservations
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            orders: {
                              ...current.orders,
                              enableReservations:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <div className="grid gap-5 md:grid-cols-2">
                      <SelectField
                        label="Order Number Prefix"
                        value={
                          settings.orders
                            .orderNumberPrefix
                        }
                        options={settings.orders.orderNumberPrefix ? [settings.orders.orderNumberPrefix] : []}
                        onChange={(
                          value,
                        ) =>
                          setSettings(
                            (
                              current,
                            ) => ({
                              ...current,
                              orders: {
                                ...current.orders,
                                orderNumberPrefix:
                                  value,
                              },
                            }),
                          )
                        }
                      />

                      <SelectField
                        label="Start Order Number"
                        value={
                          settings.orders
                            .startOrderNumber
                        }
                        options={settings.orders.startOrderNumber ? [settings.orders.startOrderNumber] : []}
                        onChange={(
                          value,
                        ) =>
                          setSettings(
                            (
                              current,
                            ) => ({
                              ...current,
                              orders: {
                                ...current.orders,
                                startOrderNumber:
                                  value,
                              },
                            }),
                          )
                        }
                      />
                    </div>
                  </div>
                )}

              {/* TABLES */}

              {activeSection ===
                "tables" && (
                  <div className="space-y-5">
                    <SectionTitle
                      title="Table settings"
                      description="Configure the restaurant floor and table behaviour."
                    />

                    <Field
                      label="Default table capacity"
                      value={String(
                        settings.tables
                          .defaultCapacity,
                      )}
                      type="number"
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            tables: {
                              ...current.tables,
                              defaultCapacity:
                                Number(
                                  value,
                                ) || 1,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="Allow reservations"
                      description="Allow tables to be reserved by staff."
                      checked={
                        settings.tables
                          .allowReservations
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            tables: {
                              ...current.tables,
                              allowReservations:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="Show table status"
                      description="Display available, occupied and reserved states."
                      checked={
                        settings.tables
                          .showTableStatus
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            tables: {
                              ...current.tables,
                              showTableStatus:
                                value,
                            },
                          }),
                        )
                      }
                    />
                  </div>
                )}

              {/* KITCHEN */}

              {activeSection ===
                "kitchen" && (
                  <div className="space-y-5">
                    <SectionTitle
                      title="Kitchen settings"
                      description="Configure KOT printing for the currently selected branch."
                    />

                    <div className="rounded-2xl border border-[#dfe7e1] bg-[#fbfdfb] p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-[#17231d]">
                            Branch
                          </p>
                          <p className="mt-1 text-xs text-[#7b877e]">
                            Kitchen printing settings are saved separately for each branch.
                          </p>
                        </div>

                        <select
                          value={activeBranchId ?? ""}
                          onChange={(event) => {
                            const branchId = event.target.value || null;
                            setActiveBranchId(branchId);

                            if (branchId) {
                              window.localStorage.setItem(
                                "active_branch_id",
                                branchId,
                              );

                              window.dispatchEvent(
                                new CustomEvent("branch-changed", {
                                  detail: { branchId },
                                }),
                              );
                            }
                          }}
                          className="min-w-[220px] rounded-xl border border-[#d8e2da] bg-white px-3 py-2.5 text-sm font-medium text-[#25352c] outline-none focus:border-[#267047]"
                        >
                          <option value="" disabled>
                            Select branch
                          </option>
                          {branches
                            .filter((branch) => branch.is_active)
                            .map((branch) => (
                              <option key={branch.id} value={branch.id}>
                                {branch.name}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>

                    {!activeBranchId ? (
                      <div className="rounded-2xl border border-dashed border-[#d6e0d8] bg-[#fafcfb] p-6 text-center text-sm text-[#7b877e]">
                        Select an active branch to configure its kitchen settings.
                      </div>
                    ) : kitchenSettingsLoading || !kitchenPrintSettings ? (
                      <div className="rounded-2xl border border-[#dfe7e1] bg-white p-6 text-sm text-[#7b877e]">
                        Loading kitchen settings...
                      </div>
                    ) : (
                      <>
                        <SettingToggle
                          title="Automatic KOT printing"
                          description="Automatically print a KOT when a POS order is confirmed for this branch."
                          checked={kitchenPrintSettings.auto_print_kot}
                          onChange={(value) =>
                            void updateKitchenPrintSetting(
                              "auto_print_kot",
                              value,
                            )
                          }
                        />

                        <SettingToggle
                          title="Manual KOT printing"
                          description="Allow kitchen staff to manually print a KOT from the Kitchen screen."
                          checked={kitchenPrintSettings.manual_print_kot}
                          onChange={(value) =>
                            void updateKitchenPrintSetting(
                              "manual_print_kot",
                              value,
                            )
                          }
                        />

                        <SettingToggle
                          title="Print preview"
                          description="Open the browser print flow with a preview before printing the KOT."
                          checked={kitchenPrintSettings.print_preview}
                          onChange={(value) =>
                            void updateKitchenPrintSetting(
                              "print_preview",
                              value,
                            )
                          }
                        />

                        <div className="rounded-2xl border border-[#dfe7e1] bg-white p-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf7f0] text-[#267047]">
                              <Printer size={18} />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-[#17231d]">
                                KOT copies
                              </p>
                              <p className="mt-1 text-xs text-[#7b877e]">
                                Number of copies printed for each KOT.
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 grid grid-cols-3 gap-2">
                            {[1, 2, 3].map((copies) => (
                              <button
                                key={copies}
                                type="button"
                                disabled={kitchenSettingsSaving}
                                onClick={() =>
                                  void updateKitchenPrintSetting(
                                    "kot_copies",
                                    copies,
                                  )
                                }
                                className={
                                  kitchenPrintSettings.kot_copies === copies
                                    ? "rounded-xl border border-[#267047] bg-[#edf7f0] px-4 py-3 text-sm font-semibold text-[#267047]"
                                    : "rounded-xl border border-[#dfe7e1] bg-white px-4 py-3 text-sm font-semibold text-[#65736b] transition hover:border-[#b9cabe]"
                                }
                              >
                                {copies} {copies === 1 ? "copy" : "copies"}
                              </button>
                            ))}
                          </div>
                        </div>

                        {kitchenSettingsSaving && (
                          <p className="text-xs font-medium text-[#7b877e]">
                            Saving branch kitchen settings...
                          </p>
                        )}
                      </>
                    )}

                    <SettingToggle
                      title="Show cooking time"
                      description="Display elapsed cooking time on kitchen orders."
                      checked={settings.kitchen.showCookingTime}
                      onChange={(value) =>
                        setSettings((current) => ({
                          ...current,
                          kitchen: {
                            ...current.kitchen,
                            showCookingTime: value,
                          },
                        }))
                      }
                    />
                  </div>
                )}

              {/* TAX */}

              {activeSection ===
                "tax" && (
                  <div className="space-y-5">
                    <SectionTitle
                      title="Taxes & billing"
                      description="Configure GST and tax behaviour."
                    />

                    <SettingToggle
                      title="Enable GST"
                      description="Apply GST configuration to restaurant billing."
                      checked={
                        settings.tax
                          .gstEnabled
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            tax: {
                              ...current.tax,
                              gstEnabled:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <Field
                      label="GSTIN"
                      value={
                        gstNumber
                      }
                      onChange={
                        setGstNumber
                      }
                    />

                    <SettingToggle
                      title="Tax inclusive pricing"
                      description="Treat displayed menu prices as tax-inclusive."
                      checked={
                        settings.tax
                          .inclusiveTax
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            tax: {
                              ...current.tax,
                              inclusiveTax:
                                value,
                            },
                          }),
                        )
                      }
                    />
                  </div>
                )}

              {/* PAYMENTS */}

              {activeSection ===
                "payments" && (
                  <div className="space-y-5">
                    <SectionTitle
                      title="Payment methods"
                      description="Choose which payment methods are available at POS."
                    />

                    <SettingToggle
                      title="Cash"
                      description="Accept cash payments."
                      checked={
                        settings.payments
                          .cashEnabled
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            payments: {
                              ...current.payments,
                              cashEnabled:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="Card"
                      description="Accept debit and credit card payments."
                      checked={
                        settings.payments
                          .cardEnabled
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            payments: {
                              ...current.payments,
                              cardEnabled:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="UPI"
                      description="Accept UPI payments."
                      checked={
                        settings.payments
                          .upiEnabled
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            payments: {
                              ...current.payments,
                              upiEnabled:
                                value,
                            },
                          }),
                        )
                      }
                    />
                  </div>
                )}

              {/* RECEIPTS */}

              {activeSection ===
                "receipts" && (
                  <div className="space-y-5">
                    <SectionTitle
                      title="Receipt settings"
                      description="Choose what appears on printed receipts."
                    />

                    <SettingToggle
                      title="Restaurant name"
                      description="Show the restaurant name on receipts."
                      checked={
                        settings.receipts
                          .showRestaurantName
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            receipts: {
                              ...current.receipts,
                              showRestaurantName:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="Address"
                      description="Show the restaurant address on receipts."
                      checked={
                        settings.receipts
                          .showAddress
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            receipts: {
                              ...current.receipts,
                              showAddress:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="Phone"
                      description="Show the business phone number on receipts."
                      checked={
                        settings.receipts
                          .showPhone
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            receipts: {
                              ...current.receipts,
                              showPhone:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="GST information"
                      description="Show GST information on receipts."
                      checked={
                        settings.receipts
                          .showGst
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            receipts: {
                              ...current.receipts,
                              showGst:
                                value,
                            },
                          }),
                        )
                      }
                    />
                  </div>
                )}

              {/* NOTIFICATIONS */}

              {activeSection ===
                "notifications" && (
                  <div className="space-y-5">
                    <SectionTitle
                      title="Notifications"
                      description="Control important restaurant alerts."
                    />

                    <SettingToggle
                      title="Email notifications"
                      description="Receive important restaurant notifications by email."
                      checked={
                        settings
                          .notifications
                          .emailNotifications
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            notifications: {
                              ...current.notifications,
                              emailNotifications:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="Order notifications"
                      description="Receive alerts for important order activity."
                      checked={
                        settings
                          .notifications
                          .orderNotifications
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            notifications: {
                              ...current.notifications,
                              orderNotifications:
                                value,
                            },
                          }),
                        )
                      }
                    />

                    <SettingToggle
                      title="Low stock notifications"
                      description="Receive alerts when inventory needs attention."
                      checked={
                        settings
                          .notifications
                          .lowStockNotifications
                      }
                      onChange={(
                        value,
                      ) =>
                        setSettings(
                          (
                            current,
                          ) => ({
                            ...current,
                            notifications: {
                              ...current.notifications,
                              lowStockNotifications:
                                value,
                            },
                          }),
                        )
                      }
                    />
                  </div>
                )}

              {/* STAFF */}

              {activeSection ===
                "staff" && (
                  <div className="space-y-5">
                    <SectionTitle
                      title="Staff & roles"
                      description="Manage restaurant staff from the Staff workspace."
                    />

                    <div className="rounded-2xl border border-[#e1e7e1] bg-[#fafcfb] p-5">
                      <p className="text-sm font-semibold">
                        Staff management
                      </p>

                      <p className="mt-2 text-sm leading-6 text-[#7b877e]">
                        Staff accounts,
                        invitations and
                        role assignments
                        should be managed
                        through the Staff
                        module.
                      </p>
                    </div>
                  </div>
                )}

              {/* PERMISSIONS */}

              {activeSection ===
                "permissions" && (
                  <div className="space-y-5">
                    <SectionTitle
                      title="Permissions"
                      description="Control what each restaurant role can access."
                    />

                    <div className="rounded-2xl border border-[#e1e7e1] bg-[#fafcfb] p-5">
                      <p className="text-sm font-semibold">
                        Your current role
                      </p>

                      <p className="mt-2 text-2xl font-semibold capitalize text-[#246b45]">
                        {data?.role ?? "Unknown"}
                      </p>

                      <p className="mt-2 text-xs text-[#89958f]">
                        Permission
                        management will
                        use your
                        restaurant role.
                      </p>
                    </div>
                  </div>
                )}

              {/* SUBSCRIPTION */}

              {activeSection ===
                "subscription" && (
                  <div className="space-y-5">
                    <SectionTitle
                      title="Subscription"
                      description="Your Bombay Desk plan and billing information."
                    />

                    <div className="rounded-2xl border border-[#e1e7e1] bg-[#fafcfb] p-6">
                      <p className="text-xs uppercase tracking-[0.12em] text-[#89958f]">
                        Current workspace
                      </p>

                      <p className="mt-2 text-xl font-semibold">
                        {restaurantName}
                      </p>

                      <p className="mt-1 text-sm text-[#89958f]">
                        Subscription
                        billing can be
                        connected here
                        once plans are
                        enabled.
                      </p>
                    </div>
                  </div>
                )}

              {/* SECURITY */}

              {activeSection ===
                "security" && (
                  <div className="space-y-5">
                    <SectionTitle
                      title="Security"
                      description="Your authentication is handled by Supabase Auth."
                    />

                    <div className="rounded-2xl border border-[#e1e7e1] bg-[#fafcfb] p-5">
                      <p className="text-sm font-semibold">
                        Signed-in account
                      </p>

                      <p className="mt-2 text-sm text-[#89958f]">
                        {data?.user.email ??
                          "Unknown"}
                      </p>
                    </div>
                  </div>
                )}

              {/* ACCOUNT */}

              {activeSection ===
                "account" && (
                  <div className="space-y-5">
                    <SectionTitle
                      title="Account"
                      description="Your Bombay Desk account information."
                    />

                    <div className="grid gap-5 md:grid-cols-2">
                      <Field
                        label="Name"
                        value={
                          data?.user
                            .name ??
                          ""
                        }
                        onChange={() => { }}
                      />

                      <Field
                        label="Email"
                        value={
                          data?.user
                            .email ??
                          ""
                        }
                        onChange={() => { }}
                      />
                    </div>

                    <p className="text-xs text-[#89958f]">
                      Account identity is
                      managed through
                      Supabase Auth.
                    </p>
                  </div>
                )}

              {/* Bottom save */}

              <div className="mt-8 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#e0e6df] bg-[#fafcfb] px-5 py-4 sm:flex-row">
                <div>
                  <p className="text-sm font-semibold">
                    Save your changes
                  </p>

                  <p className="text-xs text-[#89938b]">
                    Changes are saved
                    to your Bombay
                    Desk restaurant
                    workspace.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={
                    handleSave
                  }
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#246b45] px-4 text-sm font-semibold text-white transition hover:bg-[#1d5939] disabled:opacity-60"
                >
                  {saving ? (
                    <RefreshCw
                      size={15}
                      className="animate-spin"
                    />
                  ) : (
                    <Save
                      size={15}
                    />
                  )}

                  {saving
                    ? "Saving..."
                    : "Save Changes"}
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}