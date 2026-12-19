
"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Printer,
  ReceiptText,
  ChefHat,
  Eye,
  RotateCcw,
  Store,
  ClipboardList,
} from "lucide-react";

import { getSettings } from "@/lib/api/settings";

type DocumentType = "kot" | "invoice";
type PaperSize = "58mm" | "80mm" | "A4";

type RestaurantProfile = {
  id?: string;
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postal_code?: string | null;
  logo_url?: string | null;
};

type BranchProfile = {
  id?: string;
  name?: string | null;
  code?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | number | null;
  phone?: string | null;
  is_active?: boolean;
};

type SettingsResponse = {
  restaurant?: RestaurantProfile | null;
  branch?: BranchProfile | null;
};

type DesignConfig = {
  paper: PaperSize;
  headerText: string;
  footerText: string;
  fontSize: number;
  showAddress: boolean;
  showPhone: boolean;
  showOrderNumber: boolean;
  showDate: boolean;
  showTable: boolean;
  showCustomer: boolean;
  showItemPrices: boolean;
  showKitchenNote: boolean;
  kitchenNote: string;
};

const initialConfig: DesignConfig = {
  paper: "80mm",
  headerText: "Thank you for visiting",
  footerText: "Thank you! Visit again.",
  fontSize: 13,
  showAddress: true,
  showPhone: true,
  showOrderNumber: true,
  showDate: true,
  showTable: true,
  showCustomer: true,
  showItemPrices: true,
  showKitchenNote: true,
  kitchenNote: "Please prepare all items carefully. Serve together.",
};

const sampleItems = [
  {
    name: "Paneer Tikka",
    detail: "Medium · Extra spicy",
    quantity: 2,
    price: 280,
  },
  {
    name: "Butter Naan",
    detail: "No butter",
    quantity: 3,
    price: 60,
  },
  {
    name: "Dal Makhani",
    detail: "",
    quantity: 1,
    price: 240,
  },
];

const money = (value: number) =>
  `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export function PrintDesignSettings() {
  const [documentType, setDocumentType] =
    useState<DocumentType>("kot");

  const [restaurant, setRestaurant] =
    useState<RestaurantProfile | null>(null);

  const [branch, setBranch] =
    useState<BranchProfile | null>(null);

  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState("");

  const [config, setConfig] = useState<
    Record<DocumentType, DesignConfig>
  >({
    kot: {
      ...initialConfig,
      headerText: "KITCHEN ORDER TICKET",
      footerText: "Please prepare this order carefully.",
      showAddress: false,
      showPhone: false,
      showItemPrices: false,
      showCustomer: false,
      showKitchenNote: true,
    },
    invoice: {
      ...initialConfig,
      headerText: "TAX INVOICE",
      footerText: "Thank you for dining with us!",
      showAddress: true,
      showPhone: true,
      showItemPrices: true,
      showCustomer: true,
      showKitchenNote: false,
    },
  });

  /* ---------------------------------------------------------------------- */
  /* Load restaurant and active branch                                     */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    let active = true;

    const loadSettings = async () => {
      try {
        setSettingsLoading(true);
        setSettingsError("");

        const result = (await getSettings()) as SettingsResponse;

        if (!active) return;

        setRestaurant(result.restaurant ?? null);
        setBranch(result.branch ?? null);
      } catch (error) {
        if (active) {
          setSettingsError(
            error instanceof Error
              ? error.message
              : "Unable to load restaurant and branch details.",
          );
        }
      } finally {
        if (active) {
          setSettingsLoading(false);
        }
      }
    };

    void loadSettings();

    return () => {
      active = false;
    };
  }, []);

  /* ---------------------------------------------------------------------- */
  /* Current document settings                                              */
  /* ---------------------------------------------------------------------- */

  const current = config[documentType];

  const update = <K extends keyof DesignConfig>(
    key: K,
    value: DesignConfig[K],
  ) => {
    setConfig((previous) => ({
      ...previous,
      [documentType]: {
        ...previous[documentType],
        [key]: value,
      },
    }));
  };

  /* ---------------------------------------------------------------------- */
  /* Branch address - invoice only                                         */
  /* ---------------------------------------------------------------------- */

  const branchAddress = useMemo(() => {
    if (!branch) return "";

    return [
      branch.address,
      branch.city,
      branch.state,
      branch.pincode,
    ]
      .filter(
        (value) =>
          value !== null &&
          value !== undefined &&
          String(value).trim() !== "",
      )
      .map(String)
      .join(", ");
  }, [branch]);

  /* ---------------------------------------------------------------------- */
  /* Sample invoice totals                                                  */
  /* ---------------------------------------------------------------------- */

  const totals = useMemo(() => {
    const subtotal = sampleItems.reduce(
      (sum, item) => sum + item.quantity * item.price,
      0,
    );

    const tax = subtotal * 0.05;

    return {
      subtotal,
      tax,
      total: subtotal + tax,
    };
  }, []);

  /* ---------------------------------------------------------------------- */
  /* Paper configuration                                                    */
  /* ---------------------------------------------------------------------- */

  const paperWidth =
    current.paper === "A4"
      ? "210mm"
      : current.paper === "58mm"
        ? "58mm"
        : "80mm";

  /* ---------------------------------------------------------------------- */
  /* Reset current document                                                 */
  /* ---------------------------------------------------------------------- */

  const resetCurrent = () => {
    setConfig((previous) => ({
      ...previous,
      [documentType]: {
        ...initialConfig,
        headerText:
          documentType === "kot"
            ? "KITCHEN ORDER TICKET"
            : "TAX INVOICE",
        footerText:
          documentType === "kot"
            ? "Please prepare this order carefully."
            : "Thank you for dining with us!",
        showAddress: documentType === "invoice",
        showPhone: documentType === "invoice",
        showItemPrices: documentType === "invoice",
        showCustomer: documentType === "invoice",
        showKitchenNote: documentType === "kot",
      },
    }));
  };

  const restaurantName =
    restaurant?.name || "Restaurant name not configured";

  return (
    <div className="space-y-5">
      {/* Document actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="settings-card-title">Print Design</h2>

          <p className="settings-card-description">
            Configure and preview your KOT and invoice layouts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="settings-button settings-button-primary"
        >
          <Printer size={15} />
          Print preview
        </button>
      </div>

      {/* Document tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-3">
        <button
          type="button"
          onClick={() => setDocumentType("kot")}
          className={`settings-button ${
            documentType === "kot"
              ? "settings-button-primary"
              : "settings-button-secondary"
          }`}
        >
          <ChefHat size={16} />
          KOT Design
        </button>

        <button
          type="button"
          onClick={() => setDocumentType("invoice")}
          className={`settings-button ${
            documentType === "invoice"
              ? "settings-button-primary"
              : "settings-button-secondary"
          }`}
        >
          <ReceiptText size={16} />
          Invoice Design
        </button>
      </div>

      {/* Editor and preview */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
        <div className="min-w-0 space-y-5">
          {/* Layout settings */}
          <section className="settings-card">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="settings-card-title">
                  Layout settings
                </h3>

                <p className="settings-card-description">
                  Choose the paper format for this document.
                </p>
              </div>

              <button
                type="button"
                onClick={resetCurrent}
                className="settings-button settings-button-secondary settings-button-sm"
              >
                <RotateCcw size={13} />
                Reset
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(["58mm", "80mm", "A4"] as PaperSize[]).map(
                (paper) => {
                  const selected = current.paper === paper;

                  return (
                    <button
                      key={paper}
                      type="button"
                      onClick={() => update("paper", paper)}
                      className={`rounded-[var(--radius-control)] border p-3 text-center transition ${
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-raised)]"
                      }`}
                    >
                      <span className="block text-sm font-semibold">
                        {paper}
                      </span>

                      <span className="mt-1 block text-xs text-[var(--muted)]">
                        {paper === "58mm"
                          ? "Narrow receipt"
                          : paper === "80mm"
                            ? "Standard receipt"
                            : "Full page"}
                      </span>
                    </button>
                  );
                },
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4">
              <Field label="Restaurant name">
                <div className="settings-control flex items-center gap-2">
                  <Store
                    size={15}
                    className="shrink-0 text-[var(--muted)]"
                  />

                  <span className="truncate">
                    {settingsLoading
                      ? "Loading restaurant..."
                      : restaurantName}
                  </span>
                </div>

                <p className="settings-help">
                  Automatically loaded from your restaurant database.
                </p>
              </Field>

              {documentType === "invoice" && (
                <Field label="Active branch">
                  <div className="settings-control flex items-center gap-2">
                    <Store
                      size={15}
                      className="shrink-0 text-[var(--muted)]"
                    />

                    <span className="truncate">
                      {settingsLoading
                        ? "Loading branch..."
                        : branch?.name || "Branch not available"}
                    </span>
                  </div>

                  <p className="settings-help">
                    Invoice address and phone are loaded from this branch.
                  </p>
                </Field>
              )}

              <Field label="Document heading">
                <input
                  value={current.headerText}
                  onChange={(event) =>
                    update("headerText", event.target.value)
                  }
                  className="settings-control"
                  placeholder="Document heading"
                />
              </Field>

              {/* Kitchen note editor */}
              {documentType === "kot" && (
                <Field label="Kitchen note (preview sample)">
                  <textarea
                    value={current.kitchenNote}
                    onChange={(event) =>
                      update("kitchenNote", event.target.value)
                    }
                    rows={3}
                    className="settings-control settings-textarea"
                    placeholder="Enter a sample kitchen note..."
                  />

                  <p className="settings-help">
                    This is sample text for the preview. Actual kitchen
                    notes must come from the order when connected to printing.
                  </p>
                </Field>
              )}

              <Field label="Footer text">
                <textarea
                  value={current.footerText}
                  onChange={(event) =>
                    update("footerText", event.target.value)
                  }
                  rows={2}
                  className="settings-control settings-textarea"
                  placeholder="Footer message"
                />
              </Field>

              <Field label={`Font size · ${current.fontSize}px`}>
                <input
                  type="range"
                  min={10}
                  max={20}
                  value={current.fontSize}
                  onChange={(event) =>
                    update("fontSize", Number(event.target.value))
                  }
                  className="w-full cursor-pointer accent-[var(--accent)]"
                />
              </Field>
            </div>
          </section>

          {/* Visibility settings */}
          <section className="settings-card">
            <div className="mb-4">
              <h3 className="settings-card-title">
                Visible information
              </h3>

              <p className="settings-card-description">
                Choose which details appear on the printed document.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Toggle
                label="Order number"
                checked={current.showOrderNumber}
                onChange={(value) =>
                  update("showOrderNumber", value)
                }
              />

              <Toggle
                label="Date and time"
                checked={current.showDate}
                onChange={(value) =>
                  update("showDate", value)
                }
              />

              <Toggle
                label="Table / order type"
                checked={current.showTable}
                onChange={(value) =>
                  update("showTable", value)
                }
              />

              {documentType === "invoice" && (
                <>
                  <Toggle
                    label="Customer details"
                    checked={current.showCustomer}
                    onChange={(value) =>
                      update("showCustomer", value)
                    }
                  />

                  <Toggle
                    label="Branch address"
                    checked={current.showAddress}
                    onChange={(value) =>
                      update("showAddress", value)
                    }
                  />

                  <Toggle
                    label="Branch phone number"
                    checked={current.showPhone}
                    onChange={(value) =>
                      update("showPhone", value)
                    }
                  />

                  <Toggle
                    label="Item prices"
                    checked={current.showItemPrices}
                    onChange={(value) =>
                      update("showItemPrices", value)
                    }
                  />
                </>
              )}

              {documentType === "kot" && (
                <Toggle
                  label="Kitchen note"
                  checked={current.showKitchenNote}
                  onChange={(value) =>
                    update("showKitchenNote", value)
                  }
                />
              )}
            </div>
          </section>

          {/* Connection status */}
          <div className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] p-3">
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              <strong className="text-[var(--ink)]">
                Restaurant database:
              </strong>{" "}
              {settingsLoading
                ? "Loading restaurant details..."
                : settingsError
                  ? settingsError
                  : restaurant
                    ? `Connected. Restaurant: ${restaurantName}.`
                    : "Restaurant details not available."}
            </p>

            {documentType === "invoice" && (
              <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
                <strong className="text-[var(--ink)]">
                  Active branch:
                </strong>{" "}
                {settingsLoading
                  ? "Loading branch..."
                  : branch
                    ? `Connected. ${branch.name || "Selected branch"}.`
                    : "Branch details not available."}
              </p>
            )}

            <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
              <strong className="text-[var(--ink)]">
                Order preview:
              </strong>{" "}
              Items, quantities, prices and order information are sample
              data. The kitchen note is also sample text until connected
              to a real order.
            </p>
          </div>
        </div>

        {/* Live print preview */}
        <section className="min-w-0 space-y-3 xl:sticky xl:top-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="settings-card-title">
                Live print preview
              </h3>

              <p className="settings-card-description">
                {current.paper} ·{" "}
                {documentType === "kot"
                  ? "Kitchen ticket"
                  : "Invoice"}
              </p>
            </div>

            <span className="settings-status settings-status-online">
              <Eye size={13} />
              Live
            </span>
          </div>

          <div className="overflow-auto rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface-raised)] p-3 sm:p-5">
            <div
              className="print-sheet settings-receipt-paper relative mx-auto overflow-hidden"
              style={{
                width: paperWidth,
                maxWidth: "100%",
                minHeight:
                  current.paper === "A4" ? "297mm" : undefined,
                padding:
                  current.paper === "A4"
                    ? "16mm"
                    : current.paper === "58mm"
                      ? "4mm"
                      : "5mm",
                fontSize: `${current.fontSize}px`,
                lineHeight: 1.45,
                boxSizing: "border-box",
              }}
            >
              {/* Bombay Desk watermark */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden"
              >
                <div
                  className="whitespace-nowrap font-bold uppercase tracking-[0.2em] text-black"
                  style={{
                    opacity: 0.045,
                    transform: "rotate(-35deg)",
                    fontSize:
                      current.paper === "A4" ? "34px" : "19px",
                  }}
                >
                  BOMBAY DESK
                </div>
              </div>

              {/* Restaurant header */}
              <div className="relative z-10 text-center">
                {restaurant?.logo_url ? (
                  <div className="mb-2 flex justify-center">
                    <img
                      src={restaurant.logo_url}
                      alt={`${restaurant.name || "Restaurant"} logo`}
                      className="h-14 max-w-[120px] object-contain"
                    />
                  </div>
                ) : (
                  <div className="mb-2 flex justify-center">
                    <Store size={24} />
                  </div>
                )}

                <div className="font-bold uppercase tracking-wide">
                  {settingsLoading
                    ? "Loading restaurant..."
                    : restaurantName}
                </div>

                {/* Invoice only: active branch address and phone */}
                {documentType === "invoice" && (
                  <>
                    {current.showAddress && (
                      <div className="mt-1 text-[0.85em]">
                        {branchAddress ||
                          (settingsLoading
                            ? "Loading branch address..."
                            : "Branch address not configured")}
                      </div>
                    )}

                    {current.showPhone && (
                      <div className="text-[0.85em]">
                        {branch?.phone
                          ? `Phone: ${branch.phone}`
                          : settingsLoading
                            ? "Loading branch phone..."
                            : "Branch phone not configured"}
                      </div>
                    )}
                  </>
                )}

                <div className="my-3 border-t border-dashed border-black" />

                <div className="font-bold uppercase">
                  {current.headerText ||
                    (documentType === "kot"
                      ? "KOT"
                      : "Invoice")}
                </div>
              </div>

              {/* Order information */}
              <div className="relative z-10 my-3 space-y-1 text-[0.9em]">
                {current.showOrderNumber && (
                  <div className="flex justify-between gap-2">
                    <span>Order No.</span>
                    <strong>#BD-1042</strong>
                  </div>
                )}

                {current.showDate && (
                  <div className="flex justify-between gap-2">
                    <span>Date</span>
                    <span>18 Dec 2026 · 7:30 PM</span>
                  </div>
                )}

                {current.showTable && (
                  <div className="flex justify-between gap-2">
                    <span>Table / Type</span>
                    <strong>Dine In · Table 04</strong>
                  </div>
                )}

                {documentType === "invoice" &&
                  current.showCustomer && (
                    <div className="flex justify-between gap-2">
                      <span>Customer</span>
                      <strong>Sample Customer</strong>
                    </div>
                  )}
              </div>

              {/* KOT order-level kitchen note */}
              {documentType === "kot" &&
                current.showKitchenNote &&
                current.kitchenNote.trim() && (
                  <div className="relative z-10 my-3 border-2 border-black p-2">
                    <div className="mb-1 flex items-center gap-1 font-bold uppercase">
                      <ClipboardList size={14} />
                      Kitchen Note
                    </div>

                    <div className="whitespace-pre-wrap font-semibold">
                      {current.kitchenNote}
                    </div>
                  </div>
                )}

              {/* Items header */}
              <div className="relative z-10 border-y border-dashed border-black py-2">
                <div
                  className={`grid gap-1 font-bold ${
                    current.showItemPrices
                      ? "grid-cols-[minmax(0,1fr)_auto_auto]"
                      : "grid-cols-[minmax(0,1fr)_auto]"
                  }`}
                >
                  <span>ITEM</span>

                  {current.showItemPrices && (
                    <span>RATE</span>
                  )}

                  <span>QTY</span>
                </div>
              </div>

              {/* Sample items and item-level instructions */}
              <div className="relative z-10 space-y-3 py-2">
                {sampleItems.map((item) => (
                  <div key={item.name}>
                    <div
                      className={`grid gap-1 ${
                        current.showItemPrices
                          ? "grid-cols-[minmax(0,1fr)_auto_auto]"
                          : "grid-cols-[minmax(0,1fr)_auto]"
                      }`}
                    >
                      <span className="font-semibold">
                        {item.name}
                      </span>

                      {current.showItemPrices && (
                        <span>{money(item.price)}</span>
                      )}

                      <strong className="text-right">
                        {item.quantity}
                      </strong>
                    </div>

                    {item.detail && (
                      <div className="mt-0.5 text-[0.8em]">
                        <strong>Note:</strong> {item.detail}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Invoice totals */}
              {documentType === "invoice" &&
                current.showItemPrices && (
                  <div className="relative z-10 space-y-1 border-t border-dashed border-black pt-2 text-[0.9em]">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{money(totals.subtotal)}</span>
                    </div>

                    <div className="flex justify-between">
                      <span>GST (5%)</span>
                      <span>{money(totals.tax)}</span>
                    </div>

                    <div className="mt-2 flex justify-between border-t border-black pt-2 text-[1.1em] font-bold">
                      <span>GRAND TOTAL</span>
                      <span>{money(totals.total)}</span>
                    </div>

                    <div className="pt-2">
                      Payment: UPI · Paid
                    </div>
                  </div>
                )}

              {/* Footer */}
              <div className="relative z-10 my-3 border-t border-dashed border-black" />

              <div className="relative z-10 whitespace-pre-wrap text-center text-[0.85em]">
                {current.footerText}
              </div>

              {/* Bombay Desk branding */}
              <div className="relative z-10 mt-3 text-center text-[0.7em]">
                <div className="font-bold tracking-wide">
                  POWERED BY BOMBAY DESK
                </div>

                <div className="mt-1">
                  Restaurant Management System
                </div>
              </div>

              <div className="relative z-10 mt-3 text-center text-[0.75em]">
                *** END ***
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Preview updates as you edit. Final printer output depends
            on the print agent's rendering support.
          </p>
        </section>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Reusable components                                                        */
/* -------------------------------------------------------------------------- */

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="settings-field">
      <label className="settings-label">{label}</label>
      {children}
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex min-h-[42px] cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 transition-colors hover:bg-[var(--surface-raised)]">
      <span className="text-sm text-[var(--ink)]">
        {label}
      </span>

      <input
        type="checkbox"
        checked={checked}
        onChange={(event) =>
          onChange(event.target.checked)
        }
        className="h-4 w-4 shrink-0 cursor-pointer"
        style={{ accentColor: "var(--accent)" }}
      />
    </label>
  );
}
