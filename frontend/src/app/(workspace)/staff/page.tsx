"use client";

import Link from "next/link";
import {
  Bell,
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

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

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
    <main className="min-h-screen bg-[#f6f8f5] text-[#17231d]">
      <div className="flex min-h-screen">
     

        {/* Main */}
        <section className="min-w-0 flex-1">
         

          <div className="p-5 sm:p-8">
            {/* Heading */}
            <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#7a8880]">
                  <Link
                    href="/dashboard"
                    className="hover:text-[#176b45]"
                  >
                    Overview
                  </Link>

                  <span>/</span>

                  <span className="text-[#23342b]">Staff</span>
                </div>

                <h1 className="text-[32px] font-semibold tracking-[-0.045em] text-[#15221b] sm:text-[38px]">
                  Staff
                </h1>

                <p className="mt-1.5 text-sm text-[#7b8981]">
                  Manage your team, roles, shifts and access.
                </p>
              </div>

              <button
                onClick={() => setShowAddModal(true)}
                className="flex h-10 w-fit items-center gap-2 rounded-xl bg-[#173f2d] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#123524]"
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
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      activeRole === role
                        ? "border-[#b9d5c4] bg-[#eef7f1] text-[#26724c]"
                        : "border-[#e0e6e1] bg-white text-[#6c7972] hover:bg-[#f7f9f8]"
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
                  className={`rounded-xl px-3 py-1.5 text-[10px] font-semibold transition ${
                    activeStatus === status
                      ? "bg-[#173f2d] text-white"
                      : "bg-white text-[#79857e] hover:bg-[#eef3ef]"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {/* Staff table */}
            <div className="mt-4 overflow-hidden rounded-[22px] border border-[#e0e7e1] bg-white shadow-[0_10px_35px_rgba(20,55,38,0.025)]">
              <div className="flex items-center justify-between border-b border-[#e7ece8] px-5 py-4">
                <div>
                  <p className="text-sm font-semibold text-[#25352c]">
                    Team directory
                  </p>

                  <p className="mt-0.5 text-xs text-[#8a968f]">
                    {filteredStaff.length} team members
                  </p>
                </div>

                <button className="hidden items-center gap-2 rounded-xl border border-[#e0e6e1] px-3 py-2 text-xs font-semibold text-[#65736b] sm:flex">
                  Latest joined
                  <ChevronDown size={13} />
                </button>
              </div>

              {/* Desktop */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1000px]">
                  <thead>
                    <tr className="border-b border-[#edf0ee] bg-[#fafcfb] text-left">
                      <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#929c97]">
                        Staff member
                      </th>

                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#929c97]">
                        Role
                      </th>

                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#929c97]">
                        Shift
                      </th>

                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#929c97]">
                        Performance
                      </th>

                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#929c97]">
                        Status
                      </th>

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
              <div className="divide-y divide-[#edf0ee] md:hidden">
                {filteredStaff.map((member) => (
                  <button
                    key={member.id}
                    onClick={() => setSelectedStaff(member)}
                    className="w-full p-4 text-left"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar initials={member.avatar} />

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#2c3c33]">
                            {member.name}
                          </p>

                          <p className="mt-1 text-xs text-[#89958f]">
                            {member.role}
                          </p>
                        </div>
                      </div>

                      <StatusBadge status={member.status} />
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[10px] text-[#89958f]">
                      <span>{member.shift}</span>

                      <span>{member.hours}h</span>
                    </div>
                  </button>
                ))}
              </div>

              {filteredStaff.length === 0 && (
                <div className="flex min-h-[260px] flex-col items-center justify-center px-5 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f1f5f2] text-[#819089]">
                    <Search size={19} />
                  </div>

                  <p className="mt-4 text-sm font-semibold text-[#33433a]">
                    No staff found
                  </p>

                  <p className="mt-1 max-w-[300px] text-xs text-[#8a958f]">
                    Try changing your search or filters.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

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
/* Icons used by sidebar */
/* ---------------------------------- */

function ShoppingBagIcon() {
  return <BriefcaseBusiness size={16} />;
}

function ArrowIcon() {
  return <ArrowUpRightIcon size={16} />;
}

function ArrowUpRightIcon() {
  return <span>↗</span>;
}

/* ---------------------------------- */
/* Sidebar */
/* ---------------------------------- */

function SidebarLink({
  href,
  icon: Icon,
  label,
  active = false,
}: {
  href: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  label: string;
  active?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition ${
        active
          ? "bg-white text-[#173f2d] shadow-sm"
          : "text-white/58 hover:bg-white/[0.06] hover:text-white"
      }`}
    >
      <Icon
        size={16}
        strokeWidth={active ? 2.3 : 1.9}
      />

      <span className="font-medium">{label}</span>
    </Link>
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
    <div className="rounded-2xl border border-[#e1e8e2] bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-[#89958f]">
          {label}
        </p>

        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eef7f1] text-[#28764f]">
          <Icon size={15} />
        </div>
      </div>

      <p className="mt-3 text-[25px] font-semibold tracking-[-0.04em] text-[#213128]">
        {value}
      </p>

      <p className="mt-1 text-[10px] text-[#929c97]">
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
    <div className="flex items-center justify-between rounded-2xl border border-[#e1e8e2] bg-white p-5">
      <div>
        <p className="text-xs font-medium text-[#89958f]">
          {label}
        </p>

        <p className="mt-2 text-[25px] font-semibold tracking-[-0.04em] text-[#25352c]">
          {value}
        </p>

        <p className="mt-1 text-[10px] text-[#929c97]">
          {helper}
        </p>
      </div>

      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef7f1] text-[#28764f]">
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
      className="cursor-pointer border-b border-[#edf0ee] transition last:border-b-0 hover:bg-[#fafcfb]"
    >
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <Avatar initials={member.avatar} />

          <div>
            <p className="text-xs font-semibold text-[#2c3c33]">
              {member.name}
            </p>

            <p className="mt-1 text-[10px] text-[#909b95]">
              {member.id} • {member.branch}
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-4">
        <span className="inline-flex rounded-lg bg-[#f1f5f2] px-2.5 py-1.5 text-[10px] font-semibold text-[#526158]">
          {member.role}
        </span>
      </td>

      <td className="px-4 py-4">
        <p className="text-xs font-medium text-[#65736b]">
          {member.shift}
        </p>
      </td>

      <td className="px-4 py-4">
        <p className="text-xs font-semibold text-[#3d4d44]">
          {member.orders} orders
        </p>

        <p className="mt-1 text-[10px] text-[#909b95]">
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
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#89958f] hover:bg-[#f0f4f1]"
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
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e7f1eb] text-xs font-bold text-[#28764f]">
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
      bg: "bg-[#eef8f2]",
      text: "text-[#28764e]",
      dot: "bg-[#2b9b65]",
    },
    Inactive: {
      bg: "bg-[#f2f3f2]",
      text: "text-[#7b8580]",
      dot: "bg-[#9ca49f]",
    },
    "On Leave": {
      bg: "bg-[#fff6e8]",
      text: "text-[#9a690d]",
      dot: "bg-[#d69b22]",
    },
  };

  const style = styles[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-semibold ${style.bg} ${style.text}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
      />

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
      className="fixed inset-0 z-50 flex justify-end bg-[#10261b]/20 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="h-full w-full max-w-[440px] overflow-y-auto bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#e6ebe7] px-6 py-5">
          <div>
            <p className="text-xs font-medium text-[#89958f]">
              Staff profile
            </p>

            <h2 className="mt-1 text-[25px] font-semibold tracking-[-0.04em] text-[#17251d]">
              {member.name}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f3f6f4] text-[#66746c]"
          >
            <X size={17} />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-4 rounded-2xl border border-[#e6ebe7] bg-[#fafcfb] p-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#dceee3] text-sm font-bold text-[#26724c]">
              {member.avatar}
            </div>

            <div className="min-w-0">
              <p className="text-base font-semibold text-[#2d3d34]">
                {member.name}
              </p>

              <p className="mt-1 text-xs text-[#89958f]">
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
              icon={ShoppingBagIcon}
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
            <p className="text-sm font-semibold text-[#2b3b32]">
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
            <p className="text-sm font-semibold text-[#2b3b32]">
              Current shift
            </p>

            <div className="mt-3 flex items-center justify-between rounded-2xl border border-[#e7ece9] bg-[#fafcfb] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef7f1] text-[#28764f]">
                  <Clock3 size={15} />
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#3c4b43]">
                    {member.shift}
                  </p>

                  <p className="mt-1 text-[10px] text-[#929c97]">
                    Main Branch
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-[#eef8f2] px-2.5 py-1 text-[9px] font-semibold text-[#28764e]">
                Scheduled
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-7 grid grid-cols-2 gap-2">
            <button className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#173f2d] text-xs font-semibold text-white transition hover:bg-[#123524]">
              <Pencil size={14} />
              Edit staff
            </button>

            <button className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#dfe6e1] bg-white text-xs font-semibold text-[#59675f]">
              <ShieldCheck size={14} />
              Permissions
            </button>
          </div>

          <button
            onClick={onDelete}
            className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#f0d8d2] text-xs font-semibold text-[#b85d48] transition hover:bg-[#fff5f2]"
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
    <div className="rounded-xl border border-[#e7ece9] bg-[#fafcfb] p-3">
      <div className="flex items-center gap-2 text-[#8a958f]">
        <Icon size={13} />

        <span className="text-[10px] font-medium">
          {label}
        </span>
      </div>

      <p className="mt-2 truncate text-sm font-semibold text-[#34443b]">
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
    <div className="flex items-center gap-3 rounded-xl border border-[#edf0ee] p-3">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eef7f1] text-[#28764f]">
        <Icon size={14} />
      </div>

      <div className="min-w-0">
        <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[#9aa39e]">
          {label}
        </p>

        <p className="mt-1 truncate text-xs font-medium text-[#526158]">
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
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#10261b]/25 px-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[500px] rounded-[24px] border border-[#e0e7e1] bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#e6ebe7] px-6 py-5">
          <div>
            <p className="text-xs font-medium text-[#89958f]">
              Team management
            </p>

            <h2 className="mt-1 text-[24px] font-semibold tracking-[-0.04em] text-[#17251d]">
              Add staff member
            </h2>
          </div>

          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f3f6f4] text-[#66746c]"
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

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-[#536158]">
                Role
              </span>

              <select
                value={role}
                onChange={(event) =>
                  setRole(event.target.value as StaffRole)
                }
                className="h-11 w-full rounded-xl border border-[#dfe6e1] bg-[#fafcfb] px-3.5 text-sm text-[#26362d] outline-none"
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
              className="flex h-11 flex-1 items-center justify-center rounded-xl border border-[#dfe6e1] bg-white text-xs font-semibold text-[#59675f]"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#173f2d] text-xs font-semibold text-white transition hover:bg-[#123524]"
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
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-[#536158]">
        {label}
      </span>

      <input
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-11 w-full rounded-xl border border-[#dfe6e1] bg-[#fafcfb] px-3.5 text-sm text-[#26362d] outline-none transition placeholder:text-[#a0aaa4] focus:border-[#9ec4ad] focus:bg-white"
      />
    </label>
  );
}