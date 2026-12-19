
"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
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
  Users,
  ShieldCheck,
  Bell,
  Crown,
  LockKeyhole,
  UserRound,
  Search,
  Sun,
  Moon,
  X,
  Printer,
  Save,
  RotateCcw,
  Check,
  AlertCircle,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";

import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";
import type { SettingsSection } from "./settings-navigation";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type Item = {
  id: SettingsSection;
  label: string;
  icon: LucideIcon;
  keywords: string[];
};

type Group = {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  items: Item[];
};

type SettingsLayoutProps = {
  activeSection: SettingsSection;
  onSectionChange: (section: SettingsSection) => void;
  saved?: boolean;
  saving?: boolean;
  error?: string;
  onReset?: () => void | Promise<void>;
  onSave?: () => void | Promise<void>;
  canSave?: boolean;
  branchName?: string;
  children: ReactNode;
};

/* -------------------------------------------------------------------------- */
/* Navigation                                                                 */
/* -------------------------------------------------------------------------- */

const GROUPS: Group[] = [
  {
    id: "terminal",
    title: "Terminal",
    description:
      "Configure your POS terminal and daily restaurant operations.",
    icon: Monitor,
    items: [
      {
        id: "pos",
        label: "Point of sale",
        icon: Monitor,
        keywords: [
          "terminal",
          "counter",
          "display",
          "lighting",
          "screen",
          "drawer",
          "cash",
        ],
      },
      {
        id: "kitchen",
        label: "Kitchen",
        icon: ChefHat,
        keywords: [
          "printer",
          "printing",
          "kot",
          "routing",
          "station",
          "tandoor",
          "curry",
          "bar",
        ],
      },
      {
        id: "orders",
        label: "Orders",
        icon: ShoppingBag,
        keywords: [
          "order",
          "accept",
          "preparation",
          "offline",
          "queue",
          "sync",
        ],
      },
      {
        id: "tables",
        label: "Tables",
        icon: Table2,
        keywords: ["table", "qr", "dining", "floor"],
      },
    ],
  },
  {
    id: "outlet",
    title: "Outlet",
    description:
      "Manage your restaurant information, branches and business details.",
    icon: Store,
    items: [
      {
        id: "general",
        label: "General",
        icon: Store,
        keywords: ["restaurant", "outlet", "name", "contact", "address"],
      },
      {
        id: "branches",
        label: "Branches",
        icon: GitBranch,
        keywords: ["branch", "location", "outlet"],
      },
      {
        id: "business",
        label: "Business",
        icon: Building2,
        keywords: ["legal", "gstin", "fssai", "pan", "registration"],
      },
    ],
  },
  {
    id: "billing",
    title: "Billing",
    description:
      "Manage taxes, payment methods, receipts and print layouts.",
    icon: Receipt,
    items: [
      {
        id: "tax",
        label: "Tax & invoice",
        icon: Receipt,
        keywords: ["gst", "cgst", "sgst", "invoice", "packaging"],
      },
      {
        id: "payments",
        label: "Payments",
        icon: CreditCard,
        keywords: ["cash", "upi", "card", "wallet", "payment"],
      },
      {
        id: "receipts",
        label: "Receipts",
        icon: FileText,
        keywords: ["bill", "print", "footer", "copies", "duplicate"],
      },
      {
        id: "print-design",
        label: "Print Design",
        icon: Printer,
        keywords: [
          "print",
          "printer",
          "printing",
          "kot",
          "invoice",
          "bill",
          "receipt",
          "design",
          "template",
        ],
      },
    ],
  },
  {
    id: "team",
    title: "Team & Account",
    description:
      "Manage your staff, permissions, notifications and account security.",
    icon: Users,
    items: [
      {
        id: "staff",
        label: "Staff",
        icon: Users,
        keywords: ["team", "employee", "pin", "captain", "cashier"],
      },
      {
        id: "permissions",
        label: "Permissions",
        icon: ShieldCheck,
        keywords: ["access", "role", "manager", "owner", "void", "discount"],
      },
      {
        id: "notifications",
        label: "Notifications",
        icon: Bell,
        keywords: ["alerts", "sound", "order ready"],
      },
      {
        id: "subscription",
        label: "Subscription",
        icon: Crown,
        keywords: ["plan", "billing", "renewal"],
      },
      {
        id: "security",
        label: "Security",
        icon: LockKeyhole,
        keywords: ["password", "login", "two factor", "session"],
      },
      {
        id: "account",
        label: "My account",
        icon: UserRound,
        keywords: ["profile", "user", "email", "phone"],
      },
    ],
  },
];

function PrinterIcon(props: React.ComponentProps<typeof Monitor>) {
  return <FileText {...props} />;
}

const ALL_ITEMS = GROUPS.flatMap((group) => group.items);

function getSectionLabel(section: SettingsSection) {
  return ALL_ITEMS.find((item) => item.id === section)?.label ?? "Settings";
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export function SettingsLayout({
  activeSection,
  onSectionChange,
  saved = false,
  saving = false,
  error,
  onReset,
  onSave,
  canSave = true,
  branchName,
  children,
}: SettingsLayoutProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState("");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  /* ------------------------------------------------------------------------ */
  /* Active group                                                             */
  /* ------------------------------------------------------------------------ */

  const activeGroup = useMemo(() => {
    return (
      GROUPS.find((group) =>
        group.items.some((item) => item.id === activeSection),
      ) ?? GROUPS[0]
    );
  }, [activeSection]);

  /* ------------------------------------------------------------------------ */
  /* Horizontal page navigation                                               */
  /* ------------------------------------------------------------------------ */

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return activeGroup.items;

    return activeGroup.items.filter((item) => {
      const searchable = [
        item.label,
        item.id,
        ...item.keywords,
      ]
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [activeGroup, search]);

  /* ------------------------------------------------------------------------ */
  /* Navigation actions                                                       */
  /* ------------------------------------------------------------------------ */

  const changeSection = useCallback(
    (section: SettingsSection) => {
      onSectionChange(section);
      setMobileOpen(false);
      contentRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    },
    [onSectionChange],
  );

  const changeGroup = useCallback(
    (group: Group) => {
      setSearch("");
      setMobileOpen(false);

      const firstSection = group.items[0]?.id;

      if (firstSection) {
        onSectionChange(firstSection);
      }

      contentRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    },
    [onSectionChange],
  );

  /* ------------------------------------------------------------------------ */
  /* Theme                                                                    */
  /* ------------------------------------------------------------------------ */

  const applyTheme = useCallback((nextTheme: "dark" | "light") => {
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;

    try {
      localStorage.setItem("bombay-desk-theme", nextTheme);
    } catch {
      // Theme remains active for this session.
    }
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Sidebar                                                                  */
  /* ------------------------------------------------------------------------ */

  const toggleSidebar = useCallback(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      setDesktopCollapsed((current) => !current);
    } else {
      setMobileOpen((current) => !current);
    }
  }, []);

  const closeMobileSidebar = useCallback(() => {
    setMobileOpen(false);
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Effects                                                                  */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    try {
      const stored = localStorage.getItem("bombay-desk-theme");

      const initial =
        stored === "light" || stored === "dark" ? stored : "dark";

      setTheme(initial);
      document.documentElement.dataset.theme = initial;
    } catch {
      document.documentElement.dataset.theme = "dark";
    }
  }, []);

  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
  }, [activeSection]);

  useEffect(() => {
    function handleKeyboard(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;

      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (event.key === "/" && !isTyping) {
        event.preventDefault();
        searchRef.current?.focus();
      }

      if (event.key === "Escape") {
        setSearch("");
        searchRef.current?.blur();
        setMobileOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyboard);

    return () => {
      window.removeEventListener("keydown", handleKeyboard);
    };
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Classes                                                                  */
  /* ------------------------------------------------------------------------ */

  const isLight = theme === "light";

  const sidebarContentClass = !mobileOpen ? "max-lg:hidden" : "";

  const desktopExpandedOnlyClass = desktopCollapsed ? "lg:hidden" : "";

  return (
    <div
      data-theme={theme}
      className="settings-workspace flex h-dvh min-h-0 w-full min-w-0 max-w-full flex-1 flex-col overflow-hidden lg:flex-row"
    >
      {/* Mobile overlay */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={closeMobileSidebar}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      {/* ================================================================== */}
      {/* SIDEBAR                                                            */}
      {/* ================================================================== */}

<aside
  id="settings-sidebar"
  aria-label="Settings sidebar"
  data-mobile-open={mobileOpen}
  data-desktop-collapsed={desktopCollapsed}
  className={[
    "settings-sidebar fixed inset-y-0 left-0 z-50 flex h-dvh max-h-dvh min-h-0 w-14 shrink-0 flex-col overflow-visible border-r transition-[width] duration-200",
    mobileOpen ? "max-lg:w-[280px]" : "max-lg:w-14",
    "lg:relative lg:inset-auto lg:h-full lg:max-h-full",
    desktopCollapsed ? "lg:w-14" : "lg:w-[260px]",
  ].join(" ")}
>
  {/* Brand */}
  <div className="relative flex h-[64px] min-h-[64px] shrink-0 items-center justify-between gap-2 border-b px-3">
    <Link
      href="/dashboard"
      aria-label="Bombay Desk dashboard"
      className={sidebarContentClass}
    >
      <BombayDeskLogo
        showName={!desktopCollapsed}
        showSubtitle={!desktopCollapsed}
        size={desktopCollapsed ? 18 : 25}
      />
    </Link>

    <button
      type="button"
      onClick={toggleSidebar}
      aria-label="Toggle settings navigation"
      aria-controls="settings-sidebar"
      className="flex !h-7 !w-7 !min-h-0 !min-w-0 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] p-0 text-[var(--ink)] shadow-sm hover:bg-[var(--surface-raised)]"
    >
      {desktopCollapsed ? (
        <ChevronRight size={15} />
      ) : (
        <ChevronLeft size={15} />
      )}
    </button>
  </div>

  {/* Dashboard */}
  <div className={["shrink-0 p-3", sidebarContentClass].join(" ")}>
    <Link
      href="/dashboard"
      className="settings-back-link flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm"
    >
      <ArrowLeft size={17} />
      <span>Back to dashboard</span>
    </Link>
  </div>

  {/* Settings navigation */}
  <nav
    aria-label="Settings navigation"
    className={[
      "min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 pb-4",
      sidebarContentClass,
      desktopCollapsed ? "lg:px-1" : "",
    ].join(" ")}
  >
    <p className="settings-nav-heading px-3 pb-3 pt-3 text-[10px] font-bold uppercase tracking-[0.13em]">
      Workspace
    </p>

    <div className="space-y-3">
      {GROUPS.map((group) => {
        const active = group.id === activeGroup.id;
        const Icon = group.icon;

        return (
          <div key={group.id}>
            <button
              type="button"
              onClick={() => changeGroup(group)}
              aria-expanded={active}
              className={[
                "settings-nav-item flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-[13px] font-semibold",
                active ? "is-active" : "",
              ].join(" ")}
            >
              <Icon size={18} className="shrink-0" />
              <span>{group.title}</span>
            </button>

            {active && (
              <div className="ml-5 mt-1 space-y-1 border-l border-[var(--border)] pl-3">
                {group.items.map((item) => {
                  const ItemIcon = item.icon;
                  const selected = item.id === activeSection;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => changeSection(item.id)}
                      aria-current={selected ? "page" : undefined}
                      className={[
                        "flex min-h-9 w-full items-center gap-2 rounded-md px-3 text-left text-xs font-medium transition-colors",
                        selected
                          ? "bg-[var(--accent)]/10 text-[var(--accent)]"
                          : "text-[var(--muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--ink)]",
                      ].join(" ")}
                    >
                      <ItemIcon size={14} className="shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  </nav>

  {/* Sidebar actions */}
  <div
    className={[
      "settings-sidebar-footer shrink-0 border-t p-3",
      sidebarContentClass,
      desktopExpandedOnlyClass,
    ].join(" ")}
  >
    {/* Branch */}
    <div className="settings-scope mb-3 flex min-h-9 items-center gap-2 rounded-lg border px-3 text-[11px] font-medium">
      <Store size={14} className="shrink-0" />
      <span className="truncate">
        {branchName || "Affects active outlet"}
      </span>
    </div>

    {/* Theme */}
    <button
      type="button"
      onClick={() => applyTheme(isLight ? "dark" : "light")}
      className="settings-theme-button mb-3 flex min-h-9 w-full items-center gap-3 rounded-lg border px-3 text-xs font-semibold"
    >
      {isLight ? <Moon size={15} /> : <Sun size={15} />}
      {isLight ? "Dark theme" : "Light theme"}
    </button>

    {/* Save status */}
    <div className="mb-3 min-h-5 text-xs">
      {saving ? (
        <span className="settings-muted flex items-center gap-2">
          <LoaderCircle size={14} className="animate-spin" />
          Saving changes...
        </span>
      ) : error ? (
        <span className="flex items-center gap-2 text-red-500" title={error}>
          <AlertCircle size={14} />
          <span className="truncate">Save failed</span>
        </span>
      ) : saved ? (
        <span className="settings-muted flex items-center gap-2">
          <Check size={14} />
          All changes saved
        </span>
      ) : (
        <span className="settings-muted">Unsaved changes</span>
      )}
    </div>

    {/* Reset and Save */}
    <div className="flex gap-2">
      {onReset && (
        <button
          type="button"
          onClick={() => void onReset()}
          disabled={saving}
          title="Reset"
          className="settings-icon-button flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg border px-2 text-xs font-semibold disabled:opacity-50"
        >
          <RotateCcw size={14} />
          Reset
        </button>
      )}

      {onSave && (
        <button
          type="button"
          onClick={() => void onSave()}
          disabled={!canSave || saving}
          className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <LoaderCircle size={14} className="animate-spin" />
          ) : (
            <Save size={14} />
          )}
          Save
        </button>
      )}
    </div>
  </div>
</aside>

     

      {/* ================================================================== */}
      {/* MAIN APPLICATION AREA                                              */}
      {/* ================================================================== */}

      <div
        className={[
          "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden",
          !mobileOpen ? "max-lg:pl-14" : "",
        ].join(" ")}
      >
        {/* Main application header */}


        {/* ================================================================ */}
        {/* HORIZONTAL SETTINGS NAVIGATION                                   */}
        {/* ================================================================ */}

       
        {/* Error detail */}
        {error && (
          <div
            role="alert"
            className="shrink-0 border-b border-red-500/20 px-4 py-2 text-xs text-red-500 sm:px-6 lg:px-8"
          >
            {error}
          </div>
        )}

        {/* Scrollable page content */}
        <main
          ref={contentRef}
          className="settings-main min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 lg:px-8 lg:py-7"
        >
          <div className="mx-auto w-full max-w-[1440px] min-w-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
