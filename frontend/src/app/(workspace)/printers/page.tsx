"use client";

import {
  Check,
  Clock3,
  Copy,
  Laptop2,
  Loader2,
  MonitorCog,
  Printer,
  QrCode,
  RefreshCw,
  Smartphone,
  Wifi,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000/api/v1";

type PrinterInfo = {
  name: string;
  status?: string | null;
  type?: string | null;
  isDefault?: boolean;
  default?: boolean;
};

type PrintAgent = {
  id: string;
  name: string;
  platform?: string | null;
  restaurantId?: string | null;
  branchId?: string | null;
  printers?: PrinterInfo[];
  connected?: boolean;
  lastSeenAt?: string | null;
};

type PairingResponse = {
  success: boolean;
  pairingCode: string;
  expiresAt: string;
  branchId: string;
  restaurantId: string;
  qr: {
    type: string;
    code: string;
    apiUrl: string;
    websocketUrl: string;
  };
};

function formatPlatform(platform?: string | null) {
  const value = String(platform ?? "").toLowerCase();

  if (value.includes("android")) return "Android";
  if (value.includes("windows")) return "Windows";
  if (value.includes("mac")) return "macOS";
  if (value.includes("linux")) return "Linux";
  if (value.includes("ios")) return "iPhone / iPad";

  return platform || "Unknown device";
}

function formatLastSeen(value?: string | null) {
  if (!value) return "Not seen yet";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getPrinterStatus(status?: string | null) {
  const value = String(status ?? "").toLowerCase();

  if (
    !value ||
    ["online", "ready", "idle", "connected", "0"].includes(value)
  ) {
    return {
      label: "Ready",
      className:
        "border-emerald-200 bg-emerald-50 text-emerald-700",
      dot: "bg-emerald-500",
    };
  }

  if (
    ["offline", "disconnected"].includes(value)
  ) {
    return {
      label: "Offline",
      className:
        "border-red-200 bg-red-50 text-red-700",
      dot: "bg-red-500",
    };
  }

  if (
    ["error", "paused", "unknown"].includes(value)
  ) {
    return {
      label:
        value === "error"
          ? "Error"
          : "Unavailable",
      className:
        "border-amber-200 bg-amber-50 text-amber-700",
      dot: "bg-amber-500",
    };
  }

  return {
    label: status || "Ready",
    className:
      "border-slate-200 bg-slate-50 text-slate-700",
    dot: "bg-slate-400",
  };
}

export default function PrintersPage() {
  const supabase = useMemo(
    () => createClient(),
    [],
  );

  const [activeBranchId, setActiveBranchId] =
    useState<string | null>(null);

  const [agents, setAgents] =
    useState<PrintAgent[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [pairing, setPairing] =
    useState(false);

  const [pairingData, setPairingData] =
    useState<PairingResponse | null>(null);

  const [testingPrinter, setTestingPrinter] =
    useState<string | null>(null);

  const [error, setError] =
    useState("");

  const [copied, setCopied] =
    useState(false);

  const [secondsLeft, setSecondsLeft] =
    useState(0);

  /*
   * -------------------------------------------------------
   * ACTIVE BRANCH
   * -------------------------------------------------------
   */

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const readBranch = () => {
      setActiveBranchId(
        window.localStorage.getItem(
          "active_branch_id",
        ),
      );
    };

    const handleBranchChange = (
      event: Event,
    ) => {
      const customEvent =
        event as CustomEvent<{
          branchId?: string;
        }>;

      setActiveBranchId(
        customEvent.detail?.branchId ??
          window.localStorage.getItem(
            "active_branch_id",
          ),
      );
    };

    readBranch();

    window.addEventListener(
      "branch-changed",
      handleBranchChange,
    );

    window.addEventListener(
      "storage",
      readBranch,
    );

    return () => {
      window.removeEventListener(
        "branch-changed",
        handleBranchChange,
      );

      window.removeEventListener(
        "storage",
        readBranch,
      );
    };
  }, []);

  /*
   * -------------------------------------------------------
   * AUTH TOKEN
   * -------------------------------------------------------
   */

  const getAccessToken =
    useCallback(async () => {
      const {
        data: { session },
      } =
        await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error(
          "Your session has expired. Please sign in again.",
        );
      }

      return session.access_token;
    }, [supabase]);

  /*
   * -------------------------------------------------------
   * LOAD PRINT AGENTS
   * -------------------------------------------------------
   */

  const loadAgents =
    useCallback(
      async (silent = false) => {
        try {
          if (silent) {
            setRefreshing(true);
          } else {
            setLoading(true);
          }

          setError("");

          const token =
            await getAccessToken();

          const response =
            await fetch(
              `${API_URL}/print/agents`,
              {
                method: "GET",
                headers: {
                  Authorization:
                    `Bearer ${token}`,
                },
                cache: "no-store",
              },
            );

          const result =
            await response
              .json()
              .catch(() => null);

          if (!response.ok) {
            throw new Error(
              result?.message ??
                "Unable to load Print Agents.",
            );
          }

          setAgents(
            Array.isArray(
              result?.agents,
            )
              ? result.agents
              : [],
          );
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load printer information.",
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      [getAccessToken],
    );

  useEffect(() => {
    void loadAgents();
  }, [
    loadAgents,
    activeBranchId,
  ]);

  /*
   * -------------------------------------------------------
   * PAIRING EXPIRY
   * -------------------------------------------------------
   */

  useEffect(() => {
    if (!pairingData) {
      setSecondsLeft(0);
      return;
    }

    const updateTimer = () => {
      const remaining =
        Math.max(
          0,
          Math.ceil(
            (
              new Date(
                pairingData.expiresAt,
              ).getTime() -
              Date.now()
            ) / 1000,
          ),
        );

      setSecondsLeft(
        remaining,
      );

      if (remaining <= 0) {
        setPairingData(null);
      }
    };

    updateTimer();

    const timer =
      window.setInterval(
        updateTimer,
        1000,
      );

    return () =>
      window.clearInterval(
        timer,
      );
  }, [pairingData]);

  /*
   * -------------------------------------------------------
   * FILTER BRANCH
   * -------------------------------------------------------
   */

  const branchAgents =
    agents.filter(
      (agent) =>
        !activeBranchId ||
        agent.branchId ===
          activeBranchId,
    );

  const connectedAgents =
    branchAgents.filter(
      (agent) =>
        agent.connected !== false,
    );

  const printers =
    branchAgents.flatMap(
      (agent) =>
        (agent.printers ?? []).map(
          (printer) => ({
            ...printer,
            agentId: agent.id,
            agentName: agent.name,
          }),
        ),
    );

  /*
   * -------------------------------------------------------
   * GENERATE PAIRING CODE
   * -------------------------------------------------------
   */

  async function generatePairingCode() {
    if (!activeBranchId) {
      setError(
        "Select a branch before connecting a Print Agent.",
      );
      return;
    }

    try {
      setPairing(true);
      setError("");

      const token =
        await getAccessToken();

      const response =
        await fetch(
          `${API_URL}/print-agent/pairing-code`,
          {
            method: "POST",
            headers: {
              Authorization:
                `Bearer ${token}`,
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              branchId:
                activeBranchId,
            }),
          },
        );

      const result =
        await response
          .json()
          .catch(() => null);

      if (!response.ok) {
        throw new Error(
          result?.message ??
            "Unable to create pairing code.",
        );
      }

      setPairingData(
        result as PairingResponse,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create pairing code.",
      );
    } finally {
      setPairing(false);
    }
  }

  /*
   * -------------------------------------------------------
   * COPY CODE
   * -------------------------------------------------------
   */

  async function copyPairingCode() {
    if (!pairingData?.pairingCode) {
      return;
    }

    await navigator.clipboard.writeText(
      pairingData.pairingCode,
    );

    setCopied(true);

    window.setTimeout(
      () => setCopied(false),
      1800,
    );
  }

  /*
   * -------------------------------------------------------
   * TEST PRINT
   * -------------------------------------------------------
   */

  async function testPrint(
    printerName: string,
    agentId: string,
  ) {
    if (!activeBranchId) {
      return;
    }

    try {
      setTestingPrinter(
        `${agentId}:${printerName}`,
      );

      setError("");

      const token =
        await getAccessToken();

      const response =
        await fetch(
          `${API_URL}/print/test`,
          {
            method: "POST",
            headers: {
              Authorization:
                `Bearer ${token}`,
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              branchId:
                activeBranchId,

              printerName,

              paper:
                "RECEIPT_80MM",

              widthMm: 80,

              heightMm: 200,

              copies: 1,
            }),
          },
        );

      const result =
        await response
          .json()
          .catch(() => null);

      if (!response.ok) {
        throw new Error(
          result?.message ??
            "Unable to send test print.",
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send test print.",
      );
    } finally {
      setTestingPrinter(null);
    }
  }

  const isConnected =
    connectedAgents.length > 0;

  /*
   * -------------------------------------------------------
   * RENDER
   * -------------------------------------------------------
   */

  return (
    <main className="min-h-screen bg-[#f6f8f5] text-[#17231d]">
      <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8 lg:py-8">

        {/* HEADER */}

        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#246b45]">
              <Printer size={14} />
              Hardware
            </div>

            <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              Printers
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#7b877e]">
              Connect Bombay Desk to the
              printers installed at this
              branch. KOTs, bills and
              receipts can then be sent
              directly to the selected
              printer.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              void loadAgents(true)
            }
            disabled={refreshing}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#dce5de] bg-white px-4 text-sm font-semibold text-[#315b46] shadow-sm transition hover:bg-[#f8faf8] disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={
                refreshing
                  ? "animate-spin"
                  : ""
              }
            />

            Refresh
          </button>
        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <WifiOff
              size={17}
              className="mt-0.5 shrink-0"
            />

            <span>
              {error}
            </span>
          </div>
        )}

        {/* CONNECTION CARD */}

        <section className="mb-6 rounded-3xl border border-[#dfe7e1] bg-white p-5 shadow-[0_8px_30px_rgba(21,65,42,0.04)] sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

            <div className="flex items-start gap-4">

              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                  isConnected
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-[#f1f4f1] text-[#718078]"
                }`}
              >
                {isConnected ? (
                  <Wifi size={22} />
                ) : (
                  <WifiOff size={22} />
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">

                  <h2 className="text-base font-semibold">
                    Print Agent
                  </h2>

                  <span
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                      isConnected
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-slate-50 text-slate-600"
                    }`}
                  >
                    {isConnected
                      ? "Connected"
                      : "Not connected"}
                  </span>
                </div>

                <p className="mt-1.5 text-sm text-[#7b877e]">
                  {isConnected
                    ? `${connectedAgents.length} device${
                        connectedAgents.length ===
                        1
                          ? ""
                          : "s"
                      } connected to this branch.`
                    : "Connect a desktop, laptop or Android Print Agent to begin printing."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                void generatePairingCode()
              }
              disabled={
                !activeBranchId ||
                pairing
              }
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#246b45] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1e5c3b] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pairing ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <QrCode size={17} />
              )}

              Connect Print Agent
            </button>
          </div>
        </section>

        {loading ? (
          <div className="rounded-3xl border border-[#dfe7e1] bg-white px-6 py-20 text-center">
            <Loader2
              className="mx-auto animate-spin text-[#246b45]"
              size={28}
            />

            <p className="mt-3 text-sm text-[#7b877e]">
              Loading printer
              connections…
            </p>
          </div>
        ) : (
          <>
            {/* AGENTS */}

            <section className="mb-6">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">
                    Connected devices
                  </h2>

                  <p className="mt-1 text-xs text-[#89958f]">
                    Print Agents currently
                    associated with this
                    branch.
                  </p>
                </div>

                <span className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#65736b] ring-1 ring-[#dfe7e1]">
                  {branchAgents.length}
                </span>
              </div>

              {branchAgents.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#cfdad2] bg-white px-6 py-12 text-center">

                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f0f4ef] text-[#789080]">
                    <MonitorCog size={25} />
                  </div>

                  <h3 className="mt-4 text-base font-semibold">
                    No Print Agent connected
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#7b877e]">
                    Install Bombay Desk
                    Print Agent on the
                    device connected to
                    your printer, then use
                    the pairing code to
                    connect it to this
                    branch.
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      void generatePairingCode()
                    }
                    disabled={
                      !activeBranchId ||
                      pairing
                    }
                    className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#246b45] px-4 text-sm font-bold text-white disabled:opacity-50"
                  >
                    <QrCode size={16} />
                    Generate Pairing Code
                  </button>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {branchAgents.map(
                    (agent) => (
                      <div
                        key={agent.id}
                        className="rounded-3xl border border-[#dfe7e1] bg-white p-5 shadow-[0_6px_24px_rgba(21,65,42,0.035)]"
                      >
                        <div className="flex items-start justify-between gap-4">

                          <div className="flex min-w-0 items-center gap-3">

                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#edf5ef] text-[#246b45]">
                              {formatPlatform(
                                agent.platform,
                              )
                                .toLowerCase()
                                .includes(
                                  "android",
                                ) ? (
                                <Smartphone
                                  size={21}
                                />
                              ) : (
                                <Laptop2
                                  size={21}
                                />
                              )}
                            </div>

                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-bold">
                                {agent.name ||
                                  "Bombay Desk Print Agent"}
                              </h3>

                              <p className="mt-1 text-xs text-[#89958f]">
                                {formatPlatform(
                                  agent.platform,
                                )}
                              </p>
                            </div>
                          </div>

                          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Connected
                          </span>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-3">

                          <div className="rounded-2xl bg-[#f8faf8] p-3">
                            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#9aa59f]">
                              Printers
                            </p>

                            <p className="mt-1 text-lg font-semibold">
                              {
                                (
                                  agent.printers ??
                                  []
                                ).length
                              }
                            </p>
                          </div>

                          <div className="rounded-2xl bg-[#f8faf8] p-3">
                            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#9aa59f]">
                              Last seen
                            </p>

                            <p className="mt-1 truncate text-sm font-semibold">
                              {formatLastSeen(
                                agent.lastSeenAt,
                              )}
                            </p>
                          </div>

                        </div>
                      </div>
                    ),
                  )}
                </div>
              )}
            </section>

            {/* PRINTERS */}

            <section>
              <div className="mb-3 flex items-center justify-between">

                <div>
                  <h2 className="text-lg font-semibold">
                    Available printers
                  </h2>

                  <p className="mt-1 text-xs text-[#89958f]">
                    Printers reported by
                    connected Print Agents.
                  </p>
                </div>

                <span className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#65736b] ring-1 ring-[#dfe7e1]">
                  {printers.length}
                </span>
              </div>

              {printers.length === 0 ? (
                <div className="rounded-3xl border border-[#dfe7e1] bg-white px-6 py-14 text-center">

                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f0f4ef] text-[#789080]">
                    <Printer size={25} />
                  </div>

                  <h3 className="mt-4 text-base font-semibold">
                    No printers detected
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#7b877e]">
                    Once the Print Agent
                    connects, its installed
                    printers will appear here
                    automatically.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">

                  {printers.map(
                    (printer) => {
                      const status =
                        getPrinterStatus(
                          printer.status,
                        );

                      const key =
                        `${printer.agentId}:${printer.name}`;

                      const testing =
                        testingPrinter ===
                        key;

                      const isDefault =
                        printer.isDefault ===
                          true ||
                        printer.default ===
                          true;

                      return (
                        <div
                          key={key}
                          className="rounded-3xl border border-[#dfe7e1] bg-white p-5 shadow-[0_6px_24px_rgba(21,65,42,0.035)]"
                        >
                          <div className="flex items-start gap-4">

                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f1f5f1] text-[#315b46]">
                              <Printer
                                size={21}
                              />
                            </div>

                            <div className="min-w-0 flex-1">

                              <div className="flex flex-wrap items-center gap-2">

                                <h3 className="truncate text-sm font-bold">
                                  {printer.name}
                                </h3>

                                {isDefault && (
                                  <span className="rounded-full border border-[#d9e6dc] bg-[#f2f7f3] px-2 py-0.5 text-[9px] font-bold text-[#4f6d59]">
                                    Default
                                  </span>
                                )}
                              </div>

                              <p className="mt-1 text-xs text-[#89958f]">
                                {printer.agentName}
                                {printer.type
                                  ? ` · ${printer.type}`
                                  : ""}
                              </p>

                              <div className="mt-4">
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${status.className}`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${status.dot}`}
                                  />
                                  {status.label}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={
                                testing ||
                                !activeBranchId
                              }
                              onClick={() =>
                                void testPrint(
                                  printer.name,
                                  printer.agentId,
                                )
                              }
                              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[#dce5de] bg-white px-3 text-xs font-bold text-[#315b46] transition hover:bg-[#f6f9f6] disabled:opacity-50"
                            >
                              {testing ? (
                                <Loader2
                                  size={14}
                                  className="animate-spin"
                                />
                              ) : (
                                <Zap
                                  size={14}
                                />
                              )}

                              Test
                            </button>

                          </div>
                        </div>
                      );
                    },
                  )}

                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* PAIRING MODAL */}

      {pairingData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#063b2c]/40 p-4 backdrop-blur-sm">

          <div className="relative w-full max-w-md rounded-[28px] border border-white/60 bg-white p-6 shadow-2xl sm:p-7">

            <button
              type="button"
              onClick={() =>
                setPairingData(null)
              }
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl text-[#718078] transition hover:bg-[#f2f5f2]"
              aria-label="Close pairing dialog"
            >
              <X size={18} />
            </button>

            <div className="pr-10">

              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#edf5ef] text-[#246b45]">
                <QrCode size={21} />
              </div>

              <h2 className="mt-4 text-xl font-semibold tracking-[-0.03em]">
                Connect Print Agent
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#7b877e]">
                Scan this QR code from
                the Print Agent or enter
                the six-digit code manually.
              </p>
            </div>

            {/* QR */}

            <div className="mt-6 flex justify-center">
              <div className="rounded-3xl border border-[#e2e9e3] bg-white p-4 shadow-sm">
                <QRCodeSVG
                  value={JSON.stringify(
                    pairingData.qr,
                  )}
                  size={210}
                  bgColor="#ffffff"
                  fgColor="#063b2c"
                  level="M"
                  includeMargin
                />
              </div>
            </div>

            {/* CODE */}

            <div className="mt-5 rounded-2xl bg-[#f6f8f5] p-4 text-center">

              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#89958f]">
                Pairing code
              </p>

              <div className="mt-2 flex items-center justify-center gap-2">

                <span className="font-mono text-3xl font-black tracking-[0.2em]">
                  {pairingData.pairingCode}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    void copyPairingCode()
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#dce5de] bg-white text-[#315b46]"
                >
                  {copied ? (
                    <Check size={15} />
                  ) : (
                    <Copy size={15} />
                  )}
                </button>

              </div>
            </div>

            {/* EXPIRY */}

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[#718078]">
              <Clock3 size={14} />

              {secondsLeft > 0
                ? `Expires in ${Math.floor(
                    secondsLeft / 60,
                  )}:${String(
                    secondsLeft % 60,
                  ).padStart(2, "0")}`
                : "Pairing code expired"}
            </div>

            {/* WAITING */}

            <div className="mt-5 rounded-2xl border border-[#e2e9e3] px-4 py-3">

              <div className="flex items-center gap-2">

                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-60" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
                </span>

                <span className="text-xs font-semibold text-[#4e5f55]">
                  Waiting for Print Agent…
                </span>

              </div>

              <p className="mt-2 text-[11px] leading-5 text-[#89958f]">
                Keep this window open
                while the device is pairing.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                void loadAgents(true)
              }
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#246b45] py-3 text-sm font-bold text-white transition hover:bg-[#1e5c3b]"
            >
              <RefreshCw size={15} />
              Check connection
            </button>

          </div>
        </div>
      )}
    </main>
  );
}