
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowDownRight,
  ArrowRight,
  BarChart3,
  Check,
  ChefHat,
  Clock3,
  Flame,
  LayoutDashboard,
  Menu as MenuIcon,
  Minus,
  Package,
  Play,
  Plus,
  Search,
  ShoppingCart,
  Table2,
  Utensils,
  X,
} from "lucide-react";

type Product = {
  id: string;
  name: string;
  price: number;
  category: "Starters" | "Main Course" | "Beverages" | "Desserts";
  image: string;
};

const PRODUCTS: Product[] = [
  {
    id: "paneer-tikka",
    name: "Paneer Tikka",
    price: 289,
    category: "Starters",
    image:
      "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=400&q=85",
  },
  {
    id: "butter-chicken",
    name: "Butter Chicken",
    price: 420,
    category: "Main Course",
    image:
      "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=400&q=85",
  },
  {
    id: "margherita-pizza",
    name: "Margherita Pizza",
    price: 399,
    category: "Main Course",
    image:
      "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=400&q=85",
  },
  {
    id: "masala-chai",
    name: "Masala Chai",
    price: 99,
    category: "Beverages",
    image:
      "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=400&q=85",
  },
  {
    id: "mojito",
    name: "Virgin Mojito",
    price: 210,
    category: "Beverages",
    image:
      "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&w=400&q=85",
  },
  {
    id: "chocolate-cake",
    name: "Chocolate Cake",
    price: 150,
    category: "Desserts",
    image:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=85",
  },
];

const CATEGORIES = [
  "All",
  "Starters",
  "Main Course",
  "Beverages",
  "Desserts",
] as const;

const NAV_ITEMS = [
  ["Overview", LayoutDashboard],
  ["POS", ShoppingCart],
  ["Tables", Table2],
  ["Orders", Clock3],
  ["Kitchen", ChefHat],
  ["Menu", MenuIcon],
  ["Inventory", Package],
  ["Reports", BarChart3],
] as const;

const EASE = [0.22, 1, 0.36, 1] as const;

export default function Hero() {
  const reduceMotion = useReducedMotion();

  const reveal = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 24 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <section className="relative isolate min-h-[calc(100svh-72px)] overflow-hidden bg-[var(--bg)] font-sans">
      {/* Ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <motion.div
          animate={
            reduceMotion
              ? undefined
              : {
                  x: [0, 24, 0],
                  y: [0, -18, 0],
                  scale: [1, 1.06, 1],
                }
          }
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -right-48 top-[-180px] h-[620px] w-[620px] rounded-full bg-[var(--accent-soft)] opacity-60 blur-[110px]"
        />

        <motion.div
          animate={reduceMotion ? undefined : { y: [0, 28, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-64 -left-48 h-[560px] w-[560px] rounded-full bg-[var(--accent-soft)] opacity-35 blur-[110px]"
        />

        <div
          className="absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "radial-gradient(var(--border-strong) 1px, transparent 1px)",
            backgroundSize: "30px 30px",
            maskImage:
              "linear-gradient(to bottom, black 0%, transparent 80%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, transparent 80%)",
          }}
        />
      </div>

      <div className="mx-auto flex max-w-[var(--content-max-width)] items-center px-4 pb-16 pt-12 sm:px-6 sm:pb-20 lg:min-h-[calc(100svh-72px)] lg:px-8 lg:py-12">
        <div className="grid w-full items-center gap-14 lg:grid-cols-[0.82fr_1.18fr] lg:gap-10">
          {/* LEFT: Editorial hero */}
          <motion.div
            initial="hidden"
            animate="visible"
            transition={{
              staggerChildren: reduceMotion ? 0 : 0.12,
              delayChildren: 0.12,
            }}
            className="relative z-10 mx-auto w-full max-w-[570px] lg:mx-0"
          >
            <motion.div variants={reveal} transition={{ duration: 0.75, ease: EASE }}>
              <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--surface)]/75 px-3.5 py-2 backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-40" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.17em] text-[var(--ink-secondary)]">
                  The restaurant operating system
                </span>
              </div>
            </motion.div>

            <motion.h1
              variants={reveal}
              transition={{ duration: 0.85, ease: EASE }}
              className="mt-8 text-[clamp(3.3rem,6.2vw,5.6rem)] font-bold leading-[0.96] tracking-[-0.075em] text-[var(--ink)]"
            >
              Your restaurant.
              <br />
              <span className="relative inline-block text-[var(--accent)]">
                In perfect
                <motion.span
                  aria-hidden="true"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: 1,
                    delay: 0.85,
                    ease: EASE,
                  }}
                  className="absolute -bottom-1 left-0 h-[5px] w-full origin-left rounded-full bg-[var(--accent)]/25"
                />
              </span>
              <br />
              <span className="text-[var(--ink)]">sync.</span>
            </motion.h1>

            <motion.p
              variants={reveal}
              transition={{ duration: 0.8, ease: EASE }}
              className="mt-7 max-w-[455px] text-[15px] leading-[1.85] text-[var(--muted)] sm:text-base"
            >
              From the first order to the final bill, bring your entire
              restaurant operation together in one simple, seamless workspace.
            </motion.p>

            {/* Actions */}
            <motion.div
              variants={reveal}
              transition={{ duration: 0.8, ease: EASE }}
              className="mt-9 flex flex-wrap items-center gap-3"
            >
              <Link
                href="/register"
                className="group inline-flex h-[52px] items-center gap-3 rounded-[var(--radius-button)] bg-[var(--accent)] px-6 text-sm font-bold text-[var(--ink)] shadow-[0_8px_28px_-12px_var(--accent)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_34px_-12px_var(--accent)]"
              >
                Get Started
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/10 transition-transform duration-300 group-hover:translate-x-1">
                  <ArrowRight size={15} />
                </span>
              </Link>

              <a
                href="#product"
                className="group inline-flex h-[52px] items-center gap-3 rounded-[var(--radius-button)] border border-[var(--border-strong)] bg-[var(--surface)]/80 px-5 text-sm font-semibold text-[var(--ink)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-[var(--accent)] hover:bg-[var(--surface)]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)] transition-transform duration-300 group-hover:scale-110">
                  <Play size={12} fill="currentColor" />
                </span>
                Watch Demo
              </a>
            </motion.div>

            {/* Trust notes */}
            <motion.div
              variants={reveal}
              transition={{ duration: 0.8, ease: EASE }}
              className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-[var(--muted)]"
            >
              <span className="inline-flex items-center gap-2">
                <Check size={14} className="text-[var(--ok)]" />
                Simple setup
              </span>
              <span className="inline-flex items-center gap-2">
                <Check size={14} className="text-[var(--ok)]" />
                One connected workspace
              </span>
            </motion.div>

            {/* Decorative bottom signature */}
            <motion.div
              variants={reveal}
              transition={{ duration: 0.8, ease: EASE }}
              className="mt-12 hidden items-center gap-3 lg:flex"
            >
              <div className="h-px w-10 bg-[var(--border-strong)]" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--subtle)]">
                Built for the rhythm of restaurants
              </span>
            </motion.div>
          </motion.div>

          {/* RIGHT: Animated product experience */}
          <DashboardVisual reduceMotion={!!reduceMotion} />
        </div>
      </div>
    </section>
  );
}

function DashboardVisual({ reduceMotion }: { reduceMotion: boolean }) {
  const [selectedCategory, setSelectedCategory] =
    useState<(typeof CATEGORIES)[number]>("All");

  const [cart, setCart] = useState<Record<string, number>>({
    "paneer-tikka": 1,
    "butter-chicken": 1,
  });

  const filteredProducts =
    selectedCategory === "All"
      ? PRODUCTS
      : PRODUCTS.filter((product) => product.category === selectedCategory);

  const updateQty = (id: string, delta: number) => {
    setCart((previous) => {
      const next = (previous[id] || 0) + delta;
      if (next <= 0) {
        const copy = { ...previous };
        delete copy[id];
        return copy;
      }
      return { ...previous, [id]: next };
    });
  };

  const cartEntries = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => {
          const product = PRODUCTS.find((item) => item.id === id);
          return product ? { ...product, qty } : null;
        })
        .filter((item): item is Product & { qty: number } => item !== null),
    [cart],
  );

  const subtotal = cartEntries.reduce(
    (sum, item) => sum + item.price * item.qty,
    0,
  );
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + tax;

  return (
    <motion.div
      id="product"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 45, rotateX: reduceMotion ? 0 : 5 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 1.1, delay: 0.25, ease: EASE }}
      className="relative mx-auto w-full max-w-[760px] [perspective:1400px]"
    >
      {/* Decorative orbit lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-8 -z-10 hidden lg:block"
      >
        <motion.div
          animate={reduceMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 55, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0 rounded-[42%] border border-dashed border-[var(--accent)]/20"
        />
        <motion.div
          animate={reduceMotion ? undefined : { rotate: -360 }}
          transition={{ duration: 75, repeat: Infinity, ease: "linear" }}
          className="absolute inset-8 rounded-[45%] border border-[var(--border-strong)]/60"
        />
      </div>

      {/* Main product window */}
      <motion.div
        whileHover={reduceMotion ? undefined : { rotateY: -1.2, rotateX: 1, y: -4 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="relative z-10 overflow-hidden rounded-[22px] border border-[var(--border-strong)] bg-[var(--surface)] shadow-[0_35px_100px_-35px_rgba(25,50,35,0.28)]"
      >
        {/* Browser header */}
        <div className="flex h-11 items-center justify-between border-b border-[var(--border)] bg-[var(--surface-raised)]/80 px-4 sm:px-5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#e5a49a]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#e8c47f]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#8dbb91]" />
          </div>

          <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" />
            <span className="font-mono text-[9px] text-[var(--subtle)]">
              app.bombaydesk.in
            </span>
          </div>

          <span className="text-[9px] font-semibold uppercase tracking-wider text-[var(--subtle)]">
            Preview
          </span>
        </div>

        <div className="flex min-h-[440px] sm:min-h-[480px]">
          {/* Sidebar */}
          <aside className="hidden w-[142px] shrink-0 border-r border-[var(--border)] bg-[var(--surface-raised)]/45 p-3 sm:block">
            <div className="mb-6 flex items-center gap-2 px-1">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                <ChefHat size={15} />
              </span>
              <span className="text-[10px] font-bold tracking-tight text-[var(--ink)]">
                Bombay Desk
              </span>
            </div>

            <p className="mb-2 px-2 text-[8px] font-bold uppercase tracking-[0.16em] text-[var(--subtle)]">
              Workspace
            </p>

            <div className="space-y-1">
              {NAV_ITEMS.map(([name, Icon], index) => (
                <motion.div
                  key={name}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: reduceMotion ? 0 : 0.55 + index * 0.055,
                    duration: 0.4,
                  }}
                  className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[10px] font-medium ${
                    index === 1
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "text-[var(--muted)]"
                  }`}
                >
                  <Icon size={12} />
                  {name}
                </motion.div>
              ))}
            </div>

            <div className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5">
              <div className="flex items-center gap-1.5 text-[9px] font-semibold text-[var(--ink)]">
                <Utensils size={11} className="text-[var(--accent)]" />
                Your restaurant
              </div>
              <p className="mt-1 text-[8px] leading-relaxed text-[var(--subtle)]">
                One place for your entire team.
              </p>
            </div>
          </aside>

          {/* POS workspace */}
          <div className="min-w-0 flex-1 bg-[var(--bg)] p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.13em] text-[var(--subtle)]">
                  Point of sale / New order
                </p>
                <h3 className="mt-1 text-lg font-bold tracking-tight text-[var(--ink)]">
                  Create an order
                </h3>
              </div>

              <div className="flex h-8 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[9px] text-[var(--muted)]">
                <Search size={11} />
                <span className="hidden sm:inline">Find a dish...</span>
              </div>
            </div>

            {/* Category filters */}
            <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`shrink-0 rounded-full border px-2.5 py-1.5 text-[9px] font-semibold transition-all duration-200 ${
                    selectedCategory === category
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--ink)] shadow-sm"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)]"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {/* Product and order layout */}
            <div className="mt-3 grid gap-3 xl:grid-cols-[1fr_190px]">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {filteredProducts.map((product, index) => {
                    const qty = cart[product.id] || 0;

                    return (
                      <motion.button
                        layout
                        key={product.id}
                        type="button"
                        onClick={() => updateQty(product.id, 1)}
                        initial={{ opacity: 0, y: 12, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.92 }}
                        transition={{
                          duration: 0.35,
                          delay: reduceMotion ? 0 : index * 0.035,
                          ease: EASE,
                        }}
                        whileHover={reduceMotion ? undefined : { y: -3 }}
                        whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                        className={`group relative overflow-hidden rounded-xl border p-1.5 text-left transition-colors ${
                          qty > 0
                            ? "border-[var(--accent)] bg-[var(--surface)]"
                            : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        <div className="relative h-[76px] overflow-hidden rounded-lg bg-[var(--surface-raised)]">
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            sizes="(max-width: 640px) 40vw, 150px"
                            className="object-cover transition-transform duration-500 group-hover:scale-110"
                          />

                          {qty > 0 && (
                            <motion.span
                              key={qty}
                              initial={{ scale: 0.5, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              className="absolute right-1.5 top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[9px] font-bold text-[var(--ink)] shadow-lg"
                            >
                              {qty}
                            </motion.span>
                          )}
                        </div>

                        <p className="mt-2 truncate text-[10px] font-semibold text-[var(--ink)]">
                          {product.name}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-[var(--muted)]">
                          ₹{product.price}
                        </p>
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              </div>

              {/* Order ticket */}
              <div className="flex min-h-[250px] flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                  <div>
                    <p className="text-[10px] font-bold text-[var(--ink)]">
                      Order ticket
                    </p>
                    <p className="mt-0.5 text-[8px] text-[var(--subtle)]">
                      Table A2 · Dine in
                    </p>
                  </div>
                  <ShoppingCart size={14} className="text-[var(--accent)]" />
                </div>

                <div className="mt-3 flex-1 space-y-2.5">
                  <AnimatePresence initial={false}>
                    {cartEntries.length === 0 ? (
                      <motion.p
                        key="empty"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="py-8 text-center text-[9px] text-[var(--subtle)]"
                      >
                        Select a dish to get started.
                      </motion.p>
                    ) : (
                      cartEntries.map((item) => (
                        <motion.div
                          layout
                          key={item.id}
                          initial={{ opacity: 0, x: 12 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -12 }}
                          transition={{ duration: 0.25 }}
                          className="flex items-center justify-between gap-1.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[9px] font-semibold text-[var(--ink)]">
                              {item.name}
                            </p>
                            <p className="mt-0.5 font-mono text-[9px] text-[var(--muted)]">
                              ₹{item.price * item.qty}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-0.5">
                            <button
                              type="button"
                              aria-label={`Remove ${item.name}`}
                              onClick={() => updateQty(item.id, -1)}
                              className="p-0.5 text-[var(--muted)] hover:text-[var(--ink)]"
                            >
                              <Minus size={10} />
                            </button>
                            <motion.span
                              key={item.qty}
                              initial={{ scale: 0.7 }}
                              animate={{ scale: 1 }}
                              className="w-3 text-center font-mono text-[9px] text-[var(--ink)]"
                            >
                              {item.qty}
                            </motion.span>
                            <button
                              type="button"
                              aria-label={`Add ${item.name}`}
                              onClick={() => updateQty(item.id, 1)}
                              className="p-0.5 text-[var(--muted)] hover:text-[var(--ink)]"
                            >
                              <Plus size={10} />
                            </button>
                          </div>
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                </div>

                <div className="mt-3 space-y-1.5 border-t border-[var(--border)] pt-2.5 font-mono text-[9px]">
                  <div className="flex justify-between text-[var(--muted)]">
                    <span>Subtotal</span>
                    <span>₹{subtotal}</span>
                  </div>
                  <div className="flex justify-between text-[var(--muted)]">
                    <span>GST (5%)</span>
                    <span>₹{tax}</span>
                  </div>
                  <div className="flex justify-between border-t border-[var(--border)] pt-2 text-[11px] font-bold text-[var(--ink)]">
                    <span>Total</span>
                    <motion.span key={total} initial={{ y: 5, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                      ₹{total}
                    </motion.span>
                  </div>
                </div>

                <div className="mt-3 flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] text-[9px] font-bold text-[var(--ink)]">
                  <Check size={11} />
                  Order ready to send
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Floating kitchen ticket */}
      <motion.div
        initial={{ opacity: 0, x: 35, y: 10 }}
        animate={{
          opacity: 1,
          x: 0,
          y: reduceMotion ? 0 : [0, -9, 0],
        }}
        transition={{
          opacity: { duration: 0.7, delay: 0.9 },
          x: { duration: 0.7, delay: 0.9, ease: EASE },
          y: { duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1.5 },
        }}
        className="absolute -right-3 -top-8 z-20 hidden w-[190px] rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 shadow-[0_18px_45px_-20px_rgba(20,40,25,0.35)] sm:block lg:-right-8"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--status-warning-bg)] text-[var(--warn)]">
              <Flame size={14} />
            </span>
            <div>
              <p className="text-[9px] font-bold text-[var(--ink)]">
                Kitchen ticket
              </p>
              <p className="text-[8px] text-[var(--subtle)]">Order #BD-024</p>
            </div>
          </div>
          <span className="rounded-full bg-[var(--status-warning-bg)] px-2 py-1 text-[8px] font-semibold text-[var(--warn)]">
            New
          </span>
        </div>

        <div className="my-3 border-t border-dashed border-[var(--border-strong)]" />

        <div className="flex items-center justify-between text-[9px]">
          <span className="font-medium text-[var(--ink)]">Paneer Tikka</span>
          <span className="font-mono text-[var(--muted)]">× 2</span>
        </div>
        <div className="mt-2 flex items-center justify-between text-[9px]">
          <span className="font-medium text-[var(--ink)]">Butter Chicken</span>
          <span className="font-mono text-[var(--muted)]">× 1</span>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <motion.span
            animate={reduceMotion ? undefined : { opacity: [1, 0.4, 1] }}
            transition={{ duration: 1.8, repeat: Infinity }}
            className="h-1.5 w-1.5 rounded-full bg-[var(--warn)]"
          />
          <span className="text-[8px] font-medium text-[var(--muted)]">
            Sent to kitchen
          </span>
        </div>
      </motion.div>

      {/* Floating table status */}
      <motion.div
        initial={{ opacity: 0, x: -25, y: 15 }}
        animate={{
          opacity: 1,
          x: 0,
          y: reduceMotion ? 0 : [0, 8, 0],
        }}
        transition={{
          opacity: { duration: 0.7, delay: 1.1 },
          x: { duration: 0.7, delay: 1.1, ease: EASE },
          y: { duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1.2 },
        }}
        className="absolute -bottom-7 -left-3 z-20 hidden w-[180px] rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 shadow-[0_18px_45px_-20px_rgba(20,40,25,0.35)] sm:block lg:-left-8"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <Table2 size={15} />
            </span>
            <div>
              <p className="text-[9px] font-bold text-[var(--ink)]">
                Table overview
              </p>
              <p className="text-[8px] text-[var(--subtle)]">
                Dining floor
              </p>
            </div>
          </div>
          <ArrowDownRight size={14} className="text-[var(--accent)]" />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {[
            ["A1", "Occupied"],
            ["A2", "Ordering"],
            ["A3", "Available"],
          ].map(([table, status], index) => (
            <div
              key={table}
              className={`rounded-lg border p-2 ${
                index === 2
                  ? "border-[var(--border)] bg-[var(--bg)]"
                  : "border-[var(--accent)]/25 bg-[var(--accent-soft)]"
              }`}
            >
              <p className="text-[9px] font-bold text-[var(--ink)]">{table}</p>
              <p className="mt-1 text-[7px] text-[var(--muted)]">{status}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Subtle bottom glow */}
      <motion.div
        aria-hidden="true"
        animate={reduceMotion ? undefined : { opacity: [0.25, 0.55, 0.25], scale: [0.95, 1.05, 0.95] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -bottom-16 left-1/2 -z-10 h-36 w-3/4 -translate-x-1/2 rounded-full bg-[var(--accent)]/15 blur-[55px]"
      />
    </motion.div>
  );
}
