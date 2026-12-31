
"use client";

import { useCallback, useEffect, useState } from "react";

import {
  createBranch,
  deleteBranch,
  getBranches,
  getKitchenSettings,
  getSettings,
  updateBranch,
  updateKitchenSettings,
  updateSettings,
  type Branch as ApiBranch,
  type KitchenPrintSettings as ApiKitchenPrintSettings,
  type RestaurantSettings,
} from "@/lib/api/settings";

import { SettingsLayout } from "@/components/settings/settings-layout";
import { type SettingsSection } from "@/components/settings/settings-navigation";

import {
  BranchSettings,
  type BranchSettingsData,
} from "@/components/settings/branch-settings";

import {
  GeneralSettings,
  type GeneralSettingsData,
} from "@/components/settings/general-settings";

import {
  BusinessSettings,
  type BusinessSettingsData,
} from "@/components/settings/business-settings";

import {
  POSSettings,
  type POSSettingsData,
} from "@/components/settings/pos-settings";

import {
  OrderSettings,
  type OrderSettingsData,
} from "@/components/settings/order-settings";

import {
  TableSettings,
  type TableSettingsData,
} from "@/components/settings/table-settings";

import {
  KitchenSettings,
  type KitchenSettingsData,
} from "@/components/settings/kitchen-settings";

import {
  TaxSettings,
  type TaxSettingsData,
} from "@/components/settings/tax-settings";

import {
  PaymentSettings,
  type PaymentSettingsData,
} from "@/components/settings/payment-settings";

import {
  ReceiptSettings,
  type ReceiptSettingsData,
} from "@/components/settings/receipt-settings";

import {
  StaffSettings,
  type StaffSettingsData,
} from "@/components/settings/staff-settings";

import {
  PermissionSettings,
  type PermissionSettingsData,
} from "@/components/settings/permission-settings";

import {
  NotificationSettings,
  type NotificationSettingsData,
} from "@/components/settings/notification-settings";

import {
  SubscriptionSettings,
  type SubscriptionSettingsData,
} from "@/components/settings/subscription-settings";

import {
  SecuritySettings,
  type SecuritySettingsData,
} from "@/components/settings/security-settings";

import AccountSettings, {
  type AccountSettingsData,
} from "@/components/settings/account-settings";

import { PrintDesignSettings } from "@/components/settings/print-design-settings";

/* -------------------------------------------------------------------------- */
/* HELPERS                                                                    */
/* -------------------------------------------------------------------------- */

type AnyRecord = Record<string, unknown>;

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object"
    ? (value as AnyRecord)
    : {};
}

function stringValue(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function booleanValue(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function numberValue(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

/* -------------------------------------------------------------------------- */
/* DEFAULT SETTINGS                                                           */
/* -------------------------------------------------------------------------- */

const DEFAULT_GENERAL: GeneralSettingsData = {
  name: "",
  email: "",
  phone: "",
  website: "",
  description: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};

const DEFAULT_BUSINESS: BusinessSettingsData = {
  legalName: "",
  businessType: "",
  gstin: "",
  pan: "",
  fssaiNumber: "",
  registrationNumber: "",
  billingAddress: "",
};

const DEFAULT_POS: POSSettingsData = {
  autoPrint: false,
  soundAlerts: false,
  openDrawer: false,
  allowDiscounts: false,
  showOrderNumber: true,
  defaultOrderType: "dine_in",
  defaultPayment: "cash",
};

const DEFAULT_ORDERS: OrderSettingsData = {
  autoAcceptOrders: false,
  allowOrderCancellation: true,
  notifyNewOrders: true,
  notifyOrderReady: true,
  notifyOrderCompleted: false,
  defaultPreparationTime: "20",
  orderPrefix: "ORD",
};

const DEFAULT_TABLES: TableSettingsData = {
  enableTableManagement: true,
  enableTableQR: false,
  allowCustomerOrdering: false,
  requireTableAssignment: false,
  allowMergeTables: true,
  defaultCapacity: "4",
  tablePrefix: "T",
};

const DEFAULT_KITCHEN: KitchenSettingsData = {
  auto_print_kot: false,
  manual_print_kot: true,
  kot_copies: 1,
  print_preview: false,
};

const DEFAULT_TAX: TaxSettingsData = {
  enableGST: false,
  gstNumber: "",
  defaultGSTRate: "5",
  pricesIncludeTax: false,
  enableServiceCharge: false,
  serviceChargeRate: "0",
  enablePackagingCharge: false,
  packagingCharge: "0",
};

const DEFAULT_PAYMENTS: PaymentSettingsData = {
  enableCash: true,
  enableUPI: true,
  enableCard: true,
  enableWallet: false,
  requirePaymentConfirmation: true,
  allowPartialPayments: false,
};

const DEFAULT_RECEIPTS: ReceiptSettingsData = {
  showRestaurantName: true,
  showRestaurantAddress: true,
  showRestaurantPhone: true,
  showGSTDetails: true,
  showCustomerDetails: true,
  showOrderNumber: true,
  footerMessage: "",
  receiptCopies: 1,
};

const DEFAULT_STAFF: StaffSettingsData = {
  enableStaffManagement: true,
  requireStaffLogin: true,
  allowStaffPINLogin: false,
  trackStaffActivity: true,
  allowMultipleSessions: false,
};

const DEFAULT_PERMISSIONS: PermissionSettingsData = {
  allowMenuManagement: true,
  allowOrderManagement: true,
  allowReportsAccess: true,
  allowStaffManagement: false,
  allowSettingsAccess: false,
};

const DEFAULT_NOTIFICATIONS: NotificationSettingsData = {
  enableNotifications: true,
  newOrderAlerts: true,
  orderReadyAlerts: true,
  orderCancelledAlerts: true,
  paymentAlerts: true,
  emailNotifications: false,
  pushNotifications: true,
};

const DEFAULT_SECURITY: SecuritySettingsData = {
  requireStrongPassword: true,
  enableTwoFactor: false,
  autoLogout: false,
  notifyNewLogin: true,
  requireStaffDevicePairing: false,
};

const DEFAULT_SUBSCRIPTION: SubscriptionSettingsData = {
  planName: "Current plan",
  planStatus: "Information unavailable",
  billingCycle: "Monthly",
  nextBillingDate: "",
  amount: 0,
  currency: "INR",
};

const DEFAULT_ACCOUNT: AccountSettingsData = {
  fullName: "",
  email: "",
  phone: "",
};

/* -------------------------------------------------------------------------- */
/* PAGE                                                                       */
/* -------------------------------------------------------------------------- */

export default function SettingsPage() {
  const [activeSection, setActiveSection] =
    useState<SettingsSection>("general");

  const [data, setData] =
    useState<RestaurantSettings | null>(null);

  const [branches, setBranches] = useState<ApiBranch[]>([]);

  const [activeBranchId, setActiveBranchId] =
    useState<string | null>(null);

  const [general, setGeneral] =
    useState<GeneralSettingsData>(DEFAULT_GENERAL);

  const [business, setBusiness] =
    useState<BusinessSettingsData>(DEFAULT_BUSINESS);

  const [pos, setPos] =
    useState<POSSettingsData>(DEFAULT_POS);

  const [orders, setOrders] =
    useState<OrderSettingsData>(DEFAULT_ORDERS);

  const [tables, setTables] =
    useState<TableSettingsData>(DEFAULT_TABLES);

  const [kitchen, setKitchen] =
    useState<KitchenSettingsData>(DEFAULT_KITCHEN);

  const [tax, setTax] =
    useState<TaxSettingsData>(DEFAULT_TAX);

  const [payments, setPayments] =
    useState<PaymentSettingsData>(DEFAULT_PAYMENTS);

  const [receipts, setReceipts] =
    useState<ReceiptSettingsData>(DEFAULT_RECEIPTS);

  const [staff, setStaff] =
    useState<StaffSettingsData>(DEFAULT_STAFF);

  const [permissions, setPermissions] =
    useState<PermissionSettingsData>(DEFAULT_PERMISSIONS);

  const [notifications, setNotifications] =
    useState<NotificationSettingsData>(DEFAULT_NOTIFICATIONS);

  const [security, setSecurity] =
    useState<SecuritySettingsData>(DEFAULT_SECURITY);

  const [subscription] =
    useState<SubscriptionSettingsData>(DEFAULT_SUBSCRIPTION);

  const [account, setAccount] =
    useState<AccountSettingsData>(DEFAULT_ACCOUNT);

  const [kitchenPrintSettings, setKitchenPrintSettings] =
    useState<ApiKitchenPrintSettings | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const [kitchenSettingsLoading, setKitchenSettingsLoading] =
    useState(false);

  const [kitchenSettingsSaving, setKitchenSettingsSaving] =
    useState(false);

  const [serverSettings, setServerSettings] =
    useState<AnyRecord>({});

  const markChanged = useCallback(() => {
    setSaved(false);
    setError("");
  }, []);

  /* ------------------------------------------------------------------------ */
  /* LOAD SETTINGS                                                            */
  /* ------------------------------------------------------------------------ */

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getSettings();

      setData(result);

      const remote = asRecord(result.settings);
      setServerSettings(remote);

      const remoteGeneral = asRecord(remote.general);
      const remoteBusiness = asRecord(
        remote.businessInfo ?? remote.businessDetails
      );

      const remotePOS = asRecord(remote.pos);
      const remoteOrders = asRecord(remote.orders);
      const remoteTables = asRecord(remote.tables);
      const remoteTax = asRecord(remote.tax);
      const remotePayments = asRecord(remote.payments);
      const remoteReceipts = asRecord(remote.receipts);
      const remoteStaff = asRecord(remote.staff);
      const remotePermissions = asRecord(remote.permissions);
      const remoteNotifications = asRecord(remote.notifications);
      const remoteSecurity = asRecord(remote.security);
      const remoteSubscription = asRecord(remote.subscription);
      const remoteAccount = asRecord(remote.account);

      const restaurant = result.restaurant;
      const user = result.user;

      setGeneral({
        ...DEFAULT_GENERAL,
        ...remoteGeneral,

        name: restaurant.name ?? "",
        email: restaurant.email ?? "",
        phone: restaurant.phone ?? "",
        address: restaurant.address ?? "",
        city: restaurant.city ?? "",
        state: restaurant.state ?? "",

        pincode: stringValue(
          remoteGeneral.pincode,
          restaurant.postal_code ?? "",
        ),
      });

      setBusiness({
        ...DEFAULT_BUSINESS,
        ...remoteBusiness,

        legalName: stringValue(remoteBusiness.legalName),
        businessType: stringValue(remoteBusiness.businessType),

        gstin: stringValue(
          remoteBusiness.gstin,
          stringValue(
            remoteTax.gstNumber,
            result.business?.gst_number ?? ""
          )
        ),

        pan: stringValue(remoteBusiness.pan),
        fssaiNumber: stringValue(remoteBusiness.fssaiNumber),
        registrationNumber: stringValue(remoteBusiness.registrationNumber),
        billingAddress: stringValue(remoteBusiness.billingAddress),
      });

      setPos({
        ...DEFAULT_POS,
        ...remotePOS,
      });

      setOrders({
        ...DEFAULT_ORDERS,
        ...remoteOrders,
        orderPrefix: stringValue(
          remoteOrders.orderPrefix,
          stringValue(remoteOrders.orderNumberPrefix, "ORD"),
        ),
      });

      setTables({
        ...DEFAULT_TABLES,
        ...remoteTables,
        defaultCapacity: String(remoteTables.defaultCapacity ?? 4),
      });

      setTax({
        ...DEFAULT_TAX,
        ...remoteTax,
        enableGST: booleanValue(
          remoteTax.gstEnabled,
          result.business?.gst_enabled ?? false,
        ),
        gstNumber: stringValue(
          remoteTax.gstNumber,
          result.business?.gst_number ?? "",
        ),
        pricesIncludeTax: booleanValue(
          remoteTax.inclusiveTax,
          false,
        ),
      });

      setPayments({
        ...DEFAULT_PAYMENTS,
        ...remotePayments,
        enableCash: booleanValue(
          remotePayments.enableCash,
          booleanValue(remotePayments.cashEnabled, true),
        ),
        enableUPI: booleanValue(
          remotePayments.enableUPI,
          booleanValue(remotePayments.upiEnabled, true),
        ),
        enableCard: booleanValue(
          remotePayments.enableCard,
          booleanValue(remotePayments.cardEnabled, true),
        ),
      });

      setReceipts({
        ...DEFAULT_RECEIPTS,
        ...remoteReceipts,
        showRestaurantAddress: booleanValue(
          remoteReceipts.showRestaurantAddress,
          booleanValue(remoteReceipts.showAddress, true),
        ),
        showRestaurantPhone: booleanValue(
          remoteReceipts.showRestaurantPhone,
          booleanValue(remoteReceipts.showPhone, true),
        ),
        showGSTDetails: booleanValue(
          remoteReceipts.showGSTDetails,
          booleanValue(remoteReceipts.showGst, true),
        ),
      });

      setStaff({
        ...DEFAULT_STAFF,
        ...remoteStaff,
      });

      setPermissions({
        ...DEFAULT_PERMISSIONS,
        ...remotePermissions,
      });

      setNotifications({
        ...DEFAULT_NOTIFICATIONS,
        ...remoteNotifications,
        emailNotifications: booleanValue(
          remoteNotifications.emailNotifications,
          false,
        ),
      });

      setSecurity({
        ...DEFAULT_SECURITY,
        ...remoteSecurity,
      });

      setAccount({
        ...DEFAULT_ACCOUNT,
        ...remoteAccount,
        fullName: stringValue(remoteAccount.fullName, user.name ?? ""),
        email: user.email ?? "",
        phone: stringValue(remoteAccount.phone, restaurant.phone ?? ""),
      });

      if (Object.keys(remoteSubscription).length > 0) {
        // Subscription is currently informational.
      }

      const storedBranchId =
        typeof window !== "undefined"
          ? localStorage.getItem("active_branch_id")
          : null;

      const availableBranches = result.branches ?? [];

      const selectedBranch =
        availableBranches.find(
          (branch) => branch.id === storedBranchId,
        ) ??
        availableBranches.find(
          (branch) => branch.id === result.branch?.id,
        ) ??
        availableBranches.find(
          (branch) => branch.is_active !== false,
        );

      if (selectedBranch) {
        setActiveBranchId(selectedBranch.id);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBranches = useCallback(async () => {
    try {
      const result = await getBranches();
      setBranches(result.branches ?? []);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void Promise.all([
      loadSettings(),
      loadBranches(),
    ]);
  }, [loadSettings, loadBranches]);

  /* ------------------------------------------------------------------------ */
  /* ACTIVE BRANCH                                                            */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (!activeBranchId) return;

    localStorage.setItem("active_branch_id", activeBranchId);

    window.dispatchEvent(
      new CustomEvent("branch-changed", {
        detail: { branchId: activeBranchId },
      }),
    );
  }, [activeBranchId]);

  useEffect(() => {
    const handleBranchChange = (event: Event) => {
      const customEvent = event as CustomEvent<{
        branchId?: string;
      }>;

      if (customEvent.detail?.branchId) {
        setActiveBranchId(customEvent.detail.branchId);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === "active_branch_id" &&
        event.newValue
      ) {
        setActiveBranchId(event.newValue);
      }
    };

    window.addEventListener("branch-changed", handleBranchChange);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("branch-changed", handleBranchChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  /* ------------------------------------------------------------------------ */
  /* KITCHEN SETTINGS                                                         */
  /* ------------------------------------------------------------------------ */

  const loadKitchenPrintSettings = useCallback(
    async (branchId: string) => {
      try {
        setKitchenSettingsLoading(true);

        const result = await getKitchenSettings(branchId);

        setKitchenPrintSettings(result.settings);

        setKitchen({
          auto_print_kot: result.settings.auto_print_kot,
          manual_print_kot: result.settings.manual_print_kot,
          kot_copies: result.settings.kot_copies,
          print_preview: result.settings.print_preview,
        });
      } catch (err) {
        setKitchenPrintSettings(null);
        setError(errorMessage(err));
      } finally {
        setKitchenSettingsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (activeBranchId) {
      void loadKitchenPrintSettings(activeBranchId);
    } else {
      setKitchenPrintSettings(null);
    }
  }, [activeBranchId, loadKitchenPrintSettings]);

  const updateKitchenSetting = async (
    field: keyof KitchenSettingsData,
    value: boolean | number,
  ) => {
    if (!activeBranchId) {
      setError("Select a branch before updating kitchen settings.");
      return;
    }

    const previous = kitchen;

    const next = {
      ...previous,
      [field]: value,
    };

    setKitchen(next);
    setKitchenSettingsSaving(true);
    markChanged();

    try {
      const result = await updateKitchenSettings(
        activeBranchId,
        { [field]: value },
      );

      setKitchenPrintSettings(result.settings);
      setSaved(true);
    } catch (err) {
      setKitchen(previous);
      setError(errorMessage(err));
    } finally {
      setKitchenSettingsSaving(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* GENERIC SECTION UPDATES                                                  */
  /* ------------------------------------------------------------------------ */

  const updateGeneral = (
    field: keyof GeneralSettingsData,
    value: string,
  ) => {
    setGeneral((current) => ({
      ...current,
      [field]: value,
    }));

    markChanged();
  };

  const updateBusiness = (
    field: keyof BusinessSettingsData,
    value: string,
  ) => {
    setBusiness((current) => ({
      ...current,
      [field]: value,
    }));

    markChanged();
  };

  const updatePOS = (
    field: keyof POSSettingsData,
    value: boolean | string,
  ) => {
    setPos((current) => ({
      ...current,
      [field]: value,
    }));

    markChanged();
  };

  const updateOrders = (
    field: keyof OrderSettingsData,
    value: boolean | string,
  ) => {
    setOrders((current) => ({
      ...current,
      [field]: value,
    }));

    markChanged();
  };

  const updateTables = (
    field: keyof TableSettingsData,
    value: boolean | string,
  ) => {
    setTables((current) => ({
      ...current,
      [field]: value,
    }));

    markChanged();
  };

  const updateTax = (
    field: keyof TaxSettingsData,
    value: boolean | string,
  ) => {
    setTax((current) => ({
      ...current,
      [field]: value,
    }));

    markChanged();
  };

  const updatePayments = (
    field: keyof PaymentSettingsData,
    value: boolean,
  ) => {
    setPayments((current) => ({
      ...current,
      [field]: value,
    }));

    markChanged();
  };

  const updateReceipts = (
    field: keyof ReceiptSettingsData,
    value: string | number | boolean,
  ) => {
    setReceipts((current) => ({
      ...current,
      [field]: value,
    }));

    markChanged();
  };

  const updateStaff = (
    field: keyof StaffSettingsData,
    value: boolean,
  ) => {
    setStaff((current) => ({
      ...current,
      [field]: value,
    }));

    markChanged();
  };

  const updatePermissions = (
    field: keyof PermissionSettingsData,
    value: boolean,
  ) => {
    setPermissions((current) => ({
      ...current,
      [field]: value,
    }));

    markChanged();
  };

  const updateNotifications = (
    field: keyof NotificationSettingsData,
    value: boolean,
  ) => {
    setNotifications((current) => ({
      ...current,
      [field]: value,
    }));

    markChanged();
  };

  const updateSecurity = (
    field: keyof SecuritySettingsData,
    value: boolean,
  ) => {
    setSecurity((current) => ({
      ...current,
      [field]: value,
    }));

    markChanged();
  };

  const updateAccount = (
    field: keyof AccountSettingsData,
    value: string,
  ) => {
    setAccount((current) => ({
      ...current,
      [field]: value,
    }));

    markChanged();
  };

  /* ------------------------------------------------------------------------ */
  /* BRANCH CRUD                                                              */
  /* ------------------------------------------------------------------------ */

  const handleCreateBranch = async (
    branch: Omit<BranchSettingsData, "id">,
  ) => {
    try {
      const result = await createBranch({
        name: branch.name,
        code: branch.code || null,
        phone: branch.phone || null,
        address: branch.address || null,
        city: branch.city || null,
        state: branch.state || null,
        pincode: branch.pincode || null,
      });

      setBranches((current) => [
        ...current,
        result.branch,
      ]);

      setActiveBranchId(result.branch.id);
      markChanged();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const handleUpdateBranch = async (
    branchId: string,
    branch: Omit<BranchSettingsData, "id">,
  ) => {
    try {
      const result = await updateBranch(branchId, {
        name: branch.name,
        code: branch.code || null,
        phone: branch.phone || null,
        address: branch.address || null,
        city: branch.city || null,
        state: branch.state || null,
        pincode: branch.pincode || null,
      });

      setBranches((current) =>
        current.map((item) =>
          item.id === branchId ? result.branch : item,
        ),
      );

      markChanged();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const handleDeleteBranch = async (branchId: string) => {
    try {
      await deleteBranch(branchId);

      const remaining = branches.filter(
        (branch) => branch.id !== branchId,
      );

      setBranches(remaining);

      if (activeBranchId === branchId) {
        const nextBranch = remaining.find(
          (branch) => branch.is_active,
        );

        setActiveBranchId(nextBranch?.id ?? null);
      }

      markChanged();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const branchSettings: BranchSettingsData[] =
    branches.map((branch) => ({
      id: branch.id,
      name: branch.name,
      code: branch.code ?? "",
      phone: branch.phone ?? "",
      address: branch.address ?? "",
      city: branch.city ?? "",
      state: branch.state ?? "",
      pincode: branch.pincode ?? "",
    }));

  /* ------------------------------------------------------------------------ */
  /* SAVE SETTINGS                                                            */
  /* ------------------------------------------------------------------------ */

  const handleSave = async () => {
    if (saving) return;

    const pincode = general.pincode.trim();

    if (pincode && !/^\d{6}$/.test(pincode)) {
      setError("Please enter a valid 6-digit Indian PIN code.");
      setActiveSection("general");
      return;
    }

    try {
      setSaving(true);
      setSaved(false);
      setError("");

      const nextSettings: AnyRecord = {
        ...serverSettings,

        general: {
          ...general,
          pincode,
        },

        businessInfo: {
          ...business,
        },

        pos: {
          ...pos,
        },

        orders: {
          ...asRecord(serverSettings.orders),
          ...orders,
        },

        tables: {
          ...asRecord(serverSettings.tables),
          ...tables,
          defaultCapacity: numberValue(tables.defaultCapacity, 4),
        },

        tax: {
          ...asRecord(serverSettings.tax),
          ...tax,
          gstEnabled: tax.enableGST,
          gstNumber: tax.gstNumber,
          inclusiveTax: tax.pricesIncludeTax,
        },

        payments: {
          ...asRecord(serverSettings.payments),
          ...payments,
          cashEnabled: payments.enableCash,
          upiEnabled: payments.enableUPI,
          cardEnabled: payments.enableCard,
        },

        receipts: {
          ...receipts,
          showAddress: receipts.showRestaurantAddress,
          showPhone: receipts.showRestaurantPhone,
          showGst: receipts.showGSTDetails,
        },

        staff: {
          ...staff,
        },

        permissions: {
          ...permissions,
        },

        notifications: {
          ...asRecord(serverSettings.notifications),
          ...notifications,
        },

        security: {
          ...security,
        },

        account: {
          ...account,
        },
      };

      await updateSettings({
        restaurant: {
          name: general.name.trim(),
          phone: general.phone.trim() || null,
          email: general.email.trim() || null,
          address: general.address.trim() || null,
          city: general.city.trim() || null,
          state: general.state.trim() || null,
          postal_code: pincode || null,
          currency: data?.restaurant.currency ?? "INR",
          timezone: data?.restaurant.timezone ?? "Asia/Kolkata",
        },
        settings: nextSettings,
      });

      setServerSettings(nextSettings);
      setSaved(true);

      await loadSettings();
    } catch (err) {
      setError(errorMessage(err));
      setSaved(false);
    } finally {
      setSaving(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* RESET                                                                    */
  /* ------------------------------------------------------------------------ */

  const handleReset = async () => {
    await loadSettings();

    if (activeBranchId) {
      await loadKitchenPrintSettings(activeBranchId);
    }

    setSaved(false);
    setError("");
  };

  /* ------------------------------------------------------------------------ */
  /* ACTIVE BRANCH NAME                                                       */
  /* ------------------------------------------------------------------------ */

  const activeBranchName =
    branches.find(
      (branch) => branch.id === activeBranchId,
    )?.name ?? "";

  /* ------------------------------------------------------------------------ */
  /* CONTENT                                                                  */
  /* ------------------------------------------------------------------------ */

  const renderSection = () => {
    if (loading) {
      return (
        <div className="flex min-h-[280px] items-center justify-center">
          <div className="text-sm text-[#77847a]">
            Loading restaurant settings...
          </div>
        </div>
      );
    }

    switch (activeSection) {
      case "general":
        return (
          <GeneralSettings
            data={general}
            onChange={updateGeneral}
            disabled={saving}
          />
        );

      case "branches":
        return (
          <BranchSettings
            branches={branchSettings}
            activeBranchId={activeBranchId}
            onSelectBranch={setActiveBranchId}
            onCreateBranch={handleCreateBranch}
            onUpdateBranch={handleUpdateBranch}
            onDeleteBranch={handleDeleteBranch}
            disabled={saving}
          />
        );

      case "business":
        return (
          <BusinessSettings
            data={business}
            onChange={updateBusiness}
            disabled={saving}
          />
        );

      case "pos":
        return (
          <POSSettings
            data={pos}
            onChange={updatePOS}
            disabled={saving}
          />
        );

      case "orders":
        return (
          <OrderSettings
            data={orders}
            onChange={updateOrders}
            disabled={saving}
          />
        );

      case "tables":
        return (
          <TableSettings
            data={tables}
            onChange={updateTables}
            disabled={saving}
          />
        );

      case "kitchen":
        return (
          <KitchenSettings
            data={kitchen}
            onChange={updateKitchenSetting}
            disabled={
              saving ||
              kitchenSettingsLoading ||
              kitchenSettingsSaving ||
              !activeBranchId
            }
            branchName={activeBranchName}
          />
        );

      case "tax":
        return (
          <TaxSettings
            data={tax}
            onChange={updateTax}
            disabled={saving}
          />
        );

      case "payments":
        return (
          <PaymentSettings
            data={payments}
            onChange={updatePayments}
            disabled={saving}
          />
        );

      case "print-design":
        return <PrintDesignSettings />;

      case "receipts":
        return (
          <ReceiptSettings
            data={receipts}
            onChange={updateReceipts}
            disabled={saving}
          />
        );

      case "staff":
        return (
          <StaffSettings
            data={staff}
            onChange={updateStaff}
            disabled={saving}
          />
        );

      case "permissions":
        return (
          <PermissionSettings
            data={permissions}
            onChange={updatePermissions}
            disabled={saving}
          />
        );

      case "notifications":
        return (
          <NotificationSettings
            data={notifications}
            onChange={updateNotifications}
            disabled={saving}
          />
        );

      case "subscription":
        return (
          <SubscriptionSettings
            data={subscription}
            disabled
          />
        );

      case "security":
        return (
          <SecuritySettings
            data={security}
            onChange={updateSecurity}
            disabled={saving}
            isOwner={data?.role?.toLowerCase() === "owner"}
          />
        );

      case "account":
        return (
          <AccountSettings
            data={account}
            onChange={updateAccount}
            disabled={saving}
          />
        );

      default:
        return null;
    }
  };

  /* ------------------------------------------------------------------------ */
  /* RENDER                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="flex min-h-dvh w-full min-w-0 flex-col lg:h-dvh lg:overflow-hidden">
      <SettingsLayout
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        saved={saved}
        saving={saving}
        error={error}
        onReset={handleReset}
        onSave={handleSave}
        canSave={!loading}
        branchName={activeBranchName}
      >
        {renderSection()}
      </SettingsLayout>
    </div>
  );
}
