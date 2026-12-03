"use client";

import {
  ArrowUpRight,
  ChefHat,
  Mail,
} from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";

const footerLinks = {
  product: [
    { label: "POS", href: "#product" },
    { label: "Tables", href: "#features" },
    { label: "Kitchen", href: "#features" },
    { label: "Inventory", href: "#features" },
    { label: "Reports", href: "#features" },
  ],

  company: [
    { label: "Features", href: "#features" },
    { label: "How it works", href: "#how-it-works" },
    { label: "Pricing", href: "#pricing" },
    { label: "Contact", href: "#contact" },
  ],

  account: [
    { label: "Sign in", href: "/login" },
    { label: "Create account", href: "/register" },
  ],
};

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-[#052f25] text-white">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-40 -top-40 h-[420px] w-[420px] rounded-full bg-[#7ca34c]/8 blur-3xl" />

        <div className="absolute -bottom-52 -left-40 h-[480px] w-[480px] rounded-full bg-[#7ca34c]/6 blur-3xl" />

        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />
      </div>

      <div className="relative mx-auto max-w-[1180px] px-6 lg:px-10">
        {/* Main Footer */}
        <div className="border-b border-white/[0.08] py-16 lg:py-20">
          <div className="grid gap-14 lg:grid-cols-[1.5fr_2fr] lg:gap-20">
            {/* Brand */}
            <motion.div
              initial={{
                opacity: 0,
                y: 18,
              }}
              whileInView={{
                opacity: 1,
                y: 0,
              }}
              viewport={{
                once: true,
                amount: 0.2,
              }}
              transition={{
                duration: 0.6,
              }}
            >
              {/* Logo */}
              <Link
                href="/"
                className="group inline-flex items-center gap-3"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#cfe86d] text-[#063b2c]">
                <ChefHat size={24} />
              </div>

                <span>
                  <span className="block font-serif text-xl font-semibold tracking-[-0.04em]">
                    BOMBAY DESK
                  </span>

                  <span className="mt-0.5 block text-[8px] font-medium uppercase tracking-[0.2em] text-white/35">
                    Restaurant Management Platform
                  </span>
                </span>
              </Link>

              {/* Description */}
              <p className="mt-7 max-w-[390px] text-sm leading-6 text-white/40">
                The smarter way to run your restaurant. Manage your
                daily operations from one connected platform.
              </p>

              {/* Launch Offer */}
              <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-[#d8e9a5]/10 bg-[#d8e9a5]/5 px-3.5 py-2">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#c9df91]" />

                <span className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[#c9df91]/75">
                  First year free
                </span>
              </div>

              {/* Socials */}
              <div className="mt-8 flex items-center gap-2">
                {/* Instagram */}
                <SocialLink
                  href="#"
                  label="Instagram"
                >
                  <InstagramIcon />
                </SocialLink>

                {/* LinkedIn */}
                <SocialLink
                  href="#"
                  label="LinkedIn"
                >
                  <span className="text-[10px] font-bold tracking-[-0.04em]">
                    in
                  </span>
                </SocialLink>

                {/* X */}
                <SocialLink
                  href="#"
                  label="X"
                >
                  <span className="text-[13px] font-medium">
                    𝕏
                  </span>
                </SocialLink>

                {/* Email */}
                <SocialLink
                  href="mailto:hello@BOMBAY DESK.com"
                  label="Email"
                >
                  <Mail size={14} />
                </SocialLink>
              </div>
            </motion.div>

            {/* Links */}
            <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
              <FooterColumn
                title="Product"
                links={footerLinks.product}
              />

              <FooterColumn
                title="Company"
                links={footerLinks.company}
              />

              <FooterColumn
                title="Account"
                links={footerLinks.account}
              />
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col gap-5 py-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] text-white/25">
            © {new Date().getFullYear()} BOMBAY DESK. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="#"
              className="text-[10px] text-white/30 transition-colors hover:text-white/60"
            >
              Privacy
            </Link>

            <Link
              href="#"
              className="text-[10px] text-white/30 transition-colors hover:text-white/60"
            >
              Terms
            </Link>

            <Link
              href="#contact"
              className="text-[10px] text-white/30 transition-colors hover:text-white/60"
            >
              Contact
            </Link>
          </div>
        </div>

        {/* Final Brand Line */}
        <div className="border-t border-white/[0.05] py-5">
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-[9px] uppercase tracking-[0.18em] text-white/15">
              Built for restaurants
            </p>

            <div className="flex items-center gap-2 text-[9px] uppercase tracking-[0.15em] text-white/15">
              <span>Simple</span>

              <span className="h-1 w-1 rounded-full bg-white/15" />

              <span>Connected</span>

              <span className="h-1 w-1 rounded-full bg-white/15" />

              <span>Smarter</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ─────────────────────────────────────────
   Footer Column
───────────────────────────────────────── */

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: {
    label: string;
    href: string;
  }[];
}) {
  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 15,
      }}
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.2,
      }}
      transition={{
        duration: 0.5,
      }}
    >
      <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/30">
        {title}
      </p>

      <ul className="mt-5 space-y-3.5">
        {links.map((link) => (
          <li key={link.label}>
            <Link
              href={link.href}
              className="group inline-flex items-center gap-1 text-xs text-white/45 transition-colors duration-300 hover:text-white/85"
            >
              {link.label}

              <ArrowUpRight
                size={11}
                className="translate-y-0.5 opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-60"
              />
            </Link>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

/* ─────────────────────────────────────────
   Social Link
───────────────────────────────────────── */

function SocialLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="group flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-white/35 transition-all duration-300 hover:-translate-y-1 hover:border-[#c9df91]/20 hover:bg-[#c9df91]/10 hover:text-[#c9df91]"
    >
      {children}
    </Link>
  );
}

/* ─────────────────────────────────────────
   Instagram Icon
───────────────────────────────────────── */

function InstagramIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
        stroke="currentColor"
        strokeWidth="1.8"
      />

      <circle
        cx="12"
        cy="12"
        r="4.2"
        stroke="currentColor"
        strokeWidth="1.8"
      />

      <circle
        cx="17.5"
        cy="6.5"
        r="1"
        fill="currentColor"
      />
    </svg>
  );
}