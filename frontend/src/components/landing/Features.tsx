"use client";

import {
  ArrowRight,
  BarChart3,
  ChefHat,
  Package,
  ShoppingCart,
  Table2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";

import { fadeUp, staggerContainer, viewport } from "@/lib/animations";

const features = [
  {
    icon: ShoppingCart,
    number: "01",
    title: "Smart POS",
    description:
      "Fast billing, multiple payment options and a seamless checkout experience built for busy service.",
    href: "#product",
  },
  {
    icon: Table2,
    number: "02",
    title: "Table Management",
    description:
      "Manage tables, reservations, transfers and floor status from one real-time view.",
    href: "#product",
  },
  {
    icon: ChefHat,
    number: "03",
    title: "Kitchen Display",
    description:
      "Send orders instantly to the kitchen and keep preparation moving without missed tickets.",
    href: "#product",
  },
  {
    icon: Package,
    number: "04",
    title: "Inventory Control",
    description:
      "Track stock, set low-stock alerts, manage suppliers and reduce unnecessary food wastage.",
    href: "#product",
  },
  {
    icon: Users,
    number: "05",
    title: "Staff Management",
    description:
      "Manage roles, permissions, shifts and staff performance from one central workspace.",
    href: "#product",
  },
  {
    icon: BarChart3,
    number: "06",
    title: "Reports & Analytics",
    description:
      "Understand sales, revenue, top items and restaurant performance with clear reporting.",
    href: "#product",
  },
];

export default function Features() {
  return (
    <section
      id="features"
      className="relative overflow-hidden py-24 lg:py-32"
    >
      {/* Decorative background */}
      <div className="pointer-events-none absolute -right-40 top-20 h-[420px] w-[420px] rounded-full bg-[#e7efd5] opacity-60 blur-3xl" />

      <div className="pointer-events-none absolute -left-40 bottom-20 h-[350px] w-[350px] rounded-full bg-[#eef2df] opacity-70 blur-3xl" />

      <div className="relative mx-auto max-w-[1180px] px-6 lg:px-10">
        {/* Heading */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={staggerContainer}
          className="mx-auto max-w-[720px] text-center"
        >
          <motion.div
            variants={fadeUp}
            className="inline-flex items-center gap-3"
          >
            <span className="h-px w-7 bg-[#073b2d]/20" />

            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#5c7e4d]">
              Everything you need
            </p>

            <span className="h-px w-7 bg-[#073b2d]/20" />
          </motion.div>

          <motion.h2
            variants={fadeUp}
            className="mt-5 font-serif text-4xl font-medium leading-[1.05] tracking-[-0.05em] sm:text-5xl lg:text-[58px]"
          >
            Powerful tools to
            <br />
            <span className="italic">
              grow your restaurant.
            </span>
          </motion.h2>

          <motion.p
            variants={fadeUp}
            className="mx-auto mt-6 max-w-[560px] text-base leading-7 text-[#64746d]"
          >
            Bring your restaurant&apos;s most important operations
            together in one simple, connected platform.
          </motion.p>
        </motion.div>

        {/* Feature grid */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{
            once: true,
            amount: 0.08,
          }}
          variants={staggerContainer}
          className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {features.map((feature) => (
            <FeatureCard
              key={feature.number}
              feature={feature}
            />
          ))}
        </motion.div>

        {/* Bottom statement */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={fadeUp}
          className="mt-14 flex flex-col items-center justify-between gap-5 border-t border-[#073b2d]/10 pt-8 sm:flex-row"
        >
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {["JD", "AS", "RK", "MP"].map((initials) => (
                <div
                  key={initials}
                  className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f7f5ee] bg-[#063b2c] text-[8px] font-bold text-[#dff18e]"
                >
                  {initials}
                </div>
              ))}
            </div>

            <p className="text-xs text-[#68766f]">
              Everything your team needs, in one place.
            </p>
          </div>

          <Link
            href="/register"
            className="group flex items-center gap-2 text-xs font-bold text-[#356846]"
          >
            Explore BOMBAY DESK
            <ArrowRight
              size={15}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

type Feature = (typeof features)[number];

function FeatureCard({
  feature,
}: {
  feature: Feature;
}) {
  const Icon = feature.icon;

  return (
    <motion.article
      variants={{
        hidden: {
          opacity: 0,
          y: 28,
        },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.65,
            ease: [0.22, 1, 0.36, 1],
          },
        },
      }}
      whileHover={{
        y: -7,
        transition: {
          type: "spring",
          stiffness: 280,
          damping: 22,
        },
      }}
      className="group relative overflow-hidden rounded-[24px] border border-[#073b2d]/10 bg-white/70 p-7 shadow-sm backdrop-blur-xl transition-colors duration-300 hover:bg-white hover:shadow-[0_25px_70px_rgba(7,59,45,0.09)]"
    >
      {/* Hover glow */}
      <motion.div
        initial={{
          opacity: 0,
          scale: 0.7,
        }}
        whileHover={{
          opacity: 1,
          scale: 1,
        }}
        transition={{
          duration: 0.45,
        }}
        className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#dfecc5] blur-3xl"
      />

      {/* Number */}
      <div className="relative flex items-center justify-between">
        <motion.span
          whileHover={{
            x: 2,
          }}
          className="font-mono text-[10px] font-bold tracking-[0.15em] text-[#91a095]"
        >
          {feature.number}
        </motion.span>

        <motion.div
          whileHover={{
            rotate: -8,
            scale: 1.08,
          }}
          transition={{
            type: "spring",
            stiffness: 350,
            damping: 18,
          }}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-[#edf3df] text-[#073b2d] transition-colors duration-300 group-hover:bg-[#073b2d] group-hover:text-[#dff18e]"
        >
          <Icon
            size={21}
            strokeWidth={1.7}
          />
        </motion.div>
      </div>

      {/* Content */}
      <div className="relative mt-8">
        <h3 className="font-serif text-[27px] font-semibold tracking-[-0.035em]">
          {feature.title}
        </h3>

        <p className="mt-3 text-sm leading-6 text-[#68766f]">
          {feature.description}
        </p>
      </div>

      {/* Link */}
      <Link
        href={feature.href}
        className="group/link relative mt-7 inline-flex items-center gap-2 text-xs font-bold text-[#356846]"
      >
        Learn more

        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#073b2d]/10 transition-all duration-300 group-hover/link:border-[#073b2d]/25 group-hover/link:bg-[#edf3df]">
          <ArrowRight
            size={13}
            className="transition-transform duration-300 group-hover/link:translate-x-0.5"
          />
        </span>
      </Link>

      {/* Bottom accent */}
      <motion.div
        initial={{
          scaleX: 0,
        }}
        whileHover={{
          scaleX: 1,
        }}
        transition={{
          duration: 0.4,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="absolute bottom-0 left-0 h-[2px] w-full origin-left bg-[#7ca34c]"
      />
    </motion.article>
  );
}