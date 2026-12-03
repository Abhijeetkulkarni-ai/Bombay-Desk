"use client";

import {
  ArrowRight,
  Check,
  ChefHat,
  CreditCard,
  ShoppingBag,
  Utensils,
} from "lucide-react";
import { motion } from "motion/react";

import { fadeUp, staggerContainer, viewport } from "@/lib/animations";

const steps = [
  {
    number: "01",
    title: "Take the order",
    description:
      "Capture dine-in, takeaway or delivery orders directly through the POS.",
    icon: ShoppingBag,
    label: "ORDER RECEIVED",
  },
  {
    number: "02",
    title: "Send to kitchen",
    description:
      "Orders move instantly to the kitchen so your team can start preparing.",
    icon: ChefHat,
    label: "KITCHEN STARTED",
  },
  {
    number: "03",
    title: "Serve the guest",
    description:
      "Keep tables and order status updated while your team serves customers.",
    icon: Utensils,
    label: "READY TO SERVE",
  },
  {
    number: "04",
    title: "Close the sale",
    description:
      "Collect payment, generate the bill and automatically record the transaction.",
    icon: CreditCard,
    label: "PAYMENT COMPLETE",
  },
];

export default function Workflow() {
  return (
    <section
      id="how-it-works"
      className="relative overflow-hidden bg-[#073b2d] py-24 text-white lg:py-32"
    >
      {/* Background atmosphere */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-[#8eae57]/10 blur-3xl" />
        <div className="absolute -bottom-48 -left-32 h-[500px] w-[500px] rounded-full bg-[#b8d27b]/10 blur-3xl" />

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.7) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
      </div>

      <div className="relative mx-auto max-w-[1180px] px-6 lg:px-10">
        {/* Heading */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={staggerContainer}
          className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end"
        >
          <motion.div variants={fadeUp}>
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#dce9b2]/40" />

              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#c5d895]">
                How it works
              </p>
            </div>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="max-w-[700px] font-serif text-4xl font-medium leading-[1.05] tracking-[-0.05em] sm:text-5xl lg:text-[58px]">
              One order.
              <br />
              <span className="italic text-[#dce9b2]">
                One connected flow.
              </span>
            </h2>

            <p className="mt-6 max-w-[560px] text-sm leading-6 text-white/60 sm:text-base">
              From the moment an order is placed to the moment payment is
              complete, BOMBAY DESK keeps every part of your restaurant in sync.
            </p>
          </motion.div>
        </motion.div>

        {/* Workflow */}
        <div className="relative mt-16 lg:mt-20">
          {/* Desktop connecting line */}
          <div className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-[38px] hidden h-px bg-white/15 lg:block">
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{
                once: true,
                amount: 0.5,
              }}
              transition={{
                duration: 1.5,
                delay: 0.25,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="h-full origin-left bg-[#a8c86b]"
            />
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{
              once: true,
              amount: 0.12,
            }}
            variants={staggerContainer}
            className="grid gap-12 lg:grid-cols-4 lg:gap-6"
          >
            {steps.map((step, index) => (
              <WorkflowStep
                key={step.number}
                step={step}
                index={index}
              />
            ))}
          </motion.div>
        </div>

        {/* Bottom demo panel */}
        <motion.div
          initial={{
            opacity: 0,
            y: 25,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={viewport}
          transition={{
            duration: 0.7,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mt-20 overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.055] backdrop-blur-xl"
        >
          <div className="grid lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="p-7 sm:p-9">
              <div className="flex items-center gap-2">
                <motion.span
                  animate={{
                    opacity: [0.45, 1, 0.45],
                    scale: [0.9, 1, 0.9],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                  }}
                  className="h-2 w-2 rounded-full bg-[#b8d77a]"
                />

                <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#c5d895]">
                  Everything connected
                </span>
              </div>

              <h3 className="mt-4 font-serif text-2xl tracking-[-0.03em] sm:text-3xl">
                Your team always knows what happens next.
              </h3>

              <p className="mt-3 max-w-[560px] text-sm leading-6 text-white/50">
                Orders, tables, kitchen activity, payments and reporting work
                together instead of living in separate systems.
              </p>
            </div>

            {/* Mini status flow */}
            <div className="border-t border-white/10 px-7 py-6 lg:border-l lg:border-t-0 lg:px-9">
              <div className="flex items-center gap-2">
                <StatusDot label="POS" />
                <Arrow />
                <StatusDot label="KITCHEN" />
                <Arrow />
                <StatusDot label="TABLE" />
                <Arrow />
                <StatusDot label="PAID" />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

type Step = (typeof steps)[number];

function WorkflowStep({
  step,
  index,
}: {
  step: Step;
  index: number;
}) {
  const Icon = step.icon;

  return (
    <motion.div
      variants={{
        hidden: {
          opacity: 0,
          y: 30,
        },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.65,
            delay: index * 0.1,
            ease: [0.22, 1, 0.36, 1],
          },
        },
      }}
      className="group relative"
    >
      {/* Step icon */}
      <motion.div
        whileHover={{
          y: -4,
          scale: 1.05,
        }}
        transition={{
          type: "spring",
          stiffness: 300,
          damping: 20,
        }}
        className="relative z-10 flex h-[76px] w-[76px] items-center justify-center rounded-full border border-white/15 bg-[#0b4939] shadow-[0_15px_40px_rgba(0,0,0,0.12)]"
      >
        <Icon
          size={24}
          strokeWidth={1.6}
          className="text-[#dce9b2] transition-transform duration-300 group-hover:scale-110"
        />

        {/* Active ring */}
        <span className="absolute inset-[-6px] rounded-full border border-[#b8d77a]/0 transition-all duration-500 group-hover:border-[#b8d77a]/25" />
      </motion.div>

      {/* Content */}
      <div className="mt-7">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-[#8fa88e]">
            {step.number}
          </span>

          <span className="h-px w-5 bg-white/15" />

          <span className="text-[8px] font-bold tracking-[0.14em] text-[#82988c]">
            {step.label}
          </span>
        </div>

        <h3 className="mt-4 font-serif text-[27px] font-semibold tracking-[-0.035em]">
          {step.title}
        </h3>

        <p className="mt-3 max-w-[245px] text-sm leading-6 text-white/50">
          {step.description}
        </p>
      </div>
    </motion.div>
  );
}

function StatusDot({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#b8d77a]/10">
        <Check
          size={12}
          className="text-[#cfe69a]"
          strokeWidth={2.5}
        />
      </div>

      <span className="text-[8px] font-bold tracking-[0.08em] text-white/55">
        {label}
      </span>
    </div>
  );
}

function Arrow() {
  return (
    <motion.div
      animate={{
        x: [0, 3, 0],
        opacity: [0.35, 0.7, 0.35],
      }}
      transition={{
        duration: 2,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className="hidden text-[#b8d77a]/50 sm:block"
    >
      <ArrowRight size={13} />
    </motion.div>
  );
}