"use client";

import {
  ArrowRight,
  BarChart3,
  Check,
  ChefHat,
  Clock3,
  LayoutDashboard,
  Menu as MenuIcon,
  Package,
  Play,
  ShoppingCart,
  Table2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import Image from "next/image";
import {
  fadeUp,
  float,
  floatSlow,
  staggerContainer,
} from "@/lib/animations";

const products = [
  {
    name: "Paneer Tikka",
    price: "₹289",
    category: "Starters",
    image:
      "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=400&q=85",
  },
  {
    name: "Butter Chicken",
    price: "₹420",
    category: "Main Course",
    image:
      "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=400&q=85",
  },
  {
    name: "Margherita Pizza",
    price: "₹399",
    category: "Main Course",
    image:
      "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=400&q=85",
  },
  {
    name: "Masala Chai",
    price: "99",
    category: "Beverages",
    image:
      "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=400&q=85",
  },
  {
    name: "Mojito",
    price: "₹210",
    category: "Beverages",
    image:
      "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&w=400&q=85",
  },
  {
    name: "Chocolate Cake",
    price: "₹150",
    category: "Desserts",
    image:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=85",
  },
];

const navItems = [
  ["Overview", LayoutDashboard],
  ["POS", ShoppingCart],
  ["Tables", Table2],
  ["Orders", Clock3],
  ["Kitchen", ChefHat],
  ["Menu", MenuIcon],
  ["Inventory", Package],
  ["Reports", BarChart3],
] as const;

/*
|--------------------------------------------------------------------------
| Founding 50 Campaign
|--------------------------------------------------------------------------
| Keep this value connected to your real backend once registrations begin.
| Do NOT use a fake changing number in production.
*/
const FOUNDING_LIMIT = 50;
const CLAIMED_SPOTS = 40;

const progress = Math.min(
  (CLAIMED_SPOTS / FOUNDING_LIMIT) * 100,
  100,
);

export default function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-[1280px] px-6 pb-20 pt-12 lg:px-10 lg:pb-28 lg:pt-20">
        <div className="grid items-center gap-14 lg:grid-cols-[0.78fr_1.22fr] lg:gap-6">
          {/* Copy */}
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="relative z-10 max-w-[600px]"
          >
            {/* Launch Badge */}
            <motion.div
              variants={fadeUp}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#9db87c]/30 bg-[#edf4df] px-4 py-2"
            >
              <motion.span
                animate={{
                  scale: [1, 1.35, 1],
                  opacity: [1, 0.55, 1],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                }}
                className="h-2 w-2 rounded-full bg-[#7fa946]"
              />

              <Users
                size={13}
                className="text-[#5c813e]"
              />

              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#48723e]">
                Founding 50 · Limited Launch
              </span>
            </motion.div>

            {/* Main Heading */}
            <motion.h1
              variants={fadeUp}
              className="font-serif text-[58px] font-medium leading-[0.94] tracking-[-0.055em] sm:text-[72px] lg:text-[78px]"
            >
              Run your
              <br />
              restaurant
              <br />
              <span className="italic text-[#073b2d]">
                without the chaos.
              </span>
            </motion.h1>

            {/* Description */}
            <motion.p
              variants={fadeUp}
              className="mt-7 max-w-[520px] text-[17px] leading-8 text-[#53655d]"
            >
              Manage billing, tables, kitchen, inventory,
              staff and sales from one powerful platform
              built for modern restaurants.
            </motion.p>

            {/* Offer Card */}
            <motion.div
              variants={fadeUp}
              className="mt-7 max-w-[540px] overflow-hidden rounded-2xl border border-[#073b2d]/10 bg-white/75 p-4 shadow-[0_15px_50px_rgba(7,59,45,0.06)] backdrop-blur-sm"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#073b2d] px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.16em] text-white">
                      ₹0
                    </span>

                    <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#5c7e4d]">
                      First 12 months
                    </span>
                  </div>

                  <h2 className="mt-2 font-serif text-xl font-semibold tracking-[-0.03em] text-[#073b2d]">
                    Your first year is completely free.
                  </h2>

                  <p className="mt-1 text-[10px] leading-5 text-[#7d8983]">
                    Full platform access + setup support.
                  </p>
                </div>

                <Link
                  href="/register"
                  className="group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#073b2d] px-5 text-xs font-bold text-white shadow-lg shadow-[#073b2d]/10 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#0b513e]"
                >
                  Claim Your Spot

                  <ArrowRight
                    size={14}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </Link>
              </div>

              {/* Progress */}
              <div className="mt-5 border-t border-[#073b2d]/8 pt-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7ca34c] opacity-60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#7ca34c]" />
                    </span>

                    <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#607269]">
                      Founding 50 spots
                    </span>
                  </div>

                  <span className="text-[9px] font-semibold text-[#7a8780]">
                    {CLAIMED_SPOTS} / {FOUNDING_LIMIT} claimed
                  </span>
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#edf0e8]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${Math.max(progress, 2)}%`,
                    }}
                    transition={{
                      duration: 1.2,
                      delay: 0.7,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="relative h-full rounded-full bg-[#7ca34c]"
                  >
                    <span className="absolute right-0 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-white shadow-sm" />
                  </motion.div>
                </div>

                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[9px] text-[#89948e]">
                    Limited launch offer
                  </span>

                  <span className="text-[9px] font-medium text-[#5f7d4e]">
                    First 50 restaurants only
                  </span>
                </div>
              </div>
            </motion.div>

            {/* CTA */}
            <motion.div
              variants={fadeUp}
              className="mt-5 flex flex-wrap gap-3"
            >
              <Link
                href="/register"
                className="group flex items-center gap-3 rounded-full bg-[#063b2c] px-7 py-4 text-sm font-bold text-white shadow-xl shadow-[#063b2c]/15 transition hover:-translate-y-1 hover:bg-[#0b513e]"
              >
                Get 12 Months Free

                <ArrowRight
                  size={17}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>

              <Link
                href="#product"
                className="group flex items-center gap-3 rounded-full border border-[#073b2d]/15 bg-white/60 px-7 py-4 text-sm font-bold text-[#073b2d] backdrop-blur transition hover:bg-white"
              >
                Watch Demo

                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#073b2d]/15 transition group-hover:scale-110">
                  <Play size={10} fill="currentColor" />
                </span>
              </Link>
            </motion.div>

            {/* Reassurance */}
            <motion.div
              variants={fadeUp}
              className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[#65756d]"
            >
              {[
                "12 months free",
                "All features included",
                "Free onboarding",
                "No credit card required",
              ].map((item) => (
                <span
                  key={item}
                  className="flex items-center gap-1.5"
                >
                  <Check
                    size={14}
                    className="text-[#5e8a43]"
                  />

                  {item}
                </span>
              ))}
            </motion.div>
          </motion.div>

          {/* Dashboard */}
          <DashboardVisual />
        </div>
      </div>
    </section>
  );
}

function DashboardVisual() {
  return (
    <motion.div
      id="product"
      initial={{
        opacity: 0,
        scale: 0.94,
        y: 35,
      }}
      animate={{
        opacity: 1,
        scale: 1,
        y: 0,
      }}
      transition={{
        duration: 1,
        delay: 0.25,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="relative min-h-[650px] lg:min-h-[760px]"
    >
      {/* Background shapes */}
      <motion.div
        animate={{
          rotate: [-10, -7, -10],
          scale: [1, 1.02, 1],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute right-[-100px] top-[-80px] h-[560px] w-[700px] rounded-[48%] bg-gradient-to-br from-[#d9e6bb] via-[#9fca55] to-[#316c42] opacity-90"
      />

      <motion.div
        animate={{
          y: [-8, 8, -8],
        }}
        transition={{
          duration: 7,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute right-[-160px] top-[250px] h-[430px] w-[650px] rounded-[50%] bg-[#0a4937] opacity-90"
      />

      {/* Main browser */}
      <motion.div
        whileHover={{
          y: -5,
        }}
        transition={{
          type: "spring",
          stiffness: 180,
          damping: 24,
        }}
        className="absolute left-0 top-8 w-full overflow-hidden rounded-[32px] border border-white/70 bg-[#fdfcf7] shadow-[0_40px_120px_rgba(12,53,40,0.28)] lg:left-[-70px] lg:w-[820px]"
      >
        {/* Browser */}
        <div className="flex h-12 items-center gap-2 border-b border-[#073b2d]/10 bg-white px-5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#e7e7e2]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#e7e7e2]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#e7e7e2]" />

          <div className="mx-auto h-7 w-1/2 rounded-full bg-[#f2f2ed]" />
        </div>

        <div className="flex min-h-[520px]">
          {/* Sidebar */}
          <aside className="hidden w-[150px] shrink-0 bg-[#063b2c] p-4 text-white sm:block">
            <div className="mb-7 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#cfe86d] text-[#063b2c]">
                <ChefHat size={14} />
              </div>

              <span className="text-xs font-bold">
                BOMBAY DESK
              </span>
            </div>

            <div className="space-y-1 text-[10px]">
              {navItems.map(([name, Icon], index) => (
                <motion.div
                  key={name}
                  initial={{
                    opacity: 0,
                    x: -8,
                  }}
                  animate={{
                    opacity: 1,
                    x: 0,
                  }}
                  transition={{
                    delay: 0.6 + index * 0.05,
                  }}
                  className={`flex items-center gap-2 rounded-lg px-2.5 py-2 ${index === 1
                    ? "bg-white/10 text-[#d8ed8d]"
                    : "text-white/60"
                    }`}
                >
                  <Icon size={13} />
                  {name}
                </motion.div>
              ))}
            </div>
          </aside>

          {/* Content */}
          <div className="min-w-0 flex-1 bg-[#f8f8f4] p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[9px] uppercase tracking-[0.18em] text-[#829087]">
                  Monday · 03 September
                </p>

                <h3 className="mt-1 font-serif text-xl font-semibold">
                  New Order
                </h3>
              </div>

              <div className="hidden rounded-full bg-white px-3 py-2 text-[9px] text-[#65756d] shadow-sm sm:block">
                John Doe · Manager
              </div>
            </div>

            <div className="mt-5 flex h-9 items-center rounded-lg border border-[#073b2d]/10 bg-white px-3 text-[10px] text-[#9aa59f]">
              Search products...
            </div>

            <div className="mt-4 flex gap-2 overflow-hidden">
              {[
                "All",
                "Starters",
                "Main Course",
                "Beverages",
                "Desserts",
              ].map((item, index) => (
                <span
                  key={item}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[8px] font-semibold ${index === 0
                    ? "bg-[#063b2c] text-white"
                    : "bg-white text-[#68766f]"
                    }`}
                >
                  {item}
                </span>
              ))}
            </div>

            <div className="mt-4 grid gap-3 xl:grid-cols-[1fr_185px]">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {products.map((product, index) => (
                  <motion.div
                    key={product.name}
                    initial={{
                      opacity: 0,
                      y: 10,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    transition={{
                      delay: 0.75 + index * 0.06,
                    }}
                    whileHover={{
                      y: -3,
                      scale: 1.015,
                    }}
                    className="group rounded-xl border border-[#073b2d]/[0.07] bg-white p-2.5 shadow-sm transition-shadow duration-300 hover:shadow-md"
                  >
                    <div className="relative h-16 overflow-hidden rounded-lg bg-[#edf0e5]">
                      <Image
                        src={product.image}
                        alt={product.name}
                        fill
                        sizes="120px"
                        className="object-cover"
                      />

                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/10 to-transparent" />
                    </div>

                    <div className="mt-2 text-[9px] font-semibold">
                      {product.name}
                    </div>

                    <div className="mt-0.5 text-[8px] text-[#849088]">
                      {product.price}
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="rounded-xl border border-[#073b2d]/[0.07] bg-white p-3">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold">
                    Current Order
                  </p>

                  <span className="text-[8px] text-[#8b9690]">
                    Table A2
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <CartItem
                    name="Paneer Tikka"
                    price="₹320"
                    qty="1"
                  />

                  <CartItem
                    name="Butter Chicken"
                    price="₹420"
                    qty="1"
                  />
                </div>

                <div className="mt-5 border-t border-[#073b2d]/10 pt-3">
                  <div className="flex justify-between text-[9px] text-[#849088]">
                    <span>Subtotal</span>
                    <span>₹740</span>
                  </div>

                  <div className="mt-1 flex justify-between text-[9px] text-[#849088]">
                    <span>Tax (5%)</span>
                    <span>₹37</span>
                  </div>

                  <div className="mt-2 flex justify-between text-xs font-bold">
                    <span>Total</span>
                    <span>₹777</span>
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="mt-4 w-full rounded-lg bg-[#063b2c] py-2.5 text-[9px] font-bold text-white"
                >
                  Proceed to Pay
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Sales */}
      <motion.div
        variants={float}
        initial="initial"
        animate="animate"
        className="absolute right-[-10px] top-[-5px] z-20 hidden w-[190px] rounded-2xl border border-white/70 bg-white/95 p-4 shadow-2xl backdrop-blur sm:block"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#edf4dc]">
            <BarChart3
              size={18}
              className="text-[#4f7d3b]"
            />
          </div>

          <div>
            <p className="text-[9px] text-[#839088]">
              Today&apos;s Sales
            </p>

            <p className="mt-0.5 text-xl font-semibold text-[#073b2d]">
              ₹48,620
            </p>
          </div>
        </div>

        <p className="mt-3 text-[9px] font-semibold text-[#608b49]">
          ↗ 12.5% vs yesterday
        </p>
      </motion.div>

      {/* Kitchen */}
      <motion.div
        variants={floatSlow}
        initial="initial"
        animate="animate"
        className="absolute bottom-[95px] right-[-5px] z-20 hidden w-[180px] rounded-2xl border border-white/70 bg-white/95 p-4 shadow-2xl backdrop-blur sm:block"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fff0d9] text-xl">
            🔥
          </div>

          <div>
            <p className="text-[9px] text-[#839088]">
              Orders in Kitchen
            </p>

            <p className="text-xl font-semibold text-[#073b2d]">
              24
            </p>
          </div>
        </div>

        <p className="mt-3 text-[9px] text-[#839088]">
          Active orders
        </p>
      </motion.div>

      {/* Tables */}
      <motion.div
        variants={float}
        initial="initial"
        animate="animate"
        className="absolute bottom-0 left-[20px] z-20 hidden w-[185px] rounded-2xl border border-white/70 bg-white/95 p-4 shadow-2xl backdrop-blur sm:block"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#edf4dc]">
            <Table2
              size={18}
              className="text-[#4f7d3b]"
            />
          </div>

          <div>
            <p className="text-[9px] text-[#839088]">
              Tables Occupied
            </p>

            <p className="text-xl font-semibold text-[#073b2d]">
              8 / 24
            </p>
          </div>
        </div>

        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#edf0e9]">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: "33%" }}
            transition={{
              duration: 1.3,
              delay: 1,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="h-full rounded-full bg-[#7ca94d]"
          />
        </div>
      </motion.div>
    </motion.div>
  );
}

function CartItem({
  name,
  price,
  qty,
}: {
  name: string;
  price: string;
  qty: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#edf2df] text-sm">
        🍛
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[9px] font-semibold">
          {name}
        </p>

        <p className="text-[8px] text-[#8a958f]">
          Qty {qty}
        </p>
      </div>

      <span className="text-[9px] font-bold">
        {price}
      </span>
    </div>
  );
}