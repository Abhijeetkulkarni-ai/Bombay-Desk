"use client";

import { ArrowRight, ChefHat, ChevronDown, Menu, X, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const links = [
  { label: "Product", href: "#product", dropdown: true, description: "One workspace for your restaurant" },
  { label: "Features", href: "#features", description: "Everything your team needs" },
  { label: "Pricing", href: "#pricing", description: "Simple, transparent plans" },
  { label: "How it works", href: "#how-it-works", dropdown: true, description: "From order to payment" },
  { label: "Contact", href: "#contact", description: "Talk to our team" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [dropdown, setDropdown] = useState<string | null>(null);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdown(null);
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const closeMobile = () => setOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#073b2d]/[0.07] bg-[#f7f5ee]/90 backdrop-blur-2xl">
      <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between px-5 sm:px-6 lg:h-[82px] lg:px-8 xl:px-10">
        <Link href="/" onClick={closeMobile} className="group flex min-w-0 items-center gap-3" aria-label="Bombay Desk home">
          <motion.div
            whileHover={{ rotate: -5, scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
            className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[#063b2c] text-[#e8f5b9] shadow-[0_8px_25px_rgba(6,59,44,0.14)] sm:h-11 sm:w-11"
          >
            <span className="absolute inset-0 rounded-[14px] bg-[#e8f5b9]/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            <ChefHat size={22} strokeWidth={1.8} className="relative" />
          </motion.div>
          <div className="min-w-0">
            <div className="font-serif text-[21px] font-semibold leading-none tracking-[-0.045em] sm:text-[24px]">BOMBAY DESK</div>
            <div className="mt-1 hidden text-[9px] font-semibold uppercase tracking-[0.15em] text-[#64756d] sm:block">Restaurant Management Platform</div>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {links.map((link) => {
            const isOpen = dropdown === link.label;
            if (!link.dropdown) {
              return <Link key={link.label} href={link.href} className="group relative rounded-full px-4 py-2.5 text-[13px] font-semibold text-[#264d42] transition-colors hover:bg-white/70 hover:text-[#073b2d]">{link.label}<span className="absolute bottom-1.5 left-4 right-4 h-px origin-left scale-x-0 bg-[#073b2d] transition-transform duration-300 group-hover:scale-x-100" /></Link>;
            }
            return (
              <div key={link.label} className="relative" onMouseEnter={() => setDropdown(link.label)} onMouseLeave={() => setDropdown(null)}>
                <Link href={link.href} onFocus={() => setDropdown(link.label)} className={`group flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[13px] font-semibold transition-colors ${isOpen ? "bg-white text-[#073b2d] shadow-sm" : "text-[#264d42] hover:bg-white/70 hover:text-[#073b2d]"}`}>
                  {link.label}<ChevronDown size={14} className={`transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
                </Link>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} transition={{ duration: 0.18 }} className="absolute left-1/2 top-full mt-2 w-[290px] -translate-x-1/2 rounded-2xl border border-[#073b2d]/10 bg-[#fffdf7]/95 p-2 shadow-[0_24px_70px_rgba(7,59,45,0.14)] backdrop-blur-xl">
                      <Link href={link.href} onClick={() => setDropdown(null)} className="group flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-[#f1f5e9]">
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#063b2c] text-[#e8f5b9]"><Sparkles size={16} /></span>
                        <span><span className="block text-sm font-bold text-[#073b2d]">{link.label}</span><span className="mt-1 block text-xs leading-5 text-[#6a7a73]">{link.description}</span></span>
                        <ArrowRight size={15} className="ml-auto mt-1 shrink-0 text-[#789087] transition-transform group-hover:translate-x-1" />
                      </Link>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          <Link href="/login" className="rounded-full px-3 py-2 text-[13px] font-bold text-[#073b2d] transition hover:bg-white/70">Login</Link>
          <Link href="/register" className="group flex items-center gap-2 rounded-full bg-[#063b2c] px-5 py-3 text-[13px] font-bold text-white shadow-[0_10px_30px_rgba(6,59,44,0.14)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#0a4d3a] hover:shadow-[0_14px_35px_rgba(6,59,44,0.2)]">Start Free Trial<ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" /></Link>
        </div>

        <button type="button" onClick={() => setOpen((value) => !value)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#073b2d]/10 bg-white/50 text-[#073b2d] transition hover:bg-white lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-navigation">
          <AnimatePresence mode="wait" initial={false}><motion.span key={open ? "close" : "menu"} initial={{ opacity: 0, rotate: -45, scale: 0.8 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: 45, scale: 0.8 }} transition={{ duration: 0.16 }}>{open ? <X size={20} /> : <Menu size={20} />}</motion.span></AnimatePresence>
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 top-[76px] -z-10 bg-[#073b2d]/10 backdrop-blur-sm lg:hidden" onClick={closeMobile} />
            <motion.div id="mobile-navigation" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.28 }} className="overflow-hidden border-t border-[#073b2d]/10 bg-[#f7f5ee] lg:hidden">
              <nav className="mx-auto max-w-[1320px] px-5 py-5 sm:px-6" aria-label="Mobile navigation">
                <div className="overflow-hidden rounded-3xl border border-[#073b2d]/10 bg-white/60 p-2 shadow-[0_20px_50px_rgba(7,59,45,0.08)]">
                  {links.map((link, index) => (
                    <motion.div key={link.label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.045 }}>
                      <Link href={link.href} onClick={closeMobile} className="flex min-h-[58px] items-center justify-between rounded-2xl px-4 text-sm font-bold text-[#173d32] transition hover:bg-[#f1f5e9]">
                        <span><span className="block">{link.label}</span><span className="mt-0.5 block text-[10px] font-medium text-[#83928c]">{link.description}</span></span>
                        {link.dropdown ? <ChevronDown size={16} className="text-[#6f8078]" /> : <ArrowRight size={16} className="text-[#8b9a94]" />}
                      </Link>
                    </motion.div>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link href="/login" onClick={closeMobile} className="flex min-h-[50px] items-center justify-center rounded-2xl border border-[#073b2d]/12 bg-white/60 text-sm font-bold text-[#073b2d]">Login</Link>
                  <Link href="/register" onClick={closeMobile} className="group flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[#063b2c] text-sm font-bold text-white shadow-lg shadow-[#063b2c]/10">Start Free Trial<ArrowRight size={15} className="transition-transform group-hover:translate-x-1" /></Link>
                </div>
                <p className="pb-1 pt-4 text-center text-[10px] font-medium uppercase tracking-[0.14em] text-[#84928c]">Built for modern restaurants</p>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
