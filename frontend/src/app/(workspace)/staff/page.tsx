
"use client";

import Link from "next/link";
import {
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

type StaffRole =
  | "Administrator"
  | "Manager"
  | "Cashier"
  | "Waiter"
  | "Chef"
  | "Kitchen Staff";

type StaffStatus = "Active" | "Inactive" | "On Leave";

type StaffMember = {
  id: string;
  name: string;
  role: StaffRole;
  phone: string;
  email: string;
  branch: string;
  shift: string;
  joined: string;
  status: StaffStatus;
  orders: number;
  hours: number;
  avatar: string;
};

const initialStaff: StaffMember[] = [
  {
    id: "STF-001",
    name: "John Doe",
    role: "Administrator",
    phone: "+91 98765 12001",
    email: "john@BOMBAY DESK.demo",
    branch: "Main Branch",
    shift: "09:00 AM – 06:00 PM",
    joined: "Jan 04, 2025",
    status: "Active",
    orders: 186,
    hours: 172,
    avatar: "JD",
  },
  {
    id: "STF-002",
    name: "Priya Sharma",
    role: "Manager",
    phone: "+91 98765 12002",
    email: "priya@BOMBAY DESK.demo",
    branch: "Main Branch",
    shift: "02:00 PM – 11:00 PM",
    joined: "Mar 18, 2025",
    status: "Active",
    orders: 142,
    hours: 164,
    avatar: "PS",
  },
  {
    id: "STF-003",
    name: "Rahul Verma",
    role: "Cashier",
    phone: "+91 98765 12003",
    email: "rahul@BOMBAY DESK.demo",
    branch: "Main Branch",
    shift: "10:00 AM – 07:00 PM",
    joined: "Apr 11, 2025",
    status: "Active",
    orders: 128,
    hours: 158,
    avatar: "RV",
  },
  {
    id: "STF-004",
    name: "Anjali Patil",
    role: "Waiter",
    phone: "+91 98765 12004",
    email: "anjali@BOMBAY DESK.demo",
    branch: "Main Branch",
    shift: "12:00 PM – 09:00 PM",
    joined: "Jun 08, 2025",
    status: "Active",
    orders: 116,
    hours: 151,
    avatar: "AP",
  },
  {
    id: "STF-005",
    name: "Vikram Rao",
    role: "Chef",
    phone: "+91 98765 12005",
    email: "vikram@BOMBAY DESK.demo",
    branch: "Main Branch",
    shift: "04:00 PM – 12:00 AM",
    joined: "Feb 20, 2025",
    status: "Active",
    orders: 198,
    hours: 178,
    avatar: "VR",
  },
  {
    id: "STF-006",
    name: "Sneha Kulkarni",
    role: "Kitchen Staff",
    phone: "+91 98765 12006",
    email: "sneha@BOMBAY DESK.demo",
    branch: "Main Branch",
    shift: "03:00 PM – 11:00 PM",
    joined: "Jul 12, 2025",
    status: "Active",
    orders: 174,
    hours: 165,
    avatar: "SK",
  },
  {
    id: "STF-007",
    name: "Arjun Mehta",
    role: "Waiter",
    phone: "+91 98765 12007",
    email: "arjun@BOMBAY DESK.demo",
    branch: "Main Branch",
    shift: "11:00 AM – 08:00 PM",
    joined: "Aug 04, 2025",
    status: "On Leave",
    orders: 94,
    hours: 132,
    avatar: "AM",
  },
  {
    id: "STF-008",
    name: "Neha Kapoor",
    role: "Cashier",
    phone: "+91 98765 12008",
    email: "neha@BOMBAY DESK.demo",
    branch: "Main Branch",
    shift: "05:00 PM – 01:00 AM",
    joined: "Oct 16, 2025",
    status: "Inactive",
    orders: 76,
    hours: 104,
    avatar: "NK",
  },
];

const roles: Array<StaffRole | "All Roles"> = [
  "All Roles",
  "Administrator",
  "Manager",
  "Cashier",
  "Waiter",
  "Chef",
  "Kitchen Staff",
];

export default function StaffPage() {
  const [staff, setStaff] = useState(initialStaff);
  const [search, setSearch] = useState("");
  const [activeRole, setActiveRole] =
    useState<StaffRole | "All Roles">("All Roles");
  const [activeStatus, setActiveStatus] =
    useState<StaffStatus | "All">("All");
  const [selectedStaff, setSelectedStaff] =
    useState<StaffMember | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const filteredStaff = useMemo(() => {
    const query = search.toLowerCase().trim();

    return staff.filter((member) => {
      const matchesSearch =
        !query ||
        member.name.toLowerCase().includes(query) ||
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

  const onLeave = staff.filter(
    (member) => member.status === "On Leave",
  ).length;

  const totalHours = staff.reduce(
    (sum, member) => sum + member.hours,
    0,
  );

  function addStaff(member: StaffMember) {
    setStaff((current) => [member, ...current]);
    setShowAddModal(false);
  }

  function deleteStaff(id: string) {
    setStaff((current) =>
      current.filter((member) => member.id !== id),
    );

    setSelectedStaff(null);
  }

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

            <h1 className="app-page-title">Staff</h1>

            <p className="app-page-description">
              Manage your team, roles, shifts and access.
            </p>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="app-button app-button-primary h-10 w-fit gap-2 px-4"
          >
            <Plus size={16} />
            Add staff
          </button>
        </div>

        {/* Metrics */}
        <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard
            label="Total staff"
            value={staff.length.toString()}
            helper="All team members"
            icon={Users}
          />

          <MetricCard
            label="Active staff"
            value={activeStaff.toString()}
            helper="Currently working"
            icon={CheckCircle2}
          />

          <MetricCard
            label="On leave"
            value={onLeave.toString()}
            helper="Currently unavailable"
            icon={Clock3}
          />

          <MetricCard
            label="Staff hours"
            value={`${totalHours}h`}
            helper="Tracked this period"
            icon={BriefcaseBusiness}
          />
        </div>

        {/* Team summary */}
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <SummaryCard
            label="Front of house"
            value="3"
            helper="Managers, cashiers & waiters"
            icon={Users}
          />

          <SummaryCard
            label="Kitchen team"
            value="2"
            helper="Chefs & kitchen staff"
            icon={BriefcaseBusiness}
          />

          <SummaryCard
            label="Attendance"
            value="94.2%"
            helper="Team attendance rate"
            icon={CheckCircle2}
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
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  activeRole === role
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
          {(
            ["All", "Active", "On Leave", "Inactive"] as const
          ).map((status) => (
            <button
              key={status}
              onClick={() => setActiveStatus(status)}
              aria-pressed={activeStatus === status}
              className={`rounded-xl px-3 py-1.5 text-[10px] font-semibold transition-colors ${
                activeStatus === status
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
          <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">
                Team directory
              </p>

              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {filteredStaff.length} team members
              </p>
            </div>

            <button className="app-button app-button-secondary hidden h-9 items-center gap-2 px-3 text-xs sm:flex">
              Latest joined
              <ChevronDown size={13} />
            </button>
          </div>

          {/* Desktop */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1000px]">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-left">
                  {[
                    "Staff member",
                    "Role",
                    "Shift",
                    "Performance",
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
                  <span>{member.shift}</span>
                  <span>{member.hours}h</span>
                </div>
              </button>
            ))}
          </div>

          {filteredStaff.length === 0 && (
            <div className="app-empty flex min-h-[260px] flex-col items-center justify-center px-5 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-hover)] text-[var(--muted)]">
                <Search size={19} />
              </div>

              <p className="mt-4 text-sm font-semibold text-[var(--ink)]">
                No staff found
              </p>

              <p className="mt-1 max-w-[300px] text-xs text-[var(--muted)]">
                Try changing your search or filters.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Staff drawer */}
      {selectedStaff && (
        <StaffDrawer
          member={selectedStaff}
          onClose={() => setSelectedStaff(null)}
          onDelete={() => deleteStaff(selectedStaff.id)}
        />
      )}

      {/* Add staff modal */}
      {showAddModal && (
        <AddStaffModal
          onClose={() => setShowAddModal(false)}
          onAdd={addStaff}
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
    <div className="app-card p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-[var(--muted)]">
          {label}
        </p>

        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
          <Icon size={15} />
        </div>
      </div>

      <p className="mt-3 text-[25px] font-semibold tracking-[-0.04em] text-[var(--ink)]">
        {value}
      </p>

      <p className="mt-1 text-[10px] text-[var(--muted)]">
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
    <div className="app-card flex items-center justify-between p-5">
      <div>
        <p className="text-xs font-medium text-[var(--muted)]">
          {label}
        </p>

        <p className="mt-2 text-[25px] font-semibold tracking-[-0.04em] text-[var(--ink)]">
          {value}
        </p>

        <p className="mt-1 text-[10px] text-[var(--muted)]">
          {helper}
        </p>
      </div>

      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
        <Icon size={17} />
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
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <Avatar initials={member.avatar} />

          <div>
            <p className="text-xs font-semibold text-[var(--ink)]">
              {member.name}
            </p>

            <p className="mt-1 text-[10px] text-[var(--muted)]">
              {member.id} • {member.branch}
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-4">
        <span className="inline-flex rounded-lg bg-[var(--surface-hover)] px-2.5 py-1.5 text-[10px] font-semibold text-[var(--ink-secondary)]">
          {member.role}
        </span>
      </td>

      <td className="px-4 py-4">
        <p className="text-xs font-medium text-[var(--ink-secondary)]">
          {member.shift}
        </p>
      </td>

      <td className="px-4 py-4">
        <p className="text-xs font-semibold text-[var(--ink)]">
          {member.orders} orders
        </p>

        <p className="mt-1 text-[10px] text-[var(--muted)]">
          {member.hours} hours
        </p>
      </td>

      <td className="px-4 py-4">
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
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]">
      {initials}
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
    "On Leave": {
      bg: "bg-[var(--warn)]/10",
      text: "text-[var(--warn)]",
      dot: "bg-[var(--warn)]",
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
/* Drawer */
/* ---------------------------------- */

function StaffDrawer({
  member,
  onClose,
  onDelete,
}: {
  member: StaffMember;
  onClose: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="h-full w-full max-w-[440px] overflow-y-auto border-l border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-5">
          <div>
            <p className="text-xs font-medium text-[var(--muted)]">
              Staff profile
            </p>

            <h2 className="mt-1 text-[25px] font-semibold tracking-[-0.04em] text-[var(--ink)]">
              {member.name}
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label="Close staff profile"
            className="app-icon-button h-9 w-9"
          >
            <X size={17} />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-sm font-bold text-[var(--accent)]">
              {member.avatar}
            </div>

            <div className="min-w-0">
              <p className="text-base font-semibold text-[var(--ink)]">
                {member.name}
              </p>

              <p className="mt-1 text-xs text-[var(--muted)]">
                {member.role}
              </p>

              <div className="mt-2">
                <StatusBadge status={member.status} />
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <DetailBox
              label="Orders"
              value={member.orders.toString()}
              icon={BriefcaseBusiness}
            />

            <DetailBox
              label="Hours"
              value={`${member.hours}h`}
              icon={Clock3}
            />

            <DetailBox
              label="Branch"
              value={member.branch}
              icon={BriefcaseBusiness}
            />

            <DetailBox
              label="Joined"
              value={member.joined}
              icon={UserPlus}
            />
          </div>

          {/* Contact */}
          <div className="mt-6">
            <p className="text-sm font-semibold text-[var(--ink)]">
              Contact details
            </p>

            <div className="mt-3 space-y-2">
              <ContactRow
                icon={Phone}
                label="Phone"
                value={member.phone}
              />

              <ContactRow
                icon={Mail}
                label="Email"
                value={member.email}
              />
            </div>
          </div>

          {/* Shift */}
          <div className="mt-6">
            <p className="text-sm font-semibold text-[var(--ink)]">
              Current shift
            </p>

            <div className="mt-3 flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Clock3 size={15} />
                </div>

                <div>
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    {member.shift}
                  </p>

                  <p className="mt-1 text-[10px] text-[var(--muted)]">
                    Main Branch
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[9px] font-semibold text-[var(--ok)]">
                Scheduled
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-7 grid grid-cols-2 gap-2">
            <button className="app-button app-button-primary h-11 gap-2 text-xs">
              <Pencil size={14} />
              Edit staff
            </button>

            <button className="app-button app-button-secondary h-11 gap-2 text-xs">
              <ShieldCheck size={14} />
              Permissions
            </button>
          </div>

          <button
            onClick={onDelete}
            className="app-button app-button-danger mt-3 h-10 w-full gap-2 text-xs"
          >
            <Trash2 size={14} />
            Remove staff member
          </button>
        </div>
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

        <span className="text-[10px] font-medium">
          {label}
        </span>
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
/* Add staff modal */
/* ---------------------------------- */

function AddStaffModal({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (member: StaffMember) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffRole>("Waiter");
  const [shift, setShift] = useState(
    "10:00 AM – 07:00 PM",
  );

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || !phone.trim()) {
      return;
    }

    const newMember: StaffMember = {
      id: `STF-${String(Date.now()).slice(-3)}`,
      name: name.trim(),
      role,
      phone: phone.trim(),
      email: email.trim() || "No email added",
      branch: "Main Branch",
      shift,
      joined: "Today",
      status: "Active",
      orders: 0,
      hours: 0,
      avatar: name
        .trim()
        .split(" ")
        .map((word) => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
    };

    onAdd(newMember);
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
              Add staff member
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label="Close add staff modal"
            className="app-icon-button h-9 w-9"
          >
            <X size={17} />
          </button>
        </div>

        <form onSubmit={submit} className="p-6">
          <div className="space-y-4">
            <Field
              label="Full name"
              placeholder="e.g. Rahul Sharma"
              value={name}
              onChange={setName}
              required
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Phone number"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={setPhone}
                required
              />

              <Field
                label="Email address"
                placeholder="staff@email.com"
                value={email}
                onChange={setEmail}
              />
            </div>

            <label className="app-field block">
              <span className="app-label mb-1.5 block text-xs font-semibold">
                Role
              </span>

              <select
                value={role}
                onChange={(event) =>
                  setRole(event.target.value as StaffRole)
                }
                className="app-control h-11 w-full rounded-xl px-3.5 text-sm"
              >
                {roles
                  .filter((item) => item !== "All Roles")
                  .map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
              </select>
            </label>

            <Field
              label="Shift"
              placeholder="10:00 AM – 07:00 PM"
              value={shift}
              onChange={setShift}
            />
          </div>

          <div className="mt-6 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="app-button app-button-secondary h-11 flex-1 text-xs"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="app-button app-button-primary h-11 flex-1 gap-2 text-xs"
            >
              <UserPlus size={14} />
              Add staff
            </button>
          </div>
        </form>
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
