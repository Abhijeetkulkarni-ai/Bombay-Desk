"use client";

import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  MoreHorizontal,
  Search,
  ShoppingBag,
  Truck,
  Utensils,
} from "lucide-react";
import { motion } from "motion/react";

import { fadeUp, staggerContainer, viewport } from "@/lib/animations";

const orders = [
  {
    id: "#1048",
    customer: "Arjun Mehta",
    type: "Dine-in",
    table: "Table 12",
    items: "Paneer Tikka, Garlic Naan",
    amount: "₹840",
    status: "Preparing",
    time: "2 min ago",
  },
  {
    id: "#1047",
    customer: "Priya Shah",
    type: "Takeaway",
    table: "Pickup",
    items: "Veg Biryani, Raita",
    amount: "₹520",
    status: "Ready",
    time: "5 min ago",
  },
  {
    id: "#1046",
    customer: "Rahul Kapoor",
    type: "Delivery",
    table: "Delivery",
    items: "Butter Chicken, 2 Naan",
    amount: "₹1,240",
    status: "Out for delivery",
    time: "8 min ago",
  },
  {
    id: "#1045",
    customer: "Neha Joshi",
    type: "Dine-in",
    table: "Table 06",
    items: "Margherita Pizza, Coke",
    amount: "₹690",
    status: "Completed",
    time: "12 min ago",
  },
];

const stats = [
  {
    label: "Today's orders",
    value: "128",
    change: "+12.5%",
  },
  {
    label: "Revenue",
    value: "₹84,620",
    change: "+8.4%",
  },
  {
    label: "Avg. order",
    value: "₹661",
    change: "+3.2%",
  },
];

export default function OrdersPreview() {
  return (
    <section
      id="product"
      className="relative overflow-hidden bg-[#f7f5ee] py-24 lg:py-32"
    >
      {/* Background */}
      <div className="pointer-events-none absolute right-[-180px] top-[120px] h-[500px] w-[500px] rounded-full bg-[#e1ebcf] opacity-60 blur-3xl" />

      <div className="pointer-events-none absolute bottom-[-180px] left-[-180px] h-[450px] w-[450px] rounded-full bg-[#edf1df] blur-3xl" />

      <div className="relative mx-auto max-w-[1180px] px-6 lg:px-10">
        {/* Heading */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={staggerContainer}
          className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end"
        >
          <motion.div variants={fadeUp}>
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#073b2d]/20" />

              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#5c7e4d]">
                Built for service
              </p>
            </div>

            <h2 className="mt-5 max-w-[560px] font-serif text-4xl font-medium leading-[1.05] tracking-[-0.05em] sm:text-5xl lg:text-[58px]">
              See your restaurant
              <br />
              <span className="italic">in real time.</span>
            </h2>
          </motion.div>

          <motion.div variants={fadeUp} className="lg:pb-1">
            <p className="max-w-[540px] text-sm leading-6 text-[#68766f] sm:text-base">
              Every order, payment and kitchen update stays connected —
              giving your team one clear view of what&apos;s happening across
              the restaurant.
            </p>
          </motion.div>
        </motion.div>

        {/* Dashboard preview */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{
            once: true,
            amount: 0.08,
          }}
          variants={fadeUp}
          className="relative mt-14 overflow-hidden rounded-[30px] border border-[#073b2d]/10 bg-white shadow-[0_30px_100px_rgba(7,59,45,0.10)] lg:mt-16"
        >
          {/* Browser / app header */}
          <div className="flex h-[64px] items-center justify-between border-b border-[#073b2d]/10 px-5 sm:px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#073b2d] text-[#dce9b2]">
                <Utensils size={15} />
              </div>

              <div>
                <p className="text-[11px] font-bold text-[#173e31]">
                  Restaurant Overview
                </p>

                <p className="mt-0.5 hidden text-[9px] text-[#929c96] sm:block">
                  Main Branch · Live
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden h-9 items-center gap-2 rounded-lg border border-[#073b2d]/10 bg-[#fafbf8] px-3 sm:flex">
                <Search size={13} className="text-[#9aa49e]" />
                <span className="text-[10px] text-[#9aa49e]">
                  Search orders
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-lg bg-[#edf3df] px-3 py-2">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#6f9b42]" />

                <span className="text-[9px] font-bold text-[#53763e]">
                  LIVE
                </span>
              </div>

              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#073b2d]/10 text-[#66756d] transition hover:bg-[#f5f7f1]"
                aria-label="More options"
              >
                <MoreHorizontal size={16} />
              </button>
            </div>
          </div>

          {/* Stats */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{
              once: true,
              amount: 0.2,
            }}
            variants={staggerContainer}
            className="grid grid-cols-1 border-b border-[#073b2d]/10 sm:grid-cols-3"
          >
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                variants={{
                  hidden: {
                    opacity: 0,
                    y: 12,
                  },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: 0.5,
                      delay: index * 0.08,
                    },
                  },
                }}
                className={`px-5 py-5 sm:px-7 ${
                  index !== 0
                    ? "border-t border-[#073b2d]/10 sm:border-l sm:border-t-0"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#8b9790]">
                    {stat.label}
                  </p>

                  <span className="text-[9px] font-semibold text-[#63884a]">
                    {stat.change}
                  </span>
                </div>

                <p className="mt-2 font-serif text-2xl font-semibold tracking-[-0.04em] text-[#073b2d] sm:text-3xl">
                  {stat.value}
                </p>
              </motion.div>
            ))}
          </motion.div>

          {/* Orders area */}
          <div className="p-5 sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="font-serif text-xl font-semibold tracking-[-0.03em] text-[#173e31]">
                  Live orders
                </h3>

                <p className="mt-1 text-[10px] text-[#929c96]">
                  Orders currently moving through your restaurant
                </p>
              </div>

              <button
                type="button"
                className="flex items-center gap-1 text-[10px] font-bold text-[#47733f] transition hover:text-[#073b2d]"
              >
                View all
                <ArrowUpRight size={12} />
              </button>
            </div>

            {/* Order rows */}
            <div className="overflow-hidden rounded-2xl border border-[#073b2d]/10">
              {/* Table header */}
              <div className="hidden grid-cols-[0.7fr_1.25fr_1fr_1.4fr_0.75fr_1fr_0.8fr] gap-4 border-b border-[#073b2d]/10 bg-[#fafbf8] px-5 py-3 lg:grid">
                <HeaderCell>Order</HeaderCell>
                <HeaderCell>Customer</HeaderCell>
                <HeaderCell>Type</HeaderCell>
                <HeaderCell>Items</HeaderCell>
                <HeaderCell>Amount</HeaderCell>
                <HeaderCell>Status</HeaderCell>
                <HeaderCell>Time</HeaderCell>
              </div>

              <div>
                {orders.map((order, index) => (
                  <OrderRow
                    key={order.id}
                    order={order}
                    index={index}
                  />
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Bottom feature strip */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={staggerContainer}
          className="mt-8 grid gap-4 sm:grid-cols-3"
        >
          <MiniFeature
            icon={ShoppingBag}
            title="Every order connected"
            description="Dine-in, takeaway and delivery in one place."
          />

          <MiniFeature
            icon={Clock3}
            title="Faster service"
            description="Move orders from POS to kitchen instantly."
          />

          <MiniFeature
            icon={Truck}
            title="Built for delivery"
            description="Keep takeaway and delivery orders organized."
          />
        </motion.div>
      </div>
    </section>
  );
}

type Order = (typeof orders)[number];

function OrderRow({
  order,
  index,
}: {
  order: Order;
  index: number;
}) {
  const statusStyles: Record<string, string> = {
    Preparing: "bg-[#fff4df] text-[#a06b24]",
    Ready: "bg-[#eaf2df] text-[#54763d]",
    "Out for delivery": "bg-[#e8f0f4] text-[#477080]",
    Completed: "bg-[#eef0ed] text-[#66716b]",
  };

  const typeIcon =
    order.type === "Delivery"
      ? Truck
      : order.type === "Takeaway"
        ? ShoppingBag
        : Utensils;

  const TypeIcon = typeIcon;

  return (
    <motion.div
      variants={{
        hidden: {
          opacity: 0,
          x: -12,
        },
        visible: {
          opacity: 1,
          x: 0,
          transition: {
            duration: 0.5,
            delay: index * 0.06,
          },
        },
      }}
      whileHover={{
        backgroundColor: "#fafbf8",
      }}
      className="border-b border-[#073b2d]/10 px-4 py-4 last:border-b-0 sm:px-5"
    >
      {/* Desktop */}
      <div className="hidden grid-cols-[0.7fr_1.25fr_1fr_1.4fr_0.75fr_1fr_0.8fr] items-center gap-4 lg:grid">
        <div>
          <p className="text-xs font-bold text-[#173e31]">
            {order.id}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#344f44]">
            {order.customer}
          </p>

          <p className="mt-0.5 text-[9px] text-[#9aa39e]">
            {order.table}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#edf3df] text-[#5b7c45]">
            <TypeIcon size={13} />
          </div>

          <span className="text-[10px] text-[#68766f]">
            {order.type}
          </span>
        </div>

        <p className="truncate text-[10px] text-[#77827c]">
          {order.items}
        </p>

        <p className="text-xs font-bold text-[#173e31]">
          {order.amount}
        </p>

        <StatusBadge status={order.status} />

        <div className="flex items-center gap-1.5 text-[9px] text-[#9aa39e]">
          <Clock3 size={11} />
          {order.time}
        </div>
      </div>

      {/* Mobile / tablet */}
      <div className="lg:hidden">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#edf3df] text-[#5b7c45]">
              <TypeIcon size={15} />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-[#173e31]">
                  {order.id}
                </p>

                <span className="text-[9px] text-[#a0a9a4]">
                  ·
                </span>

                <p className="truncate text-[10px] font-semibold text-[#68766f]">
                  {order.customer}
                </p>
              </div>

              <p className="mt-1 truncate text-[9px] text-[#9aa39e]">
                {order.items}
              </p>
            </div>
          </div>

          <StatusBadge status={order.status} />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-3 text-[9px] text-[#8e9993]">
            <span>{order.type}</span>
            <span>·</span>
            <span>{order.table}</span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Clock3 size={10} />
              {order.time}
            </span>
          </div>

          <p className="text-xs font-bold text-[#173e31]">
            {order.amount}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const statusStyles: Record<string, string> = {
    Preparing: "bg-[#fff4df] text-[#a06b24]",
    Ready: "bg-[#eaf2df] text-[#54763d]",
    "Out for delivery": "bg-[#e8f0f4] text-[#477080]",
    Completed: "bg-[#eef0ed] text-[#66716b]",
  };

  const isCompleted = status === "Completed";
  const isReady = status === "Ready";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[8px] font-bold ${
        statusStyles[status] ?? "bg-[#f0f1ee] text-[#68766f]"
      }`}
    >
      {isCompleted || isReady ? (
        <CheckCircle2 size={10} />
      ) : (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
      )}

      {status}
    </span>
  );
}

function HeaderCell({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[8px] font-bold uppercase tracking-[0.14em] text-[#9aa39e]">
      {children}
    </span>
  );
}

function MiniFeature({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof ShoppingBag;
  title: string;
  description: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: {
          opacity: 0,
          y: 18,
        },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.55,
            ease: [0.22, 1, 0.36, 1],
          },
        },
      }}
      whileHover={{
        y: -3,
      }}
      className="flex items-center gap-4 rounded-2xl border border-[#073b2d]/10 bg-white/60 p-5 backdrop-blur-xl"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#edf3df] text-[#54783f]">
        <Icon size={17} strokeWidth={1.7} />
      </div>

      <div>
        <h4 className="text-xs font-bold text-[#173e31]">
          {title}
        </h4>

        <p className="mt-1 text-[10px] leading-4 text-[#89938e]">
          {description}
        </p>
      </div>
    </motion.div>
  );
}