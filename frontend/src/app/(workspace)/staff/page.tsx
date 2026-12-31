"use client";

import Link from "next/link";
import {
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Copy,
  Mail,
  MoreHorizontal,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  X,
  KeyRound,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { getAuthMe } from "@/lib/api/auth";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useActiveBranch } from "@/hooks/pos/useActiveBranch";
import {
  listStaffMembers,
  registerCashier,
  deactivateStaffMember,
  reactivateStaffMember,
  revokeStaffMember,
  resetStaffPin,
  regenerateStaffActivationCode,
  type StaffMember as ApiStaffMember,
  type CashierRegistrationResponse,
  type StaffSecurityCodeResponse,
} from "@/lib/api/staff";

type StaffRole =
  | "Manager"
  | "Cashier"
  | "Waiter"
  | "Kitchen"
  | "Inventory";

type StaffStatus = "Active" | "Inactive";

type StaffMember = {
  id: string;
  staffId: string;
  name: string;
  role: StaffRole;
  phone: string;
  email: string;
  branch: string;
  joined: string;
  status: StaffStatus;
  pinConfigured: boolean;
  avatar: string;
};

const roles: Array<StaffRole | "All Roles"> = [
  "All Roles",
  "Manager",
  "Cashier",
  "Waiter",
  "Kitchen",
  "Inventory",
];

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function mapApiStaff(member: ApiStaffMember): StaffMember {
  const roleMap: Record<string, StaffRole> = {
    manager: "Manager",
    cashier: "Cashier",
    waiter: "Waiter",
    kitchen: "Kitchen",
    inventory: "Inventory",
  };

  return {
    id: member.id,
    staffId: member.staffId,
    name: member.name,
    role: roleMap[member.role] ?? "Cashier",
    phone: member.phone ?? "",
    email: member.email ?? "",
    branch: "Current branch",
    joined: formatDate(member.joinedAt),
    status: member.isActive ? "Active" : "Inactive",
    pinConfigured: member.pinConfigured,
    avatar: getInitials(member.name),
  };
}

export default function StaffPage() {
  const { branchId, initialized } = useActiveBranch();

  const [restaurantId, setRestaurantId] = useState("");
  const [currentRole, setCurrentRole] = useState("");
  const isOwner = currentRole === "owner";
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [search, setSearch] = useState("");
  const [activeRole, setActiveRole] =
    useState<StaffRole | "All Roles">("All Roles");
  const [activeStatus, setActiveStatus] =
    useState<StaffStatus | "All">("All");
  const [selectedStaff, setSelectedStaff] =
    useState<StaffMember | null>(null);

  const [staffAction, setStaffAction] = useState<
    "status" | "delete" | "reset-pin" | "regenerate-code" | null
  >(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [activation, setActivation] =
    useState<(CashierRegistrationResponse["activation"] & { cashierId: string }) | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    setRestaurantId(
      window.localStorage.getItem("active_restaurant_id") ?? "",
    );
  }, []);

  useEffect(() => {
    let active = true;

    getAuthMe()
      .then((data) => {
        if (active) {
          setCurrentRole(data.membership?.role?.toLowerCase() ?? "");
        }
      })
      .catch((error) => {
        console.error("Unable to load staff permissions:", error);
      });

    return () => {
      active = false;
    };
  }, []);
  const loadStaff = useCallback(async () => {
    if (!restaurantId || !branchId) {
      setStaff([]);
      setLoading(false);
      return;
    }

    try {
      setLoadError("");
      setRefreshing(true);

      const response = await listStaffMembers({
        restaurantId,
        branchId,
      });

      setStaff(response.members.map(mapApiStaff));
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Unable to load staff members.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [restaurantId, branchId]);

  useEffect(() => {
    if (!initialized || !restaurantId) return;

    void loadStaff();
  }, [initialized, restaurantId, branchId, refreshKey, loadStaff]);

  const filteredStaff = useMemo(() => {
    const query = search.toLowerCase().trim();

    return staff.filter((member) => {
      const matchesSearch =
        !query ||
        member.name.toLowerCase().includes(query) ||
        member.staffId.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query) ||
        member.phone.toLowerCase().includes(query) ||
        member.role.toLowerCase().includes(query);

      const matchesRole =
        activeRole === "All Roles" || member.role === activeRole;

      const matchesStatus =
        activeStatus === "All" || member.status === activeStatus;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [staff, search, activeRole, activeStatus]);

  const activeStaff = staff.filter(
    (member) => member.status === "Active",
  ).length;

  const inactiveStaff = staff.filter(
    (member) => member.status === "Inactive",
  ).length;

  const pendingPin = staff.filter(
    (member) => !member.pinConfigured,
  ).length;

  const frontOfHouse = staff.filter((member) =>
    ["Manager", "Cashier", "Waiter"].includes(member.role),
  ).length;

  const kitchenTeam = staff.filter(
    (member) => member.role === "Kitchen",
  ).length;

  function handleRegistered(
    result: CashierRegistrationResponse,
  ) {
    setShowAddModal(false);
    setActivation({
      ...result.activation,
      cashierId: result.cashier.cashierId,
    });
    setRefreshKey((current) => current + 1);
  }

  const ready =
    initialized && Boolean(restaurantId) && Boolean(branchId);

  return (
    <main className="app-main min-h-screen w-full min-w-0 overflow-x-clip bg-[var(--bg)] text-[var(--ink)]">
      <section className="app-content min-w-0">
        <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[var(--muted)]">
              <Link
                href="/dashboard"
                className="transition-colors hover:text-[var(--accent)]"
              >
                Overview
              </Link>

              <span>/</span>

              <span className="text-[var(--ink)]">Staff</span>
            </div>

            <h1 className="text-[25px] font-medium tracking-[-0.04em] text-[var(--ink)]">
              Staff
            </h1>

            <p className="mt-1 text-xs text-[var(--muted)]">
              Manage your team, roles and staff access.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadStaff()}
              disabled={!ready || refreshing}
              className="app-button app-button-secondary h-10 gap-2 px-3"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              disabled={!ready}
              className="app-button app-button-primary h-10 w-fit gap-2 px-4"
            >
              <Plus size={16} />
              Add staff
            </button>
          </div>
        </div>

        {!ready && (
          <div className="app-card mt-6 flex items-start gap-3 p-4">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-[var(--accent)]"
            />
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">
                Workspace not ready
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Select an active restaurant and branch to view its staff.
              </p>
            </div>
          </div>
        )}

        {/* Metrics */}
        <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard
            label="Total staff"
            value={staff.length.toString()}
            helper="Registered team members"
            icon={Users}
          />

          <MetricCard
            label="Active staff"
            value={activeStaff.toString()}
            helper="Active branch memberships"
            icon={CheckCircle2}
          />

          <MetricCard
            label="Inactive staff"
            value={inactiveStaff.toString()}
            helper="Inactive memberships"
            icon={Clock3}
          />

          <MetricCard
            label="PIN setup pending"
            value={pendingPin.toString()}
            helper="Staff yet to configure PIN"
            icon={KeyRound}
          />
        </div>

        {/* Team summary */}
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <SummaryCard
            label="Front of house"
            value={frontOfHouse.toString()}
            helper="Managers, cashiers and waiters"
            icon={Users}
          />

          <SummaryCard
            label="Kitchen team"
            value={kitchenTeam.toString()}
            helper="Kitchen staff assigned to this branch"
            icon={BriefcaseBusiness}
          />
        </div>

        {/* Role filters */}
        <div className="mt-7 overflow-x-auto">
          <div className="flex min-w-max gap-2">
            {roles.map((role) => (
              <button
                key={role}
                onClick={() => setActiveRole(role)}
                aria-pressed={activeRole === role}
                className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-colors ${activeRole === role
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                  }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {/* Status filters */}
        <div className="mt-3 flex flex-wrap gap-2">
          {(["All", "Active", "Inactive"] as const).map((status) => (
            <button
              key={status}
              onClick={() => setActiveStatus(status)}
              aria-pressed={activeStatus === status}
              className={`rounded-lg px-3 py-1.5 text-[10px] font-medium transition-colors ${activeStatus === status
                ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                : "bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                }`}
            >
              {status}
            </button>
          ))}
        </div>

        {/* Staff table */}
        <div className="app-card mt-4 overflow-hidden p-0">
          <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] px-5 py-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">
                Team directory
              </p>

              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {filteredStaff.length} team members
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1 sm:w-[230px]">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search staff..."
                  className="app-control h-9 w-full rounded-xl pl-9 pr-3 text-xs"
                />
              </div>

              <span className="app-button app-button-secondary hidden h-9 items-center gap-2 px-3 text-xs sm:flex">
                Current branch
                <ChevronDown size={13} />
              </span>
            </div>
          </div>

          {loadError && (
            <div className="flex items-start gap-2 border-b border-[var(--border)] px-5 py-4">
              <AlertCircle
                size={16}
                className="mt-0.5 shrink-0 text-[var(--accent)]"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[var(--ink)]">
                  Could not load staff
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {loadError}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadStaff()}
                className="text-xs font-semibold text-[var(--accent)]"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex min-h-[260px] items-center justify-center gap-3 text-sm text-[var(--muted)]">
              <RefreshCw size={16} className="animate-spin" />
              Loading staff...
            </div>
          ) : (
            <>
              {/* Desktop */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[850px]">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-left">
                      {[
                        "Staff member",
                        "Role",
                        "Contact",
                        "PIN access",
                        "Status",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)] first:px-5"
                        >
                          {heading}
                        </th>
                      ))}
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>

                  <tbody>
                    {filteredStaff.map((member) => (
                      <StaffRow
                        key={member.id}
                        member={member}
                        onClick={() => setSelectedStaff(member)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile */}
              <div className="divide-y divide-[var(--border)] md:hidden">
                {filteredStaff.map((member) => (
                  <button
                    key={member.id}
                    onClick={() => setSelectedStaff(member)}
                    className="w-full p-4 text-left transition-colors hover:bg-[var(--surface-hover)]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar initials={member.avatar} />

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--ink)]">
                            {member.name}
                          </p>

                          <p className="mt-1 text-xs text-[var(--muted)]">
                            {member.role}
                          </p>
                        </div>
                      </div>

                      <StatusBadge status={member.status} />
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[10px] text-[var(--muted)]">
                      <span>
                        {member.pinConfigured
                          ? "PIN configured"
                          : "PIN setup pending"}
                      </span>
                      <span>{member.joined}</span>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}

          {!loading && !loadError && filteredStaff.length === 0 && (
            <div className="app-empty flex min-h-[260px] flex-col items-center justify-center px-5 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-hover)] text-[var(--muted)]">
                <Search size={19} />
              </div>

              <p className="mt-4 text-sm font-semibold text-[var(--ink)]">
                No staff found
              </p>

              <p className="mt-1 max-w-[300px] text-xs text-[var(--muted)]">
                Try changing your search or filters, or add a cashier to this branch.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Staff drawer */}
      {selectedStaff && (
        <StaffDrawer
          member={selectedStaff}
          onClose={() => {
            setSelectedStaff(null);
            setStaffAction(null);
          }}
          onAction={setStaffAction}
        />
      )}

      {selectedStaff && staffAction && (
        <StaffActionModal
          member={selectedStaff}
          action={staffAction}
          restaurantId={restaurantId}
          branchId={branchId ?? ""}
          onCompleted={() => setRefreshKey((current) => current + 1)}
          onClose={() => setStaffAction(null)}
        />
      )}

      {/* Add cashier modal */}
      {isOwner && showAddModal && (
        <AddStaffModal
          restaurantId={restaurantId}
          branchId={branchId ?? ""}
          onClose={() => setShowAddModal(false)}
          onRegistered={handleRegistered}
        />
      )}

      {/* Activation code */}
      {activation && (
        <ActivationModal
          activation={activation}
          onClose={() => setActivation(null)}
        />
      )}
    </main>
  );
}

/* ---------------------------------- */
/* Metric */
/* ---------------------------------- */

function MetricCard({
  label,
  value,
  helper,
  icon: Icon,
}: {
  label: string;
  value: string;
  helper: string;
  icon: React.ComponentType<{ size?: number }>;
}) {
  return (
    <div className="app-card min-w-0 p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[11px] font-medium text-[var(--muted)]">
          {label}
        </p>

        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
          <Icon size={14} />
        </div>
      </div>

      <p className="mt-2 text-[22px] font-medium leading-none tracking-[-0.04em] text-[var(--ink)]">
        {value}
      </p>

      <p className="mt-2 truncate text-[10px] text-[var(--muted)]">
        {helper}
      </p>
    </div>
  );
}

/* ---------------------------------- */
/* Summary */
/* ---------------------------------- */

function SummaryCard({
  label,
  value,
  helper,
  icon: Icon,
}: {
  label: string;
  value: string;
  helper: string;
  icon: React.ComponentType<{ size?: number }>;
}) {
  return (
    <div className="app-card flex items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-[var(--muted)]">
          {label}
        </p>

        <p className="mt-1.5 text-[22px] font-medium leading-none tracking-[-0.04em] text-[var(--ink)]">
          {value}
        </p>

        <p className="mt-1.5 text-[10px] text-[var(--muted)]">
          {helper}
        </p>
      </div>

      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
        <Icon size={16} />
      </div>
    </div>
  );
}

/* ---------------------------------- */
/* Staff row */
/* ---------------------------------- */

function StaffRow({
  member,
  onClick,
}: {
  member: StaffMember;
  onClick: () => void;
}) {
  return (
    <tr
      onClick={onClick}
      className="cursor-pointer border-b border-[var(--border)] transition-colors last:border-b-0 hover:bg-[var(--surface-hover)]"
    >
      <td className="px-5 py-3">
        <div className="flex items-center gap-3">
          <Avatar initials={member.avatar} />

          <div>
            <p className="text-xs font-semibold text-[var(--ink)]">
              {member.name}
            </p>

            <p className="mt-1 text-[10px] text-[var(--muted)]">
              {member.staffId}
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-3">
        <span className="inline-flex rounded-lg bg-[var(--surface-hover)] px-2.5 py-1.5 text-[10px] font-semibold text-[var(--ink-secondary)]">
          {member.role}
        </span>
      </td>

      <td className="px-4 py-3">
        <p className="text-xs font-medium text-[var(--ink-secondary)]">
          {member.phone || "No phone added"}
        </p>
        <p className="mt-1 text-[10px] text-[var(--muted)]">
          {member.staffId || "No email"}
        </p>
      </td>

      <td className="px-4 py-3">
        {member.pinConfigured ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ok)]">
            <ShieldCheck size={14} />
            Configured
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
            <KeyRound size={14} />
            Setup pending
          </span>
        )}
      </td>

      <td className="px-4 py-3">
        <StatusBadge status={member.status} />
      </td>

      <td className="px-5 py-4 text-right">
        <button
          onClick={(event) => {
            event.stopPropagation();
            onClick();
          }}
          aria-label={`View ${member.name}`}
          className="app-icon-button h-8 w-8"
        >
          <MoreHorizontal size={16} />
        </button>
      </td>
    </tr>
  );
}

/* ---------------------------------- */
/* Avatar */
/* ---------------------------------- */

function Avatar({ initials }: { initials: string }) {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[11px] font-semibold text-[var(--accent)]">
      {initials || "ST"}
    </div>
  );
}

/* ---------------------------------- */
/* Status */
/* ---------------------------------- */

function StatusBadge({
  status,
}: {
  status: StaffStatus;
}) {
  const styles: Record<
    StaffStatus,
    { bg: string; text: string; dot: string }
  > = {
    Active: {
      bg: "bg-[var(--accent-soft)]",
      text: "text-[var(--ok)]",
      dot: "bg-[var(--ok)]",
    },
    Inactive: {
      bg: "bg-[var(--surface-hover)]",
      text: "text-[var(--muted)]",
      dot: "bg-[var(--muted)]",
    },
  };

  const style = styles[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-semibold ${style.bg} ${style.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

/* ---------------------------------- */
/* Staff drawer */
/* ---------------------------------- */

function StaffDrawer({
  member,
  onClose,
  onAction,
}: {
  member: StaffMember;
  onClose: () => void;
  onAction: (
    action: "status" | "delete" | "reset-pin" | "regenerate-code"
  ) => void;
}) {
  const isPending = !member.pinConfigured;
  const isActive = member.status === "Active";

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-[390px] flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Drawer heading */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
              Team / Directory
            </p>
            <h2 className="mt-1 text-base font-semibold tracking-tight text-[var(--ink)]">
              Staff details
            </h2>
          </div>

          <button
            onClick={onClose}
            className="app-icon-button h-8 w-8"
            aria-label="Close staff profile"
          >
            <X size={15} />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Staff identity */}
          <section>
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <Avatar initials={member.avatar} />
                <span
                  className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[var(--surface)] ${isActive ? "bg-[var(--ok)]" : "bg-amber-500"
                    }`}
                />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[15px] font-semibold tracking-tight text-[var(--ink)]">
                  {member.name}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {member.role}
                  {member.branch ? ` · ${member.branch}` : ""}
                </p>
                <div className="mt-2">
                  <StatusBadge status={member.status} />
                </div>
              </div>
            </div>
          </section>

          {/* Staff information */}
          <section className="overflow-hidden rounded-xl border border-[var(--border)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
                Personal information
              </p>
              <span className="text-[10px] text-[var(--muted)]">
                Staff profile
              </span>
            </div>

            <div className="divide-y divide-[var(--border)]">
              <div className="px-3.5 py-3">
                <p className="text-[10px] text-[var(--muted)]">
                  Staff ID
                </p>
                <p className="mt-1 break-all text-xs font-medium text-[var(--ink)]">
                  {member.staffId || "Not assigned"}
                </p>
              </div>

              <div className="grid grid-cols-2 divide-x divide-[var(--border)]">
                <div className="min-w-0 px-3.5 py-3">
                  <p className="text-[10px] text-[var(--muted)]">
                    Phone
                  </p>
                  <p className="mt-1 truncate text-xs font-medium text-[var(--ink)]">
                    {member.phone || "Not provided"}
                  </p>
                </div>

                <div className="min-w-0 px-3.5 py-3">
                  <p className="text-[10px] text-[var(--muted)]">
                    Branch
                  </p>
                  <p className="mt-1 truncate text-xs font-medium text-[var(--ink)]">
                    {member.branch || "Not assigned"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 divide-x divide-[var(--border)]">
                <div className="min-w-0 px-3.5 py-3">
                  <p className="text-[10px] text-[var(--muted)]">
                    Role
                  </p>
                  <p className="mt-1 truncate text-xs font-medium text-[var(--ink)]">
                    {member.role}
                  </p>
                </div>

                <div className="min-w-0 px-3.5 py-3">
                  <p className="text-[10px] text-[var(--muted)]">
                    Joined
                  </p>
                  <p className="mt-1 truncate text-xs font-medium text-[var(--ink)]">
                    {member.joined || "—"}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* PIN setup notice */}
          {isPending && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-3 py-3">
              <KeyRound
                size={15}
                className="mt-0.5 shrink-0 text-amber-600"
              />
              <div>
                <p className="text-xs font-medium text-amber-600">
                  PIN setup pending
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-[var(--muted)]">
                  This staff member must complete their PIN setup before
                  their account becomes active.
                </p>
              </div>
            </div>
          )}

          {/* Account actions */}
          <section>
            <div className="mb-2.5">
              <h3 className="text-xs font-semibold text-[var(--ink)]">
                Manage staff
              </h3>
              <p className="mt-0.5 text-[10px] text-[var(--muted)]">
                Security and invitation controls
              </p>
            </div>

            <div className="space-y-1.5">
              {/* Reset PIN */}
              <button
                type="button"
                onClick={() => onAction("reset-pin")}
                className="group flex w-full items-center gap-3 rounded-lg border border-[var(--border)] px-3 py-3 text-left transition-colors hover:border-[var(--accent)]/40 hover:bg-[var(--surface-hover)]"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--surface-hover)] text-[var(--muted)] transition-colors group-hover:text-[var(--accent)]">
                  <KeyRound size={15} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--ink)]">
                    Forgot / Reset PIN
                  </p>
                  <p className="mt-0.5 text-[10px] text-[var(--muted)]">
                    {isPending
                      ? "Assist with account setup"
                      : "Restore login access"}
                  </p>
                </div>

                <ChevronDown
                  size={14}
                  className="-rotate-90 text-[var(--muted)]"
                />
              </button>

              {/* Regenerate activation code */}
              <button
                type="button"
                onClick={() => onAction("regenerate-code")}
                className="group flex w-full items-center gap-3 rounded-lg border border-[var(--border)] px-3 py-3 text-left transition-colors hover:border-[var(--accent)]/40 hover:bg-[var(--surface-hover)]"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--surface-hover)] text-[var(--muted)] transition-colors group-hover:text-[var(--accent)]">
                  <RefreshCw size={15} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--ink)]">
                    Regenerate activation code
                  </p>
                  <p className="mt-0.5 text-[10px] text-[var(--muted)]">
                    Issue a fresh staff invitation
                  </p>
                </div>

                <ChevronDown
                  size={14}
                  className="-rotate-90 text-[var(--muted)]"
                />
              </button>
            </div>
          </section>
        </div>

        {/* Bottom destructive action */}
        <div className="border-t border-[var(--border)] p-4">
          <button
            type="button"
            onClick={() => onAction("delete")}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-500/20 px-3 py-2.5 text-xs font-medium text-red-500 transition-colors hover:bg-red-500/[0.06]"
          >
            <X size={14} />
            Delete staff member
          </button>
        </div>
      </div>
    </div>
  );
}

function StaffActionModal({
  member,
  action,
  restaurantId,
  branchId,
  onCompleted,
  onClose,
}: {
  member: StaffMember;
  action: "status" | "delete" | "reset-pin" | "regenerate-code";
  restaurantId: string;
  branchId: string;
  onCompleted: () => void;
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [securityCode, setSecurityCode] = useState<
    StaffSecurityCodeResponse["activation"] | null
  >(null);
  const [copied, setCopied] = useState<"code" | "link" | null>(null);

  const isReset = action === "reset-pin";
  const codeUrl =
    securityCode && typeof window !== "undefined"
      ? `${window.location.origin}${isReset ? "/staff/reset-pin" : "/staff/activate"}?code=${encodeURIComponent(securityCode.code)}`
      : "";

  const content = {
    status: {
      title: member.status === "Active" ? "Deactivate staff?" : "Activate staff?",
      description: member.status === "Active"
        ? `This will suspend ${member.name}'s staff access.`
        : `This will restore ${member.name}'s staff access.`,
      button: member.status === "Active" ? "Deactivate account" : "Activate account",
      destructive: false,
      icon: ShieldCheck,
    },
    delete: {
      title: "Revoke staff access?",
      description: `This will revoke ${member.name}'s staff access. Their staff record will not be hard-deleted.`,
      button: "Revoke staff access",
      destructive: true,
      icon: X,
    },
    "reset-pin": {
      title: "Reset staff PIN",
      description: `Generate a one-time reset code for ${member.name}. Their new PIN takes effect after they complete the reset.`,
      button: "Generate reset code",
      destructive: false,
      icon: KeyRound,
    },
    "regenerate-code": {
      title: "Regenerate activation code",
      description: `Create a fresh invitation for ${member.name}. The previous unused activation code will be invalidated.`,
      button: "Generate new code",
      destructive: false,
      icon: RefreshCw,
    },
  }[action];

  const Icon = content.icon;

  async function handleAction() {
    if (submitting || !restaurantId) return;

    try {
      setSubmitting(true);
      setError("");

      if (action === "status") {
        if (!branchId) throw new Error("Select an active branch first.");
        if (member.status === "Active") {
          await deactivateStaffMember({ restaurantId, branchId, userId: member.id });
        } else {
          await reactivateStaffMember({ restaurantId, branchId, userId: member.id });
        }
        onCompleted();
        onClose();
        return;
      }

      if (action === "delete") {
        await revokeStaffMember({ restaurantId, userId: member.id });
        onCompleted();
        onClose();
        return;
      }

      if (!branchId) throw new Error("Select an active branch first.");

      const response = action === "reset-pin"
        ? await resetStaffPin({ restaurantId, branchId, userId: member.id })
        : await regenerateStaffActivationCode({ restaurantId, branchId, userId: member.id });

      setSecurityCode(response.activation);
      onCompleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The staff action could not be completed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyValue(value: string, type: "code" | "link") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(type);
      setError("");
    } catch {
      setCopied(null);
      setError("Clipboard access failed. Please select and copy the value manually.");
    }
  }

  const expiry = securityCode ? new Date(securityCode.expiresAt) : null;
  const expiryText =
    expiry && !Number.isNaN(expiry.getTime())
      ? expiry.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
      : "Check expiry with your administrator";

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 px-4 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-[460px] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${content.destructive
            ? "bg-red-500/10 text-red-500"
            : "bg-[var(--accent-soft)] text-[var(--accent)]"
            }`}>
            {securityCode ? <CheckCircle2 size={19} /> : <Icon size={19} />}
          </div>
          <button type="button" onClick={onClose} aria-label="Close staff action" className="app-icon-button h-9 w-9">
            <X size={16} />
          </button>
        </div>

        <h2 className="mt-5 text-lg font-semibold text-[var(--ink)]">
          {securityCode
            ? (isReset ? "PIN reset code generated" : "Activation code generated")
            : content.title}
        </h2>

        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          {securityCode
            ? "Share this one-time code securely with the staff member. It will expire automatically."
            : content.description}
        </p>

        <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3">
          <p className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Selected staff member</p>
          <p className="mt-1 text-sm font-medium text-[var(--ink)]">{member.name}</p>
          <p className="mt-1 break-all text-xs text-[var(--muted)]">{member.role} · {member.staffId}</p>
        </div>

        {securityCode ? (
          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  One-time {isReset ? "PIN reset" : "activation"} code
                </p>
                <button type="button" onClick={() => void copyValue(securityCode.code, "code")} className="app-button app-button-secondary h-8 gap-2 px-2.5 text-[10px]">
                  <Copy size={12} />{copied === "code" ? "Copied" : "Copy code"}
                </button>
              </div>
              <p className="mt-3 break-all font-mono text-sm font-bold tracking-wider text-[var(--ink)]">{securityCode.code}</p>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  {isReset ? "PIN reset link" : "Staff activation link"}
                </p>
                <button type="button" onClick={() => void copyValue(codeUrl, "link")} className="app-button app-button-secondary h-8 gap-2 px-2.5 text-[10px]">
                  <Copy size={12} />{copied === "link" ? "Copied" : "Copy link"}
                </button>
              </div>
              <p className="mt-3 break-all text-xs leading-5 text-[var(--ink)]">{codeUrl}</p>
            </div>

            <div className="flex items-start gap-2 text-xs text-[var(--muted)]">
              <Clock3 size={14} className="mt-0.5 shrink-0" />
              <span>Expires {expiryText}. Valid for {securityCode.expiresInMinutes} minutes.</span>
            </div>
            <p className="text-[10px] leading-5 text-[var(--muted)]">This code is shown only in this dialog. Save it before closing.</p>
          </div>
        ) : (
          <>
            {error && (
              <p role="alert" className="mt-4 rounded-xl border border-red-500/20 bg-red-500/[0.06] p-3 text-xs text-red-500">
                {error}
              </p>
            )}
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={onClose} disabled={submitting} className="app-button app-button-secondary h-10 flex-1 text-xs">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleAction()}
                disabled={submitting || !restaurantId || (action !== "delete" && !branchId)}
                className={`app-button h-10 flex-1 gap-2 text-xs ${content.destructive
                  ? "border border-red-500/20 bg-red-500 text-white hover:bg-red-600"
                  : "app-button-primary"
                  }`}
              >
                {submitting
                  ? <><RefreshCw size={13} className="animate-spin" /> Processing...</>
                  : content.button}
              </button>
            </div>
          </>
        )}

        {securityCode && (
          <button type="button" onClick={onClose} className="app-button app-button-primary mt-5 h-10 w-full text-xs">
            I've saved the code
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------- */
/* Detail box */
/* ---------------------------------- */

function DetailBox({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ size?: number }>;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3">
      <div className="flex items-center gap-2 text-[var(--muted)]">
        <Icon size={13} />
        <span className="text-[10px] font-medium">{label}</span>
      </div>

      <p className="mt-2 truncate text-sm font-semibold text-[var(--ink)]">
        {value}
      </p>
    </div>
  );
}

/* ---------------------------------- */
/* Contact row */
/* ---------------------------------- */
function ContactRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ size?: number }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-[var(--border)] p-3">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
        <Icon size={14} />
      </div>

      <div className="min-w-0">
        <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
          {label}
        </p>

        <p className="mt-1 truncate text-xs font-medium text-[var(--ink-secondary)]">
          {value}
        </p>
      </div>
    </div>
  );
}

/* ---------------------------------- */
/* Add cashier modal */
/* ---------------------------------- */

function AddStaffModal({
  restaurantId,
  branchId,
  onClose,
  onRegistered,
}: {
  restaurantId: string;
  branchId: string;
  onClose: () => void;
  onRegistered: (result: CashierRegistrationResponse) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || !restaurantId || !branchId) return;

    try {
      setSubmitting(true);
      setError("");

      const result = await registerCashier({
        restaurantId,
        branchId,
        fullName: name.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      });

      onRegistered(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to register cashier.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 px-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[500px] rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-5">
          <div>
            <p className="text-xs font-medium text-[var(--muted)]">
              Team management
            </p>

            <h2 className="mt-1 text-[24px] font-semibold tracking-[-0.04em] text-[var(--ink)]">
              Add cashier
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label="Close add cashier modal"
            className="app-icon-button h-9 w-9"
          >
            <X size={17} />
          </button>
        </div>

        <form onSubmit={submit} className="p-6">
          <div className="mb-5 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3">
            <div className="flex items-start gap-2">
              <ShieldCheck
                size={16}
                className="mt-0.5 shrink-0 text-[var(--accent)]"
              />
              <p className="text-xs leading-5 text-[var(--muted)]">
                A private staff login will be created. The cashier will use
                the activation code to set up their PIN. The code is shown
                only once.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <Field
              label="Full name"
              placeholder="e.g. Rahul Sharma"
              value={name}
              onChange={setName}
              required
            />

            <Field
              label="Phone number (optional)"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={setPhone}
            />

            <div className="rounded-xl border border-[var(--border)] p-3">
              <p className="text-xs font-semibold text-[var(--ink)]">
                Role
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Cashier
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3 text-xs text-[var(--accent)]">
              {error}
            </div>
          )}

          <div className="mt-6 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="app-button app-button-secondary h-11 flex-1 text-xs"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting || !name.trim()}
              className="app-button app-button-primary h-11 flex-1 gap-2 text-xs"
            >
              {submitting ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  Registering...
                </>
              ) : (
                <>
                  <UserPlus size={14} />
                  Register cashier
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------------------------------- */
/* Activation code modal */
/* ---------------------------------- */

function ActivationModal({
  activation,
  onClose,
}: {
  activation: CashierRegistrationResponse["activation"] & { cashierId: string };
  onClose: () => void;
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const activationUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/staff/activate?code=${encodeURIComponent(activation.code)}`
      : "";

  const expiry = new Date(activation.expiresAt);

  const expiryText = Number.isNaN(expiry.getTime())
    ? "Check expiry with your administrator"
    : expiry.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  async function copyText(value: string, type: "code" | "link" | "id") {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedCode(type === "code");
      setCopiedLink(type === "link");
      setCopiedId(type === "id");
    } catch {
      setCopiedCode(false);
      setCopiedLink(false);
      setCopiedId(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <CheckCircle2 size={21} />
          </div>

          <button
            onClick={onClose}
            aria-label="Close activation code"
            className="app-icon-button h-9 w-9"
          >
            <X size={17} />
          </button>
        </div>

        <h2 className="mt-5 text-xl font-semibold tracking-[-0.03em] text-[var(--ink)]">
          Cashier registered
        </h2>

        <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
          Share the activation link securely with the cashier. They can use
          it to create their six-digit PIN.
        </p>

        {/* Cashier login ID */}
        <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Cashier ID · Login username
            </p>
            <button
              type="button"
              onClick={() => void copyText(activation.cashierId, "id")}
              className="app-button app-button-secondary h-8 gap-2 px-2.5 text-[10px]"
            >
              <Copy size={12} />
              {copiedId ? "Copied" : "Copy ID"}
            </button>
          </div>
          <p className="mt-3 break-all font-mono text-sm font-semibold text-[var(--ink)]">
            {activation.cashierId}
          </p>
          <p className="mt-2 text-xs text-[var(--muted)]">
            Share this ID with the cashier. They will use it with their six-digit PIN to sign in.
          </p>
        </div>

        {/* Activation link */}
        <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Cashier activation link
            </p>

            <button
              type="button"
              onClick={() => void copyText(activationUrl, "link")}
              className="app-button app-button-secondary h-8 gap-2 px-2.5 text-[10px]"
            >
              <Copy size={12} />
              {copiedLink ? "Copied" : "Copy link"}
            </button>
          </div>

          <p className="mt-3 break-all text-xs leading-5 text-[var(--ink)]">
            {activationUrl}
          </p>
        </div>

        {/* Activation code */}
        <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
            One-time activation code
          </p>

          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="break-all font-mono text-sm font-bold tracking-wider text-[var(--ink)]">
              {activation.code}
            </p>

            <button
              type="button"
              onClick={() => void copyText(activation.code, "code")}
              className="app-icon-button h-9 w-9 shrink-0"
              aria-label="Copy activation code"
            >
              <Copy size={15} />
            </button>
          </div>

          <p className="mt-2 text-xs text-[var(--muted)]">
            {copiedCode ? "Activation code copied." : "Keep this code private."}
          </p>
        </div>

        {/* Expiration */}
        <div className="mt-4 flex items-start gap-2">
          <Clock3
            size={15}
            className="mt-0.5 shrink-0 text-[var(--muted)]"
          />

          <div>
            <p className="text-xs font-semibold text-[var(--ink)]">
              Expires {expiryText}
            </p>

            <p className="mt-1 text-[10px] text-[var(--muted)]">
              Valid for {activation.expiresInMinutes} minutes.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="app-button app-button-primary mt-6 h-11 w-full text-xs"
        >
          I have saved the activation link
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------- */
/* Field */
/* ---------------------------------- */

function Field({
  label,
  placeholder,
  value,
  onChange,
  required = false,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="app-field block">
      <span className="app-label mb-1.5 block text-xs font-semibold">
        {label}
      </span>

      <input
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="app-control h-11 w-full rounded-xl px-3.5 text-sm"
      />
    </label>
  );
}