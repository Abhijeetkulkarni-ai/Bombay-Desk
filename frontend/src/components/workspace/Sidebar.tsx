
"use client";

import {
  BarChart3,
  ChefHat,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  Settings,
  ShoppingCart,
  Table2,
  UserRound,
  Utensils,
  Sun,
  Moon,
} from "lucide-react";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { createClient } from "@/lib/supabase/client";
import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
).replace(/\/$/, "");

const SIDEBAR_STORAGE_KEY = "sidebar_collapsed";

/* -------------------------------------------------------------------------- */
/* Navigation                                                                 */
/* -------------------------------------------------------------------------- */

const navigation = [
  {
    section: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    section: "Operations",
    items: [
      { label: "POS", href: "/pos", icon: ClipboardList },
      { label: "Kitchen", href: "/kitchen", icon: ChefHat },
      { label: "Orders", href: "/orders", icon: ShoppingCart },
      { label: "Tables", href: "/tables", icon: Table2 },
      { label: "Menu", href: "/menu", icon: Utensils },
    ],
  },
  {
    section: "Management",
    items: [
      { label: "Staff", href: "/staff", icon: UserRound },
      { label: "Reports", href: "/reports", icon: BarChart3 },
      { label: "Printer", href: "/printers", icon: Printer },
    ],
  },
];

const mobileNavigation = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { label: "POS", href: "/pos", icon: ClipboardList },
  { label: "Kitchen", href: "/kitchen", icon: ChefHat },
  { label: "Orders", href: "/orders", icon: ShoppingCart },
  { label: "More", href: "/tables", icon: Table2 },
];

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type SidebarProps = {
  open: boolean;
  onClose: () => void;
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
};

type SidebarUser = {
  id?: string;
  email?: string | null;
  phone?: string | null;
  metadata?: Record<string, unknown>;
};

type SidebarRestaurant = {
  id: string;
  name: string;
  logo_url?: string | null;
  currency?: string | null;
  timezone?: string | null;
  is_active?: boolean;
};

type SidebarBranch = {
  id: string;
  restaurant_id: string;
  name: string;
  code?: string | null;
  city?: string | null;
  state?: string | null;
  is_active: boolean;
};

type SidebarMembership = {
  id: string;
  restaurant_id: string;
  user_id: string;
  role: string;
  is_active: boolean;
};

type SidebarData = {
  user: SidebarUser;
  restaurant: SidebarRestaurant | null;
  membership: SidebarMembership | null;
  branches: SidebarBranch[];
  activeBranch: SidebarBranch | null;
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getUserName(user?: SidebarUser | null) {
  const metadata = user?.metadata ?? {};

  const fullName =
    typeof metadata.full_name === "string"
      ? metadata.full_name.trim()
      : "";

  if (fullName) return fullName;

  return typeof metadata.name === "string"
    ? metadata.name.trim()
    : "";
}

function getInitials(name?: string | null, email?: string | null) {
  const value = (name ?? "").trim();

  if (value) {
    const parts = value.split(/\s+/).filter(Boolean);

    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }

    return value.slice(0, 2).toUpperCase();
  }

  const emailName = (email ?? "").split("@")[0]?.trim();

  return emailName ? emailName.slice(0, 2).toUpperCase() : "U";
}

function formatRole(role?: string | null) {
  if (!role) return "Restaurant User";

  return role
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function Sidebar({
  open,
  onClose,
  collapsed,
  onCollapsedChange,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [profileOpen, setProfileOpen] = useState(false);
  const [branchOpen, setBranchOpen] = useState(false);
  const [switchingBranch, setSwitchingBranch] = useState<string | null>(null);

  const [data, setData] = useState<SidebarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);
  const [error, setError] = useState<string | null>(null);

  const profileRef = useRef<HTMLDivElement>(null);
  const branchRef = useRef<HTMLDivElement>(null);

  /* Restore sidebar preference */
  type Theme = "dark" | "light";

  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("bombay-desk-theme");

    const initialTheme: Theme =
      savedTheme === "light" ? "light" : "dark";

    setTheme(initialTheme);
    document.documentElement.dataset.theme = initialTheme;
  }, []);

  const toggleTheme = () => {
    const nextTheme: Theme = theme === "dark" ? "light" : "dark";

    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem("bombay-desk-theme", nextTheme);
  };
  useEffect(() => {
    const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);

    if (saved !== null) {
      onCollapsedChange(saved === "true");
    }
  }, [onCollapsedChange]);

  const toggleSidebar = () => {
    const next = !collapsed;

    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
    onCollapsedChange(next);

    setBranchOpen(false);
    setProfileOpen(false);
  };

  /* Active navigation */

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  /* Load authenticated workspace */

  useEffect(() => {
    let cancelled = false;

    async function loadWorkspace() {
      try {
        setLoading(true);
        setError(null);

        const supabase = createClient();

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          throw new Error(sessionError.message);
        }

        if (!session?.access_token) {
          if (!cancelled) setData(null);
          router.replace("/login");
          return;
        }

        const response = await fetch(`${API_URL}/auth/me`, {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        });

        const result = await response.json().catch(() => null);

        if (response.status === 401) {
          await supabase.auth.signOut();

          if (!cancelled) setData(null);

          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(
            result?.message ?? "Unable to load your workspace."
          );
        }

        if (!result?.success || !result?.data) {
          throw new Error(
            result?.message ?? "Invalid workspace response."
          );
        }

        const workspace = result.data as SidebarData;

        if (!workspace.restaurant) {
          if (!cancelled) setData(workspace);

          router.replace("/onboarding");
          return;
        }

        const storedBranchId =
          window.localStorage.getItem("active_branch_id");

        const activeBranch =
          (storedBranchId
            ? workspace.branches?.find(
              (branch) =>
                branch.id === storedBranchId && branch.is_active
            )
            : null) ??
          workspace.activeBranch ??
          workspace.branches?.find((branch) => branch.is_active) ??
          null;

        if (workspace.restaurant?.id) {
          window.localStorage.setItem(
            "active_restaurant_id",
            workspace.restaurant.id
          );
        }

        if (activeBranch?.id) {
          window.localStorage.setItem("active_branch_id", activeBranch.id);

          window.dispatchEvent(
            new CustomEvent("branch-changed", {
              detail: {
                branchId: activeBranch.id,
                restaurantId: workspace.restaurant?.id ?? null,
              },
            })
          );
        }

        if (!cancelled) {
          setData({
            ...workspace,
            activeBranch,
          });
        }
      } catch (err) {
        console.error("Sidebar workspace error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load workspace."
          );

          setData(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadWorkspace();

    return () => {
      cancelled = true;
    };
  }, [router]);

  /* Listen for Supabase auth changes */

  useEffect(() => {
    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setData(null);
        setProfileOpen(false);

        if (pathname !== "/login") {
          router.replace("/login");
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [pathname, router]);

  /* Close menus when clicking outside */

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }

      if (branchRef.current && !branchRef.current.contains(target)) {
        setBranchOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  /* Switch active branch */

  const handleBranchChange = (branch: SidebarBranch) => {
    if (!branch.is_active || branch.id === data?.activeBranch?.id) {
      setBranchOpen(false);
      return;
    }

    setSwitchingBranch(branch.id);

    try {
      window.localStorage.setItem("active_branch_id", branch.id);

      if (data?.restaurant?.id) {
        window.localStorage.setItem(
          "active_restaurant_id",
          data.restaurant.id
        );

        window.dispatchEvent(
          new CustomEvent("branch-changed", {
            detail: {
              branchId: branch.id,
              restaurantId: data.restaurant.id,
            },
          })
        );
      }

      setData((current) =>
        current
          ? {
            ...current,
            activeBranch: branch,
          }
          : current
      );

      setBranchOpen(false);
    } finally {
      setSwitchingBranch(null);
    }
  };

  /* Profile navigation */

  const handleProfileLink = () => {
    setProfileOpen(false);
    setBranchOpen(false);
    onClose();
  };

  /* Logout */

  const handleLogout = async () => {
    setProfileOpen(false);

    try {
      const supabase = createClient();

      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) {
        console.error("Logout error:", signOutError);
      }
    } finally {
      window.localStorage.removeItem("active_branch_id");
      window.localStorage.removeItem("active_restaurant_id");

      onClose();
      router.replace("/login");
      router.refresh();
    }
  };

  /* Display values */

  const userName = getUserName(data?.user);
  const userEmail = data?.user?.email?.trim() ?? "";
  const initials = getInitials(userName, userEmail);

  const restaurantName =
    data?.restaurant?.name?.trim() ?? "Restaurant";

  const branchName =
    data?.activeBranch?.name?.trim() ?? "Branch";

  const branchCity =
    data?.activeBranch?.city?.trim() ?? "";

  const rawRole = data?.membership?.role?.toLowerCase() ?? "";
  const isOwner = rawRole === "owner";
  const role = formatRole(data?.membership?.role);
  const logoUrl = data?.restaurant?.logo_url ?? null;

  // The /auth/me endpoint does not currently provide an orders count.
  const orderCount = 0;

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <>
      {/* Mobile overlay */}

      {open && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Sidebar */}

      <aside
        data-collapsed={String(collapsed)}
        data-mobile-open={String(open)}
        className="app-sidebar"
      >
        {/* Brand header */}

        <div
          className={`app-sidebar-header relative ${collapsed ? "justify-center" : "justify-between"
            }`}
        >
          <Link
            href="/dashboard"
            onClick={onClose}
            title={collapsed ? "Bombay Desk" : undefined}
            className={`flex min-w-0 items-center ${collapsed ? "justify-center" : ""
              }`}
          >
            <BombayDeskLogo
              showName={!collapsed}
              showSubtitle={!collapsed}
              size={collapsed ? 25 : 25}
            />
          </Link>

          {/* Desktop collapse button */}

          <button
            type="button"
            onClick={toggleSidebar}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`app-icon-button hidden h-8 w-8 lg:flex ${collapsed
              ? "absolute -right-4 top-4 z-[80] shadow-lg"
              : "ml-auto"
              }`}
          >
            {collapsed ? (
              <PanelLeftOpen size={16} />
            ) : (
              <PanelLeftClose size={16} />
            )}
          </button>

          {/* Mobile close button */}


        </div>

        {/* Restaurant / branch selector */}

        <div
          ref={branchRef}
          className="relative shrink-0 border-b border-[var(--border)] p-3"
        >
          <button
            type="button"
            disabled={
              !hydrated ||
              Boolean(loading) ||
              !Boolean(data?.branches?.length)
            }
            onClick={() => setBranchOpen((value) => !value)}
            title={
              collapsed
                ? `${restaurantName} · ${branchName}`
                : undefined
            }
            className={`flex w-full items-center rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface-raised)] text-left transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] disabled:cursor-default ${collapsed ? "justify-center p-2" : "gap-3 p-2.5"
              }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <Utensils size={17} />
              )}
            </div>

            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[var(--ink)]">
                    {loading ? "Loading..." : restaurantName}
                  </p>
                  <p className="mt-1 truncate text-[10px] text-[var(--muted)]">
                    {loading ? "Loading branch..." : branchName}
                    {!loading && branchCity ? ` · ${branchCity}` : ""}
                  </p>
                </div>

                {switchingBranch ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--accent)]" />
                ) : (
                  <ChevronDown
                    size={15}
                    className={`shrink-0 text-[var(--muted)] transition-transform ${branchOpen ? "rotate-180" : ""
                      }`}
                  />
                )}
              </>
            )}
          </button>

          {/* Branch dropdown */}

          {branchOpen && (data?.branches?.length ?? 0) > 0 && (
            <div
              className={`app-card absolute top-[calc(100%-4px)] z-[90] overflow-hidden p-1.5 shadow-xl ${collapsed ? "left-[68px] w-[230px]" : "left-3 right-3"
                }`}
            >
              <div className="px-3 py-2">
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Switch branch
                </p>
              </div>

              <div className="max-h-64 overflow-y-auto">
                {(data?.branches ?? []).map((branch) => {
                  const active = branch.id === data?.activeBranch?.id;

                  return (
                    <button
                      key={branch.id}
                      type="button"
                      disabled={!branch.is_active || switchingBranch !== null}
                      onClick={() => handleBranchChange(branch)}
                      className={`flex w-full items-center gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-left transition ${active
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : branch.is_active
                          ? "text-[var(--ink-secondary)] hover:bg-[var(--surface-raised)]"
                          : "cursor-not-allowed text-[var(--subtle)]"
                        }`}
                    >
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-[10px] font-bold ${active
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "bg-[var(--surface-raised)] text-[var(--muted)]"
                          }`}
                      >
                        {branch.code?.slice(0, 2).toUpperCase() ||
                          branch.name.slice(0, 2).toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">
                          {branch.name}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-[var(--muted)]">
                          {branch.city ||
                            branch.state ||
                            branch.code ||
                            "Branch"}
                        </p>
                      </div>

                      {active && (
                        <span className="rounded-full bg-[var(--accent-soft)] px-2 py-1 text-[8px] font-bold text-[var(--accent)]">
                          Active
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {isOwner && (
                <Link
                  href="/settings"
                  onClick={() => {
                    setBranchOpen(false);
                    onClose();
                  }}
                  className="mt-1 flex items-center justify-center border-t border-[var(--border)] px-3 py-3 text-[10px] font-semibold text-[var(--muted)] transition hover:text-[var(--accent)]"
                >
                  Manage branches in Settings
                </Link>
              )}
            </div>
          )}

          {error && !collapsed && (
            <p className="app-error mt-2 px-1 leading-4">{error}</p>
          )}
        </div>

        {/* Main navigation */}

        <nav className="app-sidebar-nav">
          {navigation.map((group) => (
            <div key={group.section} className="mb-6">
              {!collapsed && (
                <p className="mb-2.5 px-3 text-[9px] font-bold uppercase tracking-[0.15em] text-[var(--muted)]">
                  {group.section}
                </p>
              )}

              {collapsed && (
                <div className="mx-auto mb-3 h-px w-7 bg-[var(--border)]" />
              )}

              <div className="space-y-1">
                {group.items
                  .filter((item) => {
                    const permissions: Record<string, string[]> = {
                      Dashboard: ["owner", "manager", "cashier", "kitchen", "waiter", "inventory"],
                      POS: ["owner", "manager", "cashier"],
                      Kitchen: ["owner", "manager", "kitchen"],
                      Orders: ["owner", "manager", "cashier", "kitchen", "waiter"],
                      Tables: ["owner", "manager", "cashier", "waiter"],
                      Menu: ["owner", "manager", "cashier", "kitchen", "waiter", "inventory"],
                      Staff: ["owner", "manager"],
                      Reports: ["owner", "manager"],
                      Printer: ["owner", "manager"],
                    };

                    return permissions[item.label]?.includes(rawRole) ?? false;
                  })
                  .map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);

                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={onClose}
                        title={collapsed ? item.label : undefined}
                        aria-current={active ? "page" : undefined}
                        className={`app-sidebar-item group relative ${collapsed ? "justify-center px-0" : ""
                          }`}
                      >
                        <Icon
                          size={17}
                          strokeWidth={active ? 2.2 : 1.8}
                          className="shrink-0"
                        />

                        {!collapsed && (
                          <span className="flex-1">{item.label}</span>
                        )}

                        {!collapsed &&
                          item.label === "Orders" &&
                          orderCount > 0 && (
                            <span className="rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9px] font-bold text-[var(--accent)]">
                              {orderCount > 99 ? "99+" : orderCount}
                            </span>
                          )}

                        {collapsed && (
                          <span className="pointer-events-none absolute left-[58px] z-[100] whitespace-nowrap rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-[10px] font-medium text-[var(--ink)] opacity-0 shadow-lg transition group-hover:opacity-100">
                            {item.label}
                          </span>
                        )}
                      </Link>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom section */}

        <div className="app-sidebar-footer">
          {/* Theme switch */}

          <button
            type="button"
            onClick={toggleTheme}
            title={
              collapsed
                ? theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
                : undefined
            }
            aria-label={
              theme === "dark"
                ? "Switch to light mode"
                : "Switch to dark mode"
            }
            className={`app-sidebar-item mb-2 w-full ${collapsed ? "justify-center px-0" : ""
              }`}
          >
            {theme === "dark" ? (
              <Sun size={17} className="shrink-0" />
            ) : (
              <Moon size={17} className="shrink-0" />
            )}

            {!collapsed && (
              <>
                <span className="flex-1 text-left">
                  {theme === "dark" ? "Light mode" : "Dark mode"}
                </span>

                <span className="text-[10px] text-[var(--muted)]">
                  {theme === "dark" ? "OFF" : "ON"}
                </span>
              </>
            )}
          </button>
          {/* Settings */}

          {isOwner && (
            <Link
              href="/settings"
              onClick={onClose}
              title={collapsed ? "Settings" : undefined}
              aria-current={
                pathname.startsWith("/settings") ? "page" : undefined
              }
              className={`app-sidebar-item mb-2 ${collapsed ? "justify-center px-0" : ""
                }`}
            >
              <Settings size={17} className="shrink-0" />
              {!collapsed && <span>Settings</span>}
            </Link>
          )}

          {/* Profile */}

          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((value) => !value)}
              title={collapsed ? userName || "Profile" : undefined}
              className={`flex w-full items-center rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface-raised)] text-left transition hover:bg-[var(--surface-hover)] ${collapsed ? "justify-center p-1.5" : "gap-3 p-2"
                }`}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]">
                {initials}
              </div>

              {!collapsed && (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[var(--ink)]">
                      {userName || "Restaurant User"}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-[var(--muted)]">
                      {role}
                    </p>
                  </div>

                  <ChevronDown
                    size={14}
                    className={`shrink-0 text-[var(--muted)] transition-transform ${profileOpen ? "rotate-180" : ""
                      }`}
                  />
                </>
              )}
            </button>

            {/* Profile dropdown */}

            {profileOpen && (
              <div
                className={`app-card absolute bottom-full z-[100] mb-2 overflow-hidden p-0 shadow-xl ${collapsed ? "left-[58px] w-[220px]" : "left-0 right-0"
                  }`}
              >
                <div className="border-b border-[var(--border)] px-4 py-3">
                  <p className="truncate text-xs font-semibold text-[var(--ink)]">
                    {userName || "Restaurant User"}
                  </p>
                  <p className="mt-1 truncate text-[10px] text-[var(--muted)]">
                    {userEmail || "No email"}
                  </p>
                </div>

                <Link
                  href="/profile"
                  onClick={handleProfileLink}
                  className="block px-4 py-3 text-xs text-[var(--ink-secondary)] transition hover:bg-[var(--surface-raised)] hover:text-[var(--accent)]"
                >
                  Profile
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full border-t border-[var(--border)] px-4 py-3 text-left text-xs font-medium text-[var(--err)] transition hover:bg-[var(--status-offline-bg)]"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile bottom navigation */}

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-[60] border-t border-[var(--border)] bg-[var(--surface)]/95 px-2 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] shadow-[0_-8px_25px_rgba(0,0,0,0.08)] backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {mobileNavigation
            .filter((item) => {
              const permissions: Record<string, string[]> = {
                Home: ["owner", "manager", "cashier", "kitchen", "waiter", "inventory"],
                POS: ["owner", "manager", "cashier"],
                Kitchen: ["owner", "manager", "kitchen"],
                Orders: ["owner", "manager", "cashier", "kitchen", "waiter"],
                More: ["owner", "manager", "cashier", "waiter"],
              };

              return permissions[item.label]?.includes(rawRole) ?? false;
            })
            .map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-[var(--radius-control)] px-1 text-[10px] font-semibold transition ${active
                    ? "bg-[var(--surface-raised)] text-[var(--accent)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--ink)]"
                    }`}
                >
                  <Icon size={19} strokeWidth={active ? 2.2 : 1.8} />
                  <span>{item.label}</span>

                  {active && (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[var(--accent)]" />
                  )}
                </Link>
              );
            })}
        </div>
      </nav>
    </>
  );
}
