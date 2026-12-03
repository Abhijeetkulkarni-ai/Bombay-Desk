"use client";

import {
  BarChart3,
  ChefHat,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Table2,
  UserRound,
  Users,
  Utensils,
  X,
  Printer,
} from "lucide-react";

import Link from "next/link";
import {
  usePathname,
  useRouter,
} from "next/navigation";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { createClient } from "@/lib/supabase/client";

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000/api/v1"
).replace(/\/$/, "");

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
      // {
      //   label: "Customers",
      //   href: "/customers",
      //   icon: Users,
      // },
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

function getUserName(
  user?: SidebarUser | null,
) {
  const metadata =
    user?.metadata ?? {};

  const fullName =
    typeof metadata.full_name ===
      "string"
      ? metadata.full_name.trim()
      : "";

  if (fullName) {
    return fullName;
  }

  const name =
    typeof metadata.name ===
      "string"
      ? metadata.name.trim()
      : "";

  if (name) {
    return name;
  }

  return "";
}

function getInitials(
  name?: string | null,
  email?: string | null,
) {
  const value =
    (name ?? "").trim();

  if (value) {
    const parts =
      value
        .split(/\s+/)
        .filter(Boolean);

    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]
        }`.toUpperCase();
    }

    return value
      .slice(0, 2)
      .toUpperCase();
  }

  const emailName =
    (email ?? "")
      .split("@")[0]
      ?.trim();

  if (emailName) {
    return emailName
      .slice(0, 2)
      .toUpperCase();
  }

  return "U";
}

function formatRole(
  role?: string | null,
) {
  if (!role) {
    return "Restaurant User";
  }

  return role
    .replace(/[_-]+/g, " ")
    .replace(
      /\b\w/g,
      (letter) =>
        letter.toUpperCase(),
    );
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function Sidebar({
  open,
  onClose,
}: SidebarProps) {
  const pathname =
    usePathname();

  const router =
    useRouter();

  const [profileOpen, setProfileOpen] =
    useState(false);

  const [branchOpen, setBranchOpen] =
    useState(false);

  const [switchingBranch, setSwitchingBranch] =
    useState<string | null>(null);

  const [data, setData] =
    useState<SidebarData | null>(
      null,
    );

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(
      null,
    );

  const profileRef =
    useRef<HTMLDivElement>(null);

  const branchRef =
    useRef<HTMLDivElement>(null);

  /* ------------------------------------------------------------------------ */
  /* Active navigation                                                        */
  /* ------------------------------------------------------------------------ */

  const isActive = (
    href: string,
  ) => {
    if (href === "/dashboard") {
      return pathname ===
        "/dashboard";
    }

    return (
      pathname === href ||
      pathname.startsWith(
        `${href}/`,
      )
    );
  };

  /* ------------------------------------------------------------------------ */
  /* Load authenticated workspace                                            */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    let cancelled = false;

    async function loadWorkspace() {
      try {
        setLoading(true);
        setError(null);

        const supabase =
          createClient();

        /* ------------------------------------------------------------------ */
        /* Supabase session                                                    */
        /* ------------------------------------------------------------------ */

        const {
          data: {
            session,
          },
          error:
          sessionError,
        } =
          await supabase.auth.getSession();

        if (sessionError) {
          throw new Error(
            sessionError.message,
          );
        }

        if (
          !session?.access_token
        ) {
          if (!cancelled) {
            setData(null);
          }

          router.replace(
            "/login",
          );

          return;
        }

        /* ------------------------------------------------------------------ */
        /* Backend /auth/me                                                     */
        /* ------------------------------------------------------------------ */

        const response =
          await fetch(
            `${API_URL}/auth/me`,
            {
              method: "GET",

              headers: {
                Accept:
                  "application/json",

                Authorization:
                  `Bearer ${session.access_token}`,
              },

              cache: "no-store",
            },
          );

        const result =
          await response
            .json()
            .catch(
              () => null,
            );

        /* ------------------------------------------------------------------ */
        /* Authentication failure                                             */
        /* ------------------------------------------------------------------ */

        if (
          response.status ===
          401
        ) {
          await supabase.auth.signOut();

          if (!cancelled) {
            setData(null);
          }

          router.replace(
            "/login",
          );

          return;
        }

        if (!response.ok) {
          throw new Error(
            result?.message ??
            "Unable to load your workspace.",
          );
        }

        if (
          !result?.success ||
          !result?.data
        ) {
          throw new Error(
            result?.message ??
            "Invalid workspace response.",
          );
        }

        const workspace =
          result.data as SidebarData;

        /* ------------------------------------------------------------------ */
        /* No restaurant yet                                                  */
        /* ------------------------------------------------------------------ */

        if (
          !workspace.restaurant
        ) {
          if (!cancelled) {
            setData(workspace);
          }

          /*
           * User is authenticated but has not
           * completed restaurant onboarding.
           */
          router.replace(
            "/onboarding",
          );

          return;
        }

        /* ------------------------------------------------------------------ */
        /* Resolve branch                                                     */
        /* ------------------------------------------------------------------ */

        const storedBranchId =
          typeof window !== "undefined"
            ? window.localStorage.getItem(
                "active_branch_id",
              )
            : null;

        const activeBranch =
          (storedBranchId
            ? workspace.branches?.find(
                (branch) =>
                  branch.id ===
                    storedBranchId &&
                  branch.is_active,
              )
            : null) ??
          workspace.activeBranch ??
          workspace.branches?.find(
            (branch) =>
              branch.is_active,
          ) ??
          null;

        /* ------------------------------------------------------------------ */
        /* Store restaurant context                                           */
        /* ------------------------------------------------------------------ */

        if (
          typeof window !==
          "undefined"
        ) {
          if (
            workspace.restaurant
              ?.id
          ) {
            window.localStorage.setItem(
              "active_restaurant_id",
              workspace.restaurant.id,
            );
          }

          if (
            activeBranch?.id
          ) {
            window.localStorage.setItem(
              "active_branch_id",
              activeBranch.id,
            );

            /*
             * Notify Tables/Menu/other pages
             * that the active branch is ready.
             */
            window.dispatchEvent(
              new CustomEvent(
                "branch-changed",
                {
                  detail: {
                    branchId:
                      activeBranch.id,

                    restaurantId:
                      workspace
                        .restaurant
                        ?.id ??
                      null,
                  },
                },
              ),
            );
          }
        }

        /* ------------------------------------------------------------------ */
        /* Update state                                                       */
        /* ------------------------------------------------------------------ */

        if (!cancelled) {
          setData({
            ...workspace,
            activeBranch,
          });
        }
      } catch (err) {
        console.error(
          "Sidebar workspace error:",
          err,
        );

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
    const supabase =
      createClient();

    const {
      data: {
        subscription,
      },
    } =
      supabase.auth.onAuthStateChange(
        (
          event,
        ) => {
          if (
            event ===
            "SIGNED_OUT" ||
            event ===
            "USER_DELETED"
          ) {
            setData(null);
            setProfileOpen(false);

            if (
              pathname !==
              "/login"
            ) {
              router.replace(
                "/login",
              );
            }
          }
        },
      );

    return () => {
      subscription.unsubscribe();
    };
  }, [
    pathname,
    router,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Close profile menu when clicking outside                                 */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    const handleClickOutside = (
      event: MouseEvent,
    ) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(
          event.target as Node,
        )
      ) {
        setProfileOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleClickOutside,
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside,
      );
    };
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Close branch selector when clicking outside                              */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    const handleClickOutside = (
      event: MouseEvent,
    ) => {
      if (
        branchRef.current &&
        !branchRef.current.contains(
          event.target as Node,
        )
      ) {
        setBranchOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleClickOutside,
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside,
      );
    };
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Switch active branch                                                     */
  /* ------------------------------------------------------------------------ */

  const handleBranchChange = (
    branch: SidebarBranch,
  ) => {
    if (
      !branch.is_active ||
      branch.id === data?.activeBranch?.id
    ) {
      setBranchOpen(false);
      return;
    }

    setSwitchingBranch(branch.id);

    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "active_branch_id",
          branch.id,
        );

        if (data?.restaurant?.id) {
          window.localStorage.setItem(
            "active_restaurant_id",
            data.restaurant.id,
          );

          window.dispatchEvent(
            new CustomEvent(
              "branch-changed",
              {
                detail: {
                  branchId: branch.id,
                  restaurantId:
                    data.restaurant.id,
                },
              },
            ),
          );
        }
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

  const handleProfileLink =
    () => {
      setProfileOpen(false);
      setBranchOpen(false);
      onClose();
    };

  /* ------------------------------------------------------------------------ */
  /* Logout                                                                   */
  /* ------------------------------------------------------------------------ */

  const handleLogout =
    async () => {
      setProfileOpen(false);

      try {
        const supabase =
          createClient();

        const {
          error:
          signOutError,
        } =
          await supabase.auth.signOut();

        if (signOutError) {
          console.error(
            "Logout error:",
            signOutError,
          );
        }
      } finally {
        if (
          typeof window !==
          "undefined"
        ) {
          window.localStorage.removeItem(
            "active_branch_id",
          );

          window.localStorage.removeItem(
            "active_restaurant_id",
          );
        }

        onClose();

        router.replace(
          "/login",
        );

        router.refresh();
      }
    };

  /* ------------------------------------------------------------------------ */
  /* Display values                                                           */
  /* ------------------------------------------------------------------------ */

  const userName =
    getUserName(
      data?.user,
    );

  const userEmail =
    data?.user?.email?.trim() ??
    "";

  const initials =
    getInitials(
      userName,
      userEmail,
    );

  const restaurantName =
    data?.restaurant?.name?.trim() ??
    "Restaurant";

  const branchName =
    data?.activeBranch?.name?.trim() ??
    "Branch";

  const branchCity =
    data?.activeBranch?.city?.trim() ??
    "";

  const role =
    formatRole(
      data?.membership?.role,
    );

  const logoUrl =
    data?.restaurant
      ?.logo_url ??
    null;

  /*
   * We don't currently have an orders count
   * from /auth/me.
   *
   * Keep this at zero until the dashboard/
   * orders API provides a real count.
   */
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
          className="fixed inset-0 z-40 bg-[#073b2d]/30 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 hidden w-[270px] flex-col border-r border-white/10 bg-[#063b2c] text-white shadow-[12px_0_40px_rgba(6,59,44,0.12)] transition-transform duration-300 lg:flex ${open
            ? "translate-x-0"
            : "-translate-x-full"
          } lg:translate-x-0`}
      >
        {/* ---------------------------------------------------------------- */}
        {/* Logo                                                             */}
        {/* ---------------------------------------------------------------- */}

        <div className="flex h-[82px] items-center justify-between border-b border-white/10 bg-[#063b2c] px-5">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#dff18e] text-[#063b2c]">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <ChefHat
                  size={19}
                />
              )}
            </div>

            <div>
              <div className="font-serif text-xl font-semibold leading-none tracking-[-0.04em]">
                BOMBAY DESK
              </div>

              <div className="mt-1 text-[8px] uppercase tracking-[0.15em] text-white/40">
                Restaurant Platform
              </div>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="lg:hidden"
            aria-label="Close navigation"
          >
            <X size={19} />
          </button>
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Restaurant selector                                              */}
        {/* ---------------------------------------------------------------- */}

        <div
          ref={branchRef}
          className="relative border-b border-white/10 p-4"
        >
          <button
            type="button"
            disabled={
              loading ||
              !data?.branches?.length
            }
            onClick={() =>
              setBranchOpen((value) => !value)
            }
            className="flex w-full items-center gap-3 rounded-xl bg-white/[0.07] p-3 text-left transition hover:bg-white/[0.11] disabled:cursor-default"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#8fb55a] text-[#063b2c]">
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

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold">
                {loading ? "Loading..." : restaurantName}
              </p>

              <p className="mt-0.5 truncate text-[9px] text-white/40">
                {loading ? "Loading branch..." : branchName}
                {!loading && branchCity ? ` · ${branchCity}` : ""}
              </p>
            </div>

            {switchingBranch ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/20 border-t-[#dff18e]" />
            ) : (
              <ChevronDown
                size={14}
                className={`text-white/25 transition-transform ${
                  branchOpen ? "rotate-180" : ""
                }`}
              />
            )}
          </button>

          {branchOpen && data?.branches?.length > 0 && (
            <div className="absolute left-4 right-4 top-[calc(100%-4px)] z-[70] overflow-hidden rounded-2xl border border-white/10 bg-[#0a4635] p-1.5 shadow-2xl">
              <div className="px-3 py-2">
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/30">
                  Switch branch
                </p>
              </div>

              <div className="max-h-64 overflow-y-auto">
                {data.branches.map((branch) => {
                  const active =
                    branch.id === data.activeBranch?.id;

                  return (
                    <button
                      key={branch.id}
                      type="button"
                      disabled={
                        !branch.is_active ||
                        switchingBranch !== null
                      }
                      onClick={() =>
                        handleBranchChange(branch)
                      }
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        active
                          ? "bg-[#dff18e] text-[#063b2c]"
                          : branch.is_active
                            ? "text-white/75 hover:bg-white/[0.07] hover:text-white"
                            : "cursor-not-allowed text-white/25"
                      }`}
                    >
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold ${
                          active
                            ? "bg-[#063b2c]/10"
                            : "bg-white/[0.07]"
                        }`}
                      >
                        {branch.code?.slice(0, 2).toUpperCase() ||
                          branch.name.slice(0, 2).toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">
                          {branch.name}
                        </p>
                        <p
                          className={`mt-0.5 truncate text-[9px] ${
                            active
                              ? "text-[#063b2c]/60"
                              : "text-white/35"
                          }`}
                        >
                          {branch.city || branch.state || branch.code || "Branch"}
                        </p>
                      </div>

                      {active && (
                        <span className="rounded-full bg-[#063b2c] px-2 py-1 text-[8px] font-bold text-[#dff18e]">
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
                className="mt-1 flex items-center justify-center border-t border-white/10 px-3 py-2.5 text-[10px] font-semibold text-white/45 transition hover:text-white"
              >
                Manage branches in Settings
              </Link>
            </div>
          )}

          {error && (
            <p className="mt-2 px-1 text-[9px] leading-4 text-red-300">
              {error}
            </p>
          )}
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Navigation                                                        */}
        {/* ---------------------------------------------------------------- */}

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          {navigation.map(
            (group) => (
              <div
                key={
                  group.section
                }
                className="mb-7"
              >
                <p className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.18em] text-white/30">
                  {group.section}
                </p>

                <div className="space-y-1">
                  {group.items.map(
                    (item) => {
                      const Icon =
                        item.icon;

                      const active =
                        isActive(
                          item.href,
                        );

                      return (
                        <Link
                          key={
                            item.label
                          }
                          href={
                            item.href
                          }
                          onClick={
                            onClose
                          }
                          className={`group relative flex items-center gap-3 rounded-xl px-3 py-3 text-xs font-medium transition-all duration-200 ${active
                              ? "bg-[#dff18e]/12 text-[#dff18e] shadow-[inset_3px_0_0_#dff18e]"
                              : "text-white/55 hover:bg-white/[0.06] hover:text-white"
                            }`}
                        >
                          <Icon
                            size={16}
                            strokeWidth={
                              active
                                ? 2
                                : 1.7
                            }
                          />

                          <span className="flex-1">
                            {
                              item.label
                            }
                          </span>

                          {item.label ===
                            "Orders" &&
                            orderCount >
                            0 && (
                              <span className="rounded-full bg-[#dff18e] px-1.5 py-0.5 text-[8px] font-bold text-[#063b2c]">
                                {orderCount >
                                  99
                                  ? "99+"
                                  : orderCount}
                              </span>
                            )}
                        </Link>
                      );
                    },
                  )}
                </div>
              </div>
            ),
          )}
        </nav>

        {/* ---------------------------------------------------------------- */}
        {/* Bottom                                                            */}
        {/* ---------------------------------------------------------------- */}

        <div className="border-t border-white/10 p-4">
          {/* Settings */}
          <Link
            href="/settings"
            onClick={onClose}
            className={`mb-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs transition ${pathname.startsWith(
              "/settings",
            )
                ? "bg-white/10 text-[#dff18e]"
                : "text-white/50 hover:bg-white/[0.06] hover:text-white"
              }`}
          >
            <Settings
              size={16}
            />

            <span>
              Settings
            </span>
          </Link>

          {/* Profile */}
          <div
            ref={profileRef}
            className="relative"
          >
            <button
              type="button"
              onClick={() =>
                setProfileOpen(
                  (value) =>
                    !value,
                )
              }
              className="flex w-full items-center gap-3 rounded-xl bg-white/[0.06] p-3 text-left transition hover:bg-white/[0.09]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#dff18e] text-xs font-bold text-[#063b2c]">
                {initials}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">
                  {userName ||
                    "Restaurant User"}
                </p>

                <p className="mt-0.5 truncate text-[9px] text-white/40">
                  {role}
                </p>
              </div>

              <ChevronDown
                size={14}
                className={`text-white/30 transition-transform ${profileOpen
                    ? "rotate-180"
                    : ""
                  }`}
              />
            </button>

            {profileOpen && (
              <div className="absolute bottom-full left-0 right-0 mb-2 overflow-hidden rounded-2xl border border-white/10 bg-[#0a4635] shadow-2xl">
                <div className="border-b border-white/10 px-4 py-3">
                  <p className="truncate text-xs font-semibold text-white">
                    {userName ||
                      "Restaurant User"}
                  </p>

                  <p className="mt-1 truncate text-[10px] text-white/40">
                    {userEmail ||
                      "No email"}
                  </p>
                </div>

                <Link
                  href="/profile"
                  onClick={
                    handleProfileLink
                  }
                  className="block px-4 py-3 text-xs text-white/70 transition hover:bg-white/[0.06] hover:text-white"
                >
                  Profile
                </Link>

                <button
                  type="button"
                  onClick={
                    handleLogout
                  }
                  className="w-full border-t border-white/10 px-4 py-3 text-left text-xs font-medium text-red-300 transition hover:bg-red-500/10 hover:text-red-200"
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
        className="fixed inset-x-0 bottom-0 z-[60] border-t border-[#063b2c]/10 bg-white/95 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 shadow-[0_-12px_35px_rgba(6,59,44,0.12)] backdrop-blur-xl lg:hidden"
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
                className={`relative flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[10px] font-semibold transition-all duration-200 ${
                  active
                    ? "bg-[#063b2c] text-[#dff18e] shadow-sm"
                    : "text-[#063b2c]/45 hover:bg-[#063b2c]/5 hover:text-[#063b2c]"
                }`}
              >
                <Icon size={19} strokeWidth={active ? 2.3 : 1.8} />
                <span>{item.label}</span>
                {active && (
                  <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#dff18e]" />
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Extra bottom space so mobile page content is never hidden behind nav. */}
      
    </>
  );
}