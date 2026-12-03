"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  ChevronDown,
  Clock3,
  Download,
  Mail,
  MoreHorizontal,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { FormEvent, useMemo, useState } from "react";

type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  orders: number;
  totalSpent: number;
  lastOrder: string;
  joined: string;
  visits: number;
  favorite: string;
  rating: number;
  status: "Active" | "Inactive";
};

const initialCustomers: Customer[] = [
  {
    id: "CUS-001",
    name: "Aarav Mehta",
    phone: "+91 98765 43210",
    email: "aarav.mehta@email.com",
    orders: 24,
    totalSpent: 28640,
    lastOrder: "Today, 7:42 PM",
    joined: "Jan 12, 2026",
    visits: 24,
    favorite: "Paneer Tikka",
    rating: 4.9,
    status: "Active",
  },
  {
    id: "CUS-002",
    name: "Neha Kapoor",
    phone: "+91 98220 14567",
    email: "neha.kapoor@email.com",
    orders: 18,
    totalSpent: 21480,
    lastOrder: "Today, 7:38 PM",
    joined: "Feb 03, 2026",
    visits: 18,
    favorite: "Butter Chicken",
    rating: 4.8,
    status: "Active",
  },
  {
    id: "CUS-003",
    name: "Rohan Shah",
    phone: "+91 97654 22109",
    email: "rohan.shah@email.com",
    orders: 31,
    totalSpent: 38220,
    lastOrder: "Today, 7:31 PM",
    joined: "Nov 18, 2025",
    visits: 31,
    favorite: "Dal Makhani",
    rating: 4.9,
    status: "Active",
  },
  {
    id: "CUS-004",
    name: "Ananya Joshi",
    phone: "+91 99876 54021",
    email: "ananya.joshi@email.com",
    orders: 12,
    totalSpent: 12680,
    lastOrder: "Yesterday, 8:16 PM",
    joined: "Mar 22, 2026",
    visits: 12,
    favorite: "Margherita Pizza",
    rating: 4.7,
    status: "Active",
  },
  {
    id: "CUS-005",
    name: "Vikram Rao",
    phone: "+91 98123 77441",
    email: "vikram.rao@email.com",
    orders: 27,
    totalSpent: 34120,
    lastOrder: "Yesterday, 7:05 PM",
    joined: "Dec 08, 2025",
    visits: 27,
    favorite: "Chicken Biryani",
    rating: 4.8,
    status: "Active",
  },
  {
    id: "CUS-006",
    name: "Kabir Singh",
    phone: "+91 99001 28441",
    email: "kabir.singh@email.com",
    orders: 9,
    totalSpent: 8740,
    lastOrder: "Yesterday, 5:42 PM",
    joined: "Apr 14, 2026",
    visits: 9,
    favorite: "Masala Lemonade",
    rating: 4.6,
    status: "Active",
  },
  {
    id: "CUS-007",
    name: "Ishita Patel",
    phone: "+91 98981 66210",
    email: "ishita.patel@email.com",
    orders: 16,
    totalSpent: 18320,
    lastOrder: "Aug 30, 2026",
    joined: "Jan 29, 2026",
    visits: 16,
    favorite: "Farmhouse Pizza",
    rating: 4.8,
    status: "Active",
  },
  {
    id: "CUS-008",
    name: "Aditya Verma",
    phone: "+91 98100 88321",
    email: "aditya.verma@email.com",
    orders: 5,
    totalSpent: 4620,
    lastOrder: "Aug 28, 2026",
    joined: "Jun 11, 2026",
    visits: 5,
    favorite: "Veg Burger",
    rating: 4.5,
    status: "Inactive",
  },
  {
    id: "CUS-009",
    name: "Priya Nair",
    phone: "+91 98470 44321",
    email: "priya.nair@email.com",
    orders: 21,
    totalSpent: 24780,
    lastOrder: "Aug 27, 2026",
    joined: "Feb 18, 2026",
    visits: 21,
    favorite: "Garlic Naan",
    rating: 4.9,
    status: "Active",
  },
  {
    id: "CUS-010",
    name: "Siddharth Jain",
    phone: "+91 98111 55221",
    email: "siddharth.jain@email.com",
    orders: 14,
    totalSpent: 15840,
    lastOrder: "Aug 25, 2026",
    joined: "May 04, 2026",
    visits: 14,
    favorite: "Mango Lassi",
    rating: 4.7,
    status: "Active",
  },
];

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export default function CustomersPage() {
  const [customers, setCustomers] = useState(initialCustomers);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [selectedCustomer, setSelectedCustomer] =
    useState<Customer | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const filteredCustomers = useMemo(() => {
    const query = search.toLowerCase().trim();

    return customers.filter((customer) => {
      const matchesSearch =
        !query ||
        customer.name.toLowerCase().includes(query) ||
        customer.phone.toLowerCase().includes(query) ||
        customer.email.toLowerCase().includes(query) ||
        customer.id.toLowerCase().includes(query);

      const matchesFilter =
        activeFilter === "all" ||
        (activeFilter === "active" && customer.status === "Active") ||
        (activeFilter === "inactive" && customer.status === "Inactive");

      return matchesSearch && matchesFilter;
    });
  }, [customers, search, activeFilter]);

  const totalCustomers = customers.length;

  const activeCustomers = customers.filter(
    (customer) => customer.status === "Active",
  ).length;

  const totalRevenue = customers.reduce(
    (sum, customer) => sum + customer.totalSpent,
    0,
  );

  const averageSpend =
    customers.length > 0 ? Math.round(totalRevenue / customers.length) : 0;

  function addCustomer(customer: Customer) {
    setCustomers((current) => [customer, ...current]);
    setShowAddModal(false);
  }

  function deleteCustomer(id: string) {
    setCustomers((current) =>
      current.filter((customer) => customer.id !== id),
    );

    setSelectedCustomer(null);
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

                  <span className="text-[#23342b]">Customers</span>
                </div>

                <h1 className="text-[32px] font-semibold tracking-[-0.045em] text-[#15221b] sm:text-[38px]">
                  Customers
                </h1>

                <p className="mt-1.5 text-sm text-[#7b8981]">
                  Build stronger relationships with every guest.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button className="hidden h-10 items-center gap-2 rounded-xl border border-[#dfe6e1] bg-white px-4 text-xs font-semibold text-[#65736b] sm:flex">
                  <Download size={15} />
                  Export
                </button>

                <button
                  onClick={() => setShowAddModal(true)}
                  className="flex h-10 items-center gap-2 rounded-xl bg-[#173f2d] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#123524]"
                >
                  <Plus size={16} />
                  Add customer
                </button>
              </div>
            </div>

            {/* Metrics */}
            <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <MetricCard
                label="Total customers"
                value={totalCustomers.toString()}
                helper="All registered guests"
                icon={Users}
              />

              <MetricCard
                label="Active customers"
                value={activeCustomers.toString()}
                helper="Recently engaged"
                icon={UserPlus}
              />

              <MetricCard
                label="Customer revenue"
                value={currency.format(totalRevenue)}
                helper="Lifetime spend"
                icon={ShoppingBag}
              />

              <MetricCard
                label="Average spend"
                value={currency.format(averageSpend)}
                helper="Per customer"
                icon={Star}
              />
            </div>

            {/* Customer insights */}
            <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
              <div className="rounded-2xl border border-[#e1e8e2] bg-[#173f2d] p-5 text-white">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-white/55">
                      Customer retention
                    </p>

                    <p className="mt-2 text-[30px] font-semibold tracking-[-0.05em]">
                      78.4%
                    </p>

                    <p className="mt-1 text-xs text-white/50">
                      Customers who returned after their first visit.
                    </p>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d9f35f] text-[#173f2d]">
                    <ArrowUpRight size={18} />
                  </div>
                </div>

                <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-[78%] rounded-full bg-[#d9f35f]" />
                </div>

                <div className="mt-3 flex items-center justify-between text-[10px] text-white/45">
                  <span>Returning customers</span>
                  <span>78.4%</span>
                </div>
              </div>

              <div className="rounded-2xl border border-[#e1e8e2] bg-white p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-[#89958f]">
                      Top customer
                    </p>

                    <p className="mt-2 text-lg font-semibold text-[#25352c]">
                      Rohan Shah
                    </p>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef7f1] text-[#28764f]">
                    <Star size={17} />
                  </div>
                </div>

                <div className="mt-4 flex items-end justify-between">
                  <div>
                    <p className="text-[24px] font-semibold tracking-[-0.04em] text-[#25352c]">
                      ₹38,220
                    </p>

                    <p className="mt-1 text-[10px] text-[#929c97]">
                      31 orders
                    </p>
                  </div>

                  <span className="rounded-full bg-[#eef7f1] px-2.5 py-1 text-[10px] font-semibold text-[#28764f]">
                    VIP
                  </span>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="mt-7 flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div className="flex flex-wrap gap-2">
                <CustomerFilter
                  label="All customers"
                  count={customers.length}
                  active={activeFilter === "all"}
                  onClick={() => setActiveFilter("all")}
                />

                <CustomerFilter
                  label="Active"
                  count={customers.filter(
                    (customer) => customer.status === "Active",
                  ).length}
                  active={activeFilter === "active"}
                  onClick={() => setActiveFilter("active")}
                />

                <CustomerFilter
                  label="Inactive"
                  count={customers.filter(
                    (customer) => customer.status === "Inactive",
                  ).length}
                  active={activeFilter === "inactive"}
                  onClick={() => setActiveFilter("inactive")}
                />
              </div>

              <div className="flex items-center gap-2">
                <button className="flex h-9 items-center gap-2 rounded-xl border border-[#dfe6e1] bg-white px-3.5 text-xs font-semibold text-[#69766f]">
                  Sort: Recent
                  <ChevronDown size={13} />
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="mt-4 overflow-hidden rounded-[22px] border border-[#e0e7e1] bg-white shadow-[0_10px_35px_rgba(20,55,38,0.025)]">
              <div className="flex items-center justify-between border-b border-[#e7ece8] px-5 py-4">
                <div>
                  <p className="text-sm font-semibold text-[#25352c]">
                    Customer directory
                  </p>

                  <p className="mt-0.5 text-xs text-[#8a968f]">
                    {filteredCustomers.length} customers matching your
                    filters
                  </p>
                </div>
              </div>

              {/* Desktop */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1000px]">
                  <thead>
                    <tr className="border-b border-[#edf0ee] bg-[#fafcfb] text-left">
                      <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#929c97]">
                        Customer
                      </th>

                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#929c97]">
                        Contact
                      </th>

                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#929c97]">
                        Orders
                      </th>

                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#929c97]">
                        Total spent
                      </th>

                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#929c97]">
                        Last order
                      </th>

                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#929c97]">
                        Status
                      </th>

                      <th className="px-5 py-3" />
                    </tr>
                  </thead>

                  <tbody>
                    {filteredCustomers.map((customer) => (
                      <CustomerRow
                        key={customer.id}
                        customer={customer}
                        onClick={() =>
                          setSelectedCustomer(customer)
                        }
                      />
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile */}
              <div className="divide-y divide-[#edf0ee] md:hidden">
                {filteredCustomers.map((customer) => (
                  <button
                    key={customer.id}
                    onClick={() => setSelectedCustomer(customer)}
                    className="w-full p-4 text-left"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={customer.name} />

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#2c3c33]">
                            {customer.name}
                          </p>

                          <p className="mt-1 text-xs text-[#89958f]">
                            {customer.phone}
                          </p>
                        </div>
                      </div>

                      <span className="text-sm font-semibold text-[#293930]">
                        {currency.format(customer.totalSpent)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[10px] text-[#89958f]">
                        {customer.orders} orders
                      </span>

                      <StatusBadge status={customer.status} />
                    </div>
                  </button>
                ))}
              </div>

              {filteredCustomers.length === 0 && (
                <div className="flex min-h-[260px] flex-col items-center justify-center px-5 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f1f5f2] text-[#819089]">
                    <Search size={19} />
                  </div>

                  <p className="mt-4 text-sm font-semibold text-[#33433a]">
                    No customers found
                  </p>

                  <p className="mt-1 max-w-[300px] text-xs text-[#8a958f]">
                    Try changing your search or customer filters.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Customer drawer */}
      {selectedCustomer && (
        <CustomerDrawer
          customer={selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
          onDelete={() => deleteCustomer(selectedCustomer.id)}
        />
      )}

      {/* Add customer */}
      {showAddModal && (
        <AddCustomerModal
          onClose={() => setShowAddModal(false)}
          onAdd={addCustomer}
        />
      )}
    </main>
  );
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
  icon: typeof Users;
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
      <Icon size={16} strokeWidth={active ? 2.3 : 1.9} />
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
  icon: typeof Users;
}) {
  return (
    <div className="rounded-2xl border border-[#e1e8e2] bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-[#89958f]">{label}</p>

        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eef7f1] text-[#28764f]">
          <Icon size={15} />
        </div>
      </div>

      <p className="mt-3 text-[25px] font-semibold tracking-[-0.04em] text-[#213128]">
        {value}
      </p>

      <p className="mt-1 text-[10px] text-[#929c97]">{helper}</p>
    </div>
  );
}

/* ---------------------------------- */
/* Filter */
/* ---------------------------------- */

function CustomerFilter({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
        active
          ? "border-[#b9d5c4] bg-[#eef7f1] text-[#26724c]"
          : "border-[#e0e6e1] bg-white text-[#6c7972] hover:bg-[#f7f9f8]"
      }`}
    >
      {label}

      <span
        className={`ml-2 rounded-full px-1.5 py-0.5 text-[9px] ${
          active
            ? "bg-[#dcefe3] text-[#28764f]"
            : "bg-[#f0f3f1] text-[#87928c]"
        }`}
      >
        {count}
      </span>
    </button>
  );
}

/* ---------------------------------- */
/* Customer row */
/* ---------------------------------- */

function CustomerRow({
  customer,
  onClick,
}: {
  customer: Customer;
  onClick: () => void;
}) {
  return (
    <tr
      onClick={onClick}
      className="cursor-pointer border-b border-[#edf0ee] transition last:border-b-0 hover:bg-[#fafcfb]"
    >
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <Avatar name={customer.name} />

          <div>
            <p className="text-xs font-semibold text-[#2c3c33]">
              {customer.name}
            </p>

            <p className="mt-1 text-[10px] text-[#909b95]">
              {customer.id}
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-4">
        <p className="text-xs font-medium text-[#526158]">
          {customer.phone}
        </p>

        <p className="mt-1 text-[10px] text-[#909b95]">
          {customer.email}
        </p>
      </td>

      <td className="px-4 py-4">
        <p className="text-xs font-semibold text-[#3d4d44]">
          {customer.orders}
        </p>

        <p className="mt-1 text-[10px] text-[#909b95]">
          visits
        </p>
      </td>

      <td className="px-4 py-4">
        <p className="text-sm font-semibold text-[#293930]">
          {currency.format(customer.totalSpent)}
        </p>
      </td>

      <td className="px-4 py-4">
        <p className="text-xs font-medium text-[#65736b]">
          {customer.lastOrder}
        </p>
      </td>

      <td className="px-4 py-4">
        <StatusBadge status={customer.status} />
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

function Avatar({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2);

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
  status: Customer["status"];
}) {
  const active = status === "Active";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-semibold ${
        active
          ? "bg-[#eef8f2] text-[#28764e]"
          : "bg-[#f2f3f2] text-[#7b8580]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-[#2b9b65]" : "bg-[#9ca49f]"
        }`}
      />

      {status}
    </span>
  );
}

/* ---------------------------------- */
/* Drawer */
/* ---------------------------------- */

function CustomerDrawer({
  customer,
  onClose,
  onDelete,
}: {
  customer: Customer;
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
              Customer profile
            </p>

            <h2 className="mt-1 text-[25px] font-semibold tracking-[-0.04em] text-[#17251d]">
              {customer.name}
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
              {customer.name
                .split(" ")
                .map((word) => word[0])
                .join("")
                .slice(0, 2)}
            </div>

            <div className="min-w-0">
              <p className="text-base font-semibold text-[#2d3d34]">
                {customer.name}
              </p>

              <p className="mt-1 text-xs text-[#89958f]">
                {customer.id}
              </p>

              <div className="mt-2">
                <StatusBadge status={customer.status} />
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <DetailBox
              label="Orders"
              value={customer.orders.toString()}
              icon={ShoppingBag}
            />

            <DetailBox
              label="Total spent"
              value={currency.format(customer.totalSpent)}
              icon={ArrowUpRight}
            />

            <DetailBox
              label="Visits"
              value={customer.visits.toString()}
              icon={Users}
            />

            <DetailBox
              label="Rating"
              value={`${customer.rating}/5`}
              icon={Star}
            />
          </div>

          <div className="mt-6">
            <p className="text-sm font-semibold text-[#2b3b32]">
              Contact details
            </p>

            <div className="mt-3 space-y-2">
              <ContactRow
                icon={Phone}
                label="Phone"
                value={customer.phone}
              />

              <ContactRow
                icon={Mail}
                label="Email"
                value={customer.email}
              />

              <ContactRow
                icon={Clock3}
                label="Joined"
                value={customer.joined}
              />
            </div>
          </div>

          <div className="mt-6">
            <p className="text-sm font-semibold text-[#2b3b32]">
              Customer preferences
            </p>

            <div className="mt-3 rounded-2xl border border-[#e7ece9] bg-[#fafcfb] p-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#929c97]">
                Favorite item
              </p>

              <div className="mt-2 flex items-center justify-between">
                <p className="text-sm font-semibold text-[#35453c]">
                  {customer.favorite}
                </p>

                <div className="flex items-center gap-1 text-[#c38c1d]">
                  <Star size={13} fill="currentColor" />

                  <span className="text-xs font-semibold">
                    {customer.rating}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-2">
            <button className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#173f2d] text-xs font-semibold text-white transition hover:bg-[#123524]">
              <ShoppingBag size={14} />
              View orders
            </button>

            <button className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#dfe6e1] bg-white text-xs font-semibold text-[#59675f] transition hover:bg-[#f7f9f8]">
              <Mail size={14} />
              Contact
            </button>
          </div>

          <button
            onClick={onDelete}
            className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#f0d8d2] text-xs font-semibold text-[#b85d48] transition hover:bg-[#fff5f2]"
          >
            <Trash2 size={14} />
            Delete customer
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- */
/* Detail */
/* ---------------------------------- */

function DetailBox({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Users;
}) {
  return (
    <div className="rounded-xl border border-[#e7ece9] bg-[#fafcfb] p-3">
      <div className="flex items-center gap-2 text-[#8a958f]">
        <Icon size={13} />

        <span className="text-[10px] font-medium">{label}</span>
      </div>

      <p className="mt-2 text-sm font-semibold text-[#34443b]">
        {value}
      </p>
    </div>
  );
}

function ContactRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Phone;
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
/* Add customer modal */
/* ---------------------------------- */

function AddCustomerModal({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (customer: Customer) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || !phone.trim()) {
      return;
    }

    const newCustomer: Customer = {
      id: `CUS-${String(Date.now()).slice(-3)}`,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || "No email added",
      orders: 0,
      totalSpent: 0,
      lastOrder: "No orders yet",
      joined: "Today",
      visits: 0,
      favorite: "Not available",
      rating: 0,
      status: "Active",
    };

    onAdd(newCustomer);
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#10261b]/25 px-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[480px] rounded-[24px] border border-[#e0e7e1] bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#e6ebe7] px-6 py-5">
          <div>
            <p className="text-xs font-medium text-[#89958f]">
              Customer management
            </p>

            <h2 className="mt-1 text-[24px] font-semibold tracking-[-0.04em] text-[#17251d]">
              Add customer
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
              label="Customer name"
              placeholder="e.g. Rahul Sharma"
              value={name}
              onChange={setName}
              required
            />

            <Field
              label="Phone number"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={setPhone}
              required
            />

            <Field
              label="Email address"
              placeholder="customer@email.com"
              value={email}
              onChange={setEmail}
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
              Add customer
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