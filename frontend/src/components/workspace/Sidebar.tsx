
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
  X,
} from "lucide-react";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { createClient } from "@/lib/supabase/client";

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000/api/v1"
).replace(/\/$/, "");

const SIDEBAR_STORAGE_KEY = "sidebar_collapsed";

/* -------------------------------------------------------------------------- */
/* Navigation                                                                 */
/* -------------------------------------------------------------------------- */

const navigation = [
  {
    section: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    section: "Operations",
    items: [
      {
        label: "POS",
        href: "/pos",
        icon: ClipboardList,
      },
      {
        label: "Kitchen",
        href: "/kitchen",
        icon: ChefHat,
      },
      {
        label: "Orders",
        href: "/orders",
        icon: ShoppingCart,
      },
      {
        label: "Tables",
        href: "/tables",
        icon: Table2,
      },
      {
        label: "Menu",
        href: "/menu",
        icon: Utensils,
      },
    ],
  },
  {
    section: "Management",
    items: [
      {
        label: "Staff",
        href: "/staff",
        icon: UserRound,
      },
      {
        label: "Reports",
        href: "/reports",
        icon: BarChart3,
      },
      {
        label: "Printer",
        href: "/printers",
        icon: Printer,
      },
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

  const name =
    typeof metadata.name === "string"
      ? metadata.name.trim()
      : "";

  return name;
}

function getInitials(
  name?: string | null,
  email?: string | null,
) {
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
  const [error, setError] = useState<string | null>(null);

  const profileRef = useRef<HTMLDivElement>(null);
  const branchRef = useRef<HTMLDivElement>(null);

  /* -------------------------------------------------------------------------- */
  /* Restore sidebar preference                                                 */
  /* -------------------------------------------------------------------------- */

  useEffect(() => {
    const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);

    if (saved !== null) {
      onCollapsedChange(saved === "true");
    }
  }, [onCollapsedChange]);

  const toggleSidebar = () => {
    const next = !collapsed;

    window.localStorage.setItem(
      SIDEBAR_STORAGE_KEY,
      String(next),
    );

    onCollapsedChange(next);

    setBranchOpen(false);
    setProfileOpen(false);
  };

  /* ------------------------------------------------------------------------ */
  /* Active navigation                                                        */
  /* ------------------------------------------------------------------------ */

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  /* ------------------------------------------------------------------------ */
  /* Load authenticated workspace                                             */
  /* ------------------------------------------------------------------------ */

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
            result?.message ?? "Unable to load your workspace.",
          );
        }

        if (!result?.success || !result?.data) {
          throw new Error(
            result?.message ?? "Invalid workspace response.",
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
                branch.id === storedBranchId && branch.is_active,
            )
            : null) ??
          workspace.activeBranch ??
          workspace.branches?.find((branch) => branch.is_active) ??
          null;

        if (workspace.restaurant?.id) {
          window.localStorage.setItem(
            "active_restaurant_id",
            workspace.restaurant.id,
          );
        }

        if (activeBranch?.id) {
          window.localStorage.setItem(
            "active_branch_id",
            activeBranch.id,
          );

          window.dispatchEvent(
            new CustomEvent("branch-changed", {
              detail: {
                branchId: activeBranch.id,
                restaurantId: workspace.restaurant?.id ?? null,
              },
            }),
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
              : "Unable to load workspace.",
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

  /* ------------------------------------------------------------------------ */
  /* Listen for Supabase auth changes                                         */
  /* ------------------------------------------------------------------------ */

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

    return () => {
      subscription.unsubscribe();
    };
  }, [pathname, router]);

  /* ------------------------------------------------------------------------ */
  /* Close menus when clicking outside                                        */
  /* ------------------------------------------------------------------------ */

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

  /* ------------------------------------------------------------------------ */
  /* Switch active branch                                                     */
  /* ------------------------------------------------------------------------ */

  const handleBranchChange = (branch: SidebarBranch) => {
    if (
      !branch.is_active ||
      branch.id === data?.activeBranch?.id
    ) {
      setBranchOpen(false);
      return;
    }

    setSwitchingBranch(branch.id);

    try {
      window.localStorage.setItem("active_branch_id", branch.id);

      if (data?.restaurant?.id) {
        window.localStorage.setItem(
          "active_restaurant_id",
          data.restaurant.id,
        );

        window.dispatchEvent(
          new CustomEvent("branch-changed", {
            detail: {
              branchId: branch.id,
              restaurantId: data.restaurant.id,
            },
          }),
        );
      }

      setData((current) =>
        current
          ? {
            ...current,
            activeBranch: branch,
          }
          : current,
      );

      setBranchOpen(false);
    } finally {
      setSwitchingBranch(null);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Profile navigation                                                       */
  /* ------------------------------------------------------------------------ */

  const handleProfileLink = () => {
    setProfileOpen(false);
    setBranchOpen(false);
    onClose();
  };

  /* ------------------------------------------------------------------------ */
  /* Logout                                                                   */
  /* ------------------------------------------------------------------------ */

  const handleLogout = async () => {
    setProfileOpen(false);

    try {
      const supabase = createClient();

      const { error: signOutError } =
        await supabase.auth.signOut();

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

  /* ------------------------------------------------------------------------ */
  /* Display values                                                           */
  /* ------------------------------------------------------------------------ */

  const userName = getUserName(data?.user);
  const userEmail = data?.user?.email?.trim() ?? "";
  const initials = getInitials(userName, userEmail);

  const restaurantName =
    data?.restaurant?.name?.trim() ?? "Restaurant";

  const branchName =
    data?.activeBranch?.name?.trim() ?? "Branch";

  const branchCity =
    data?.activeBranch?.city?.trim() ?? "";

  const role = formatRole(data?.membership?.role);
  const logoUrl = data?.restaurant?.logo_url ?? null;

  // The /auth/me endpoint does not currently provide an orders count.
  const orderCount = 0;

  /* ------------------------------------------------------------------------ */
  /* Hide sidebar completely on POS                                           */
  /* ------------------------------------------------------------------------ */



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
          className="fixed inset-0 z-40 bg-[#20251e]/25 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Desktop / mobile sidebar                                           */}
      {/* ------------------------------------------------------------------ */}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex flex-col
          border-r border-[#eaeae4]
          bg-[#fafaf8] text-[#292d26]
          shadow-[8px_0_30px_rgba(35,42,30,0.04)]
          transition-[width,transform] duration-300 ease-in-out
          ${collapsed ? "w-[270px] lg:w-[76px]" : "w-[270px]"}
          ${open ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        {/* Header / brand */}

        <div
          className={`
            relative flex h-[76px] shrink-0 items-center
            border-b border-[#eeeee8] px-3
            ${collapsed ? "justify-center" : "justify-between"}
          `}
        >
          <Link
            href="/dashboard"
            onClick={onClose}
            title={collapsed ? "Bombay Desk" : undefined}
            className={`flex min-w-0 items-center ${collapsed ? "justify-center" : "gap-3"
              }`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#e9efe4] text-[#526b45]">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <ChefHat size={20} strokeWidth={1.8} />
              )}
            </div>

            {!collapsed && (
              <div className="min-w-0">
                <div className="whitespace-nowrap text-[15px] font-bold leading-none tracking-[-0.045em] text-[#292d26]">
                  BOMBAY DESK
                </div>
                <div className="mt-1.5 whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.14em] text-[#999d92]">
                  Restaurant Platform
                </div>
              </div>
            )}
          </Link>

          {/* Desktop collapse / expand button */}

          <button
            type="button"
            onClick={toggleSidebar}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`
              hidden h-8 w-8 shrink-0 items-center justify-center
              rounded-lg text-[#777d70]
              transition hover:bg-[#eef0e9] hover:text-[#43583a]
              lg:flex
              ${collapsed ? "absolute -right-4 top-6 z-[80] border border-[#e9eae3] bg-white shadow-sm" : ""}
            `}
          >
            {collapsed ? (
              <PanelLeftOpen size={17} />
            ) : (
              <PanelLeftClose size={17} />
            )}
          </button>

          {/* Mobile close button */}

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#777d70] hover:bg-[#eef0e9] lg:hidden"
            aria-label="Close navigation"
          >
            <X size={19} />
          </button>
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Restaurant / branch selector                                    */}
        {/* ---------------------------------------------------------------- */}

        <div
          ref={branchRef}
          className="relative shrink-0 border-b border-[#eeeee8] p-3"
        >
          <button
            type="button"
            disabled={loading || !data?.branches?.length}
            onClick={() => setBranchOpen((value) => !value)}
            title={collapsed ? `${restaurantName} · ${branchName}` : undefined}
            className={`
              flex w-full items-center rounded-xl
              border border-[#eeeee8] bg-white
              text-left transition
              hover:border-[#dfe5d8] hover:bg-[#fcfcfa]
              disabled:cursor-default
              ${collapsed ? "justify-center p-2" : "gap-3 p-3"}
            `}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#e9efe4] text-[#526b45]">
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
                  <p className="truncate text-xs font-semibold text-[#33382f]">
                    {loading ? "Loading..." : restaurantName}
                  </p>
                  <p className="mt-1 truncate text-[10px] text-[#969a90]">
                    {loading ? "Loading branch..." : branchName}
                    {!loading && branchCity ? ` · ${branchCity}` : ""}
                  </p>
                </div>

                {switchingBranch ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#e5e9df] border-t-[#718b60]" />
                ) : (
                  <ChevronDown
                    size={15}
                    className={`shrink-0 text-[#9a9e94] transition-transform ${branchOpen ? "rotate-180" : ""
                      }`}
                  />
                )}
              </>
            )}
          </button>

          {/* Branch dropdown */}

          {branchOpen && (data?.branches?.length ?? 0) > 0 && (
            <div
              className={`
                absolute top-[calc(100%-4px)] z-[90]
                overflow-hidden rounded-xl border border-[#e9eae3]
                bg-white p-1.5 shadow-[0_14px_40px_rgba(30,40,25,0.12)]
                ${collapsed ? "left-[68px] w-[230px]" : "left-3 right-3"}
              `}
            >
              <div className="px-3 py-2">
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#a0a397]">
                  Switch branch
                </p>
              </div>

              <div className="max-h-64 overflow-y-auto">
                {(data?.branches ?? []).map((branch) => {
                  const active =
                    branch.id === data?.activeBranch?.id;

                  return (
                    <button
                      key={branch.id}
                      type="button"
                      disabled={
                        !branch.is_active ||
                        switchingBranch !== null
                      }
                      onClick={() => handleBranchChange(branch)}
                      className={`
                        flex w-full items-center gap-3 rounded-lg
                        px-3 py-2.5 text-left transition
                        ${active
                          ? "bg-[#edf2e8] text-[#49623e]"
                          : branch.is_active
                            ? "text-[#5e6458] hover:bg-[#f5f6f1]"
                            : "cursor-not-allowed text-[#c2c5bc]"
                        }
                      `}
                    >
                      <div
                        className={`
                          flex h-8 w-8 shrink-0 items-center justify-center
                          rounded-lg text-[10px] font-bold
                          ${active
                            ? "bg-[#dfe9d6] text-[#49623e]"
                            : "bg-[#f0f1eb] text-[#777d70]"
                          }
                        `}
                      >
                        {branch.code?.slice(0, 2).toUpperCase() ||
                          branch.name.slice(0, 2).toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">
                          {branch.name}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-[#999d92]">
                          {branch.city ||
                            branch.state ||
                            branch.code ||
                            "Branch"}
                        </p>
                      </div>

                      {active && (
                        <span className="rounded-full bg-[#dfe9d6] px-2 py-1 text-[8px] font-bold text-[#49623e]">
                          Active
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <Link
                href="/settings"
                onClick={() => {
                  setBranchOpen(false);
                  onClose();
                }}
                className="mt-1 flex items-center justify-center border-t border-[#eeeee8] px-3 py-3 text-[10px] font-semibold text-[#7c8275] transition hover:text-[#49623e]"
              >
                Manage branches in Settings
              </Link>
            </div>
          )}

          {error && !collapsed && (
            <p className="mt-2 px-1 text-[10px] leading-4 text-red-500">
              {error}
            </p>
          )}
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Main navigation                                                  */}
        {/* ---------------------------------------------------------------- */}

        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-5">
          {navigation.map((group) => (
            <div key={group.section} className="mb-6">
              {!collapsed && (
                <p className="mb-2.5 px-3 text-[9px] font-bold uppercase tracking-[0.16em] text-[#a0a397]">
                  {group.section}
                </p>
              )}

              {collapsed && (
                <div className="mx-auto mb-3 h-px w-7 bg-[#e9eae3]" />
              )}

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);

                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={onClose}
                      title={collapsed ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`
                        group relative flex min-h-[42px] items-center
                        rounded-xl py-2.5 text-xs font-medium
                        transition-all duration-200
                        ${collapsed ? "justify-center px-0" : "gap-3 px-3"}
                        ${active
                          ? "bg-[#eaf0e5] text-[#49623e]"
                          : "text-[#777d72] hover:bg-[#f0f1eb] hover:text-[#394b32]"
                        }
                      `}
                    >
                      {active && (
                        <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#718b60]" />
                      )}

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
                          <span className="rounded-full bg-[#e0ead8] px-1.5 py-0.5 text-[9px] font-bold text-[#49623e]">
                            {orderCount > 99 ? "99+" : orderCount}
                          </span>
                        )}

                      {/* Tooltip for collapsed navigation */}

                      {collapsed && (
                        <span className="pointer-events-none absolute left-[58px] z-[100] whitespace-nowrap rounded-lg bg-[#30372d] px-3 py-2 text-[10px] font-medium text-white opacity-0 shadow-lg transition group-hover:opacity-100">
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

        {/* ---------------------------------------------------------------- */}
        {/* Bottom section                                                   */}
        {/* ---------------------------------------------------------------- */}

        <div className="shrink-0 border-t border-[#eeeee8] p-3">
          {/* Settings */}

          <Link
            href="/settings"
            onClick={onClose}
            title={collapsed ? "Settings" : undefined}
            className={`
              mb-2 flex min-h-[42px] items-center rounded-xl
              py-2.5 text-xs font-medium transition
              ${collapsed ? "justify-center px-0" : "gap-3 px-3"}
              ${pathname.startsWith("/settings")
                ? "bg-[#eaf0e5] text-[#49623e]"
                : "text-[#777d72] hover:bg-[#f0f1eb] hover:text-[#394b32]"
              }
            `}
          >
            <Settings size={17} className="shrink-0" />
            {!collapsed && <span>Settings</span>}
          </Link>

          {/* Profile */}

          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((value) => !value)}
              title={collapsed ? userName || "Profile" : undefined}
              className={`
                flex w-full items-center rounded-xl
                border border-[#eeeee8] bg-white
                text-left transition hover:bg-[#f8f9f5]
                ${collapsed ? "justify-center p-1.5" : "gap-3 p-2.5"}
              `}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e7eddf] text-xs font-bold text-[#526b45]">
                {initials}
              </div>

              {!collapsed && (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#353a31]">
                      {userName || "Restaurant User"}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-[#969a90]">
                      {role}
                    </p>
                  </div>

                  <ChevronDown
                    size={14}
                    className={`shrink-0 text-[#9a9e94] transition-transform ${profileOpen ? "rotate-180" : ""
                      }`}
                  />
                </>
              )}
            </button>

            {/* Profile dropdown */}

            {profileOpen && (
              <div
                className={`
                  absolute bottom-full z-[100] mb-2
                  overflow-hidden rounded-xl border border-[#e9eae3]
                  bg-white shadow-[0_14px_40px_rgba(30,40,25,0.12)]
                  ${collapsed ? "left-[58px] w-[220px]" : "left-0 right-0"}
                `}
              >
                <div className="border-b border-[#eeeee8] px-4 py-3">
                  <p className="truncate text-xs font-semibold text-[#353a31]">
                    {userName || "Restaurant User"}
                  </p>
                  <p className="mt-1 truncate text-[10px] text-[#969a90]">
                    {userEmail || "No email"}
                  </p>
                </div>

                <Link
                  href="/profile"
                  onClick={handleProfileLink}
                  className="block px-4 py-3 text-xs text-[#686f62] transition hover:bg-[#f5f6f1] hover:text-[#49623e]"
                >
                  Profile
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full border-t border-[#eeeee8] px-4 py-3 text-left text-xs font-medium text-[#bd5b50] transition hover:bg-[#fff6f4]"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* ------------------------------------------------------------------ */}
      {/* Mobile bottom navigation                                          */}
      {/* ------------------------------------------------------------------ */}

      <nav
        aria-label="Mobile navigation"
        className="
          fixed inset-x-0 bottom-0 z-[60]
          border-t border-[#eaeae4]
          bg-white/95 px-2 pt-2
          pb-[max(8px,env(safe-area-inset-bottom))]
          shadow-[0_-8px_25px_rgba(35,42,30,0.06)]
          backdrop-blur-xl lg:hidden
        "
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {mobileNavigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={`
                  relative flex min-h-[58px] flex-col
                  items-center justify-center gap-1
                  rounded-xl px-1 text-[10px] font-semibold
                  transition-all duration-200
                  ${active
                    ? "bg-[#eaf0e5] text-[#49623e]"
                    : "text-[#92978b] hover:bg-[#f5f6f1] hover:text-[#49623e]"
                  }
                `}
              >
                <Icon size={19} strokeWidth={active ? 2.2 : 1.8} />
                <span>{item.label}</span>

                {active && (
                  <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#718b60]" />
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
