"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  ArrowRight,
  Banknote,
  Bell,
  Bike,
  Check,
  ChefHat,
  Clock,
  CreditCard,
  Flame,
  LayoutDashboard,
  MapPin,
  Maximize2,
  Minimize2,
  Monitor,
  Pause,
  Play,
  Plus,
  Printer,
  QrCode,
  ReceiptText,
  RotateCcw,
  Scissors,
  Search,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Split,
  TrendingUp,
  UserCheck,
  Users,
  Utensils,
  UtensilsCrossed,
  Volume2,
} from "lucide-react";

import { BombayDeskWelcomeLogo } from "@/components/brand/BombayDeskWelcomeLogo";

const STORAGE_KEY = "bombay-desk:onboarding-welcome";
const AUDIO_BASE = "/audio";

const VOICEOVER_SRC = `${AUDIO_BASE}/welcome-vo.mp3`;
const BGM_SRC = `${AUDIO_BASE}/Aperitif_welcome-bgm.mp3`; // Swap to Amber_welcome-bgm.mp3 anytime
const BGM_VOLUME = 0.2;

/** Film timeline timestamps (seconds) locked to your 1:13 welcome-vo.mp3 */
const CUE_TIMES = {
  order: 5.3,
  kitchen: 18.5,
  billing: 32.0,
  report: 42.0,
  remote: 52.0,
  finale: 63.2,
  end: 74.0,
} as const;

/** Micro-sync offset for the bill feed & auto-cut (+0.3 = later, -0.3 = earlier) */
const BILL_CUT_OFFSET = 0;

/** Micro-sync offset for the ending reveal (+0.3 = later, -0.3 = earlier) */
const REVEAL_OFFSET = 0;

/** Ending reveal timestamps (seconds) synced to Matilda's final voiceover clip */
const REVEAL_TIMES = {
  emotionLine2: 66.2 + REVEAL_OFFSET, // "...you built it for moments like this."
  logo: 68.9 + REVEAL_OFFSET,         // "Welcome to..." -> New logo mark reveals
  brandName: 70.1 + REVEAL_OFFSET,    // "...Bombay Desk." -> Name reveals inside BombayDeskWelcomeLogo
  tagline1: 71.2 + REVEAL_OFFSET,     // "Your restaurant."
  tagline2: 72.3 + REVEAL_OFFSET,     // "Your desk." + golden underline sweep
  actions: 73.6 + REVEAL_OFFSET,      // Ready pill + Dashboard / POS buttons
} as const;

type WelcomeData = {
  restaurantName?: string;
  branchName?: string;
  city?: string;
  created?: {
    tables?: number;
    menuCategories?: number;
    menuItems?: number;
  };
  tablesCount?: number;
  categoriesCount?: number;
  menuItemCount?: number;
};

type ShiftKey = "dinner" | "lunch" | "fullday";
type ZoomPanel = "none" | "hourly" | "dishes" | "payments";

type CaptionCue = {
  start: number;
  end: number;
  speaker: "story" | "guide";
  tag: string;
  text: string;
};

const CINEMA_EASE = [0.22, 1, 0.36, 1] as const;
const BEAT_S = 60 / 88; // 88 BPM lounge music pulse

const FILM_CUT = {
  initial: { opacity: 0, scale: 0.96, filter: "blur(12px)" },
  animate: {
    opacity: 1,
    scale: 1,
    filter: "blur(0px)",
    transition: { duration: 0.75, ease: CINEMA_EASE },
  },
  exit: {
    opacity: 0,
    scale: 1.04,
    filter: "blur(10px)",
    transition: { duration: 0.4, ease: CINEMA_EASE },
  },
};

const CAPTION_TRACK: CaptionCue[] = [
  // Cue 0: Doors Open
  { start: 0.1, end: 2.5, speaker: "story", tag: "Doors Open", text: "Every unforgettable evening begins..." },
  { start: 2.5, end: 5.2, speaker: "story", tag: "Doors Open", text: "...before the first plate even leaves the kitchen." },

  // Cue 1: 2 Ways to Order
  { start: 5.3, end: 7.4, speaker: "guide", tag: "Table T3", text: "Table three is seated." },
  { start: 7.4, end: 11.4, speaker: "guide", tag: "2 Ways to Order", text: "Two effortless ways to order: your waiter punches it on handheld POS..." },
  { start: 11.4, end: 14.9, speaker: "guide", tag: "Table QR", text: "...or guests scan the table QR right from their phone." },
  { start: 14.9, end: 18.4, speaker: "guide", tag: "KOT #42", text: "Both sync live and fire straight to the line." },

  // Cue 2: Kitchen Pass + Steadicam Serve
  { start: 18.5, end: 21.8, speaker: "story", tag: "Kitchen Pass", text: "Behind the pass, there is no chaos — just rhythm." },
  { start: 21.8, end: 24.7, speaker: "story", tag: "Firing", text: "KOT prints, every dish timed, fired..." },
  { start: 24.7, end: 27.3, speaker: "story", tag: "Order Ready", text: "...and plated in sync." },
  { start: 27.3, end: 29.7, speaker: "guide", tag: "Floor Service", text: "Carried hot across the floor..." },
  { start: 29.7, end: 31.9, speaker: "guide", tag: "Served Hot", text: "...and served right when it matters most." },

  // Cue 3: Counter Billing, Split Pay & Thermal Auto-Cut
  { start: 32.0, end: 34.9, speaker: "guide", tag: "Counter Desk", text: "At the counter — UPI, card, cash..." },
  { start: 34.9, end: 38.0, speaker: "guide", tag: "Split 2 Modes", text: "...or split across two payment modes in a tap." },
  { start: 38.0, end: 40.3 + BILL_CUT_OFFSET, speaker: "guide", tag: "80mm Thermal", text: "Your GST invoice prints..." },
  { start: 40.3 + BILL_CUT_OFFSET, end: 41.95, speaker: "guide", tag: "Auto-Cut", text: "...and auto-cuts in a heartbeat." },

  // Cue 4: Revenue & Interactive Nightly Report
  { start: 42.0, end: 45.2, speaker: "story", tag: "Live Ledger", text: "Watch tonight’s revenue add up live." },
  { start: 45.2, end: 48.6, speaker: "story", tag: "Nightly Report", text: "Every peak hour, top seller, and tax split..." },
  { start: 48.6, end: 51.9, speaker: "story", tag: "Interactive", text: "...interactive, instant, and crystal clear." },

  // Cue 5: Zones, Takeaway, Delivery + Gateway of India Remote Control
  { start: 52.0, end: 56.2, speaker: "guide", tag: "Every Channel", text: "Dining zones, takeaway, delivery — all on one desk." },
  { start: 56.2, end: 59.6, speaker: "guide", tag: "Mumbai · Remote", text: "Even miles away by the Gateway of India..." },
  { start: 59.6, end: 63.1, speaker: "guide", tag: "Staff & Floor", text: "...track your floor, sales, and staff shifts right from your pocket." },

  // Cue 6: Emotional Climax -> Logo -> Name -> Tagline
  { start: 63.2, end: 66.2 + REVEAL_OFFSET, speaker: "story", tag: "Bombay Desk", text: "Because you didn’t build a restaurant to chase paper..." },
  { start: 66.2 + REVEAL_OFFSET, end: 68.9 + REVEAL_OFFSET, speaker: "story", tag: "Bombay Desk", text: "...you built it for moments like this." },
  { start: 68.9 + REVEAL_OFFSET, end: 71.2 + REVEAL_OFFSET, speaker: "story", tag: "Bombay Desk", text: "Welcome to Bombay Desk." },
  { start: 71.2 + REVEAL_OFFSET, end: 73.8 + REVEAL_OFFSET, speaker: "story", tag: "Bombay Desk", text: "Your restaurant. Your desk." },
];

const ORDER_ITEMS = [
  { qty: "2×", name: "Butter Chicken", note: "Less spicy", station: "CURRY" },
  { qty: "4×", name: "Garlic Naan", note: "Extra butter", station: "TANDOOR" },
  { qty: "2×", name: "Fresh Lime Soda", note: "Sweet & salt", station: "BAR" },
];

const POS_ORDER_LINES = [
  { code: "BC01", qty: 2, name: "Butter Chicken", price: 840, modifiers: ["Less Spicy", "Table QR"], station: "CURRY" },
  { code: "GN04", qty: 4, name: "Garlic Naan", price: 320, modifiers: ["Extra Butter", "Table QR"], station: "TANDOOR" },
  { code: "FL02", qty: 2, name: "Fresh Lime Soda", price: 180, modifiers: ["Sweet & Salt", "Waiter POS"], station: "BAR" },
];

const GUEST_QR_MENU = [
  { name: "Butter Chicken", price: 420, tag: "Bestseller", veg: false, addAt: 1.45, qty: 1 },
  { name: "Garlic Naan", price: 80, tag: "Tandoor", veg: true, addAt: 1.9, qty: 2 },
  { name: "Fresh Lime Soda", price: 90, tag: "Chilled", veg: true, addAt: 99, qty: 0 },
] as const;

const WAITER_PUNCH_STEPS = [
  { at: 0.35, category: "Mains", code: "BC01" },
  { at: 1.25, category: "Breads", code: "GN04" },
  { at: 2.15, category: "Drinks", code: "FL02" },
] as const;

const SHIFT_REPORTS: Record<
  ShiftKey,
  {
    label: string;
    revenue: number;
    growth: string;
    gst: string;
    covers: string;
    avgBill: string;
    avgTurn: string;
    hourly: { time: string; amount: number; tables: number; pct: number }[];
    dishes: { name: string; sold: number; rev: string; share: number }[];
    payments: {
      id: "upi" | "cash" | "card";
      label: string;
      pct: number;
      amount: string;
      bills: number;
      barClass: string;
      textClass: string;
    }[];
  }
> = {
  dinner: {
    label: "Dinner",
    revenue: 64200,
    growth: "+18.4%",
    gst: "₹3,210",
    covers: "48",
    avgBill: "₹1,338",
    avgTurn: "18m",
    hourly: [
      { time: "6 PM", amount: 5400, tables: 4, pct: 32 },
      { time: "7 PM", amount: 9800, tables: 7, pct: 56 },
      { time: "8 PM", amount: 16400, tables: 12, pct: 94 },
      { time: "9 PM", amount: 17500, tables: 13, pct: 100 },
      { time: "10 PM", amount: 10200, tables: 8, pct: 60 },
      { time: "11 PM", amount: 4900, tables: 4, pct: 28 },
    ],
    dishes: [
      { name: "Butter Chicken", sold: 24, rev: "₹10,080", share: 88 },
      { name: "Paneer Tikka", sold: 19, rev: "₹6,460", share: 64 },
      { name: "Garlic Naan", sold: 52, rev: "₹4,160", share: 48 },
    ],
    payments: [
      { id: "upi", label: "UPI", pct: 68, amount: "₹43,656", bills: 31, barClass: "bg-[var(--ok)]", textClass: "text-[var(--ok)]" },
      { id: "cash", label: "Cash", pct: 22, amount: "₹14,124", bills: 11, barClass: "bg-[var(--accent)]", textClass: "text-[var(--accent)]" },
      { id: "card", label: "Card", pct: 10, amount: "₹6,420", bills: 6, barClass: "bg-[var(--ink-secondary)]", textClass: "text-[var(--ink-secondary)]" },
    ],
  },
  lunch: {
    label: "Lunch",
    revenue: 38450,
    growth: "+12.1%",
    gst: "₹1,922",
    covers: "34",
    avgBill: "₹1,130",
    avgTurn: "22m",
    hourly: [
      { time: "12 PM", amount: 4200, tables: 4, pct: 38 },
      { time: "1 PM", amount: 11200, tables: 10, pct: 100 },
      { time: "2 PM", amount: 10600, tables: 9, pct: 94 },
      { time: "3 PM", amount: 6800, tables: 6, pct: 61 },
      { time: "4 PM", amount: 3450, tables: 3, pct: 31 },
      { time: "5 PM", amount: 2200, tables: 2, pct: 20 },
    ],
    dishes: [
      { name: "Dal Makhani", sold: 18, rev: "₹5,760", share: 82 },
      { name: "Butter Chicken", sold: 14, rev: "₹5,880", share: 84 },
      { name: "Jeera Rice", sold: 26, rev: "₹3,900", share: 55 },
    ],
    payments: [
      { id: "upi", label: "UPI", pct: 72, amount: "₹27,684", bills: 24, barClass: "bg-[var(--ok)]", textClass: "text-[var(--ok)]" },
      { id: "cash", label: "Cash", pct: 18, amount: "₹6,921", bills: 6, barClass: "bg-[var(--accent)]", textClass: "text-[var(--accent)]" },
      { id: "card", label: "Card", pct: 10, amount: "₹3,845", bills: 4, barClass: "bg-[var(--ink-secondary)]", textClass: "text-[var(--ink-secondary)]" },
    ],
  },
  fullday: {
    label: "Full Day",
    revenue: 102650,
    growth: "+16.2%",
    gst: "₹5,132",
    covers: "82",
    avgBill: "₹1,252",
    avgTurn: "19m",
    hourly: [
      { time: "12 PM", amount: 15400, tables: 14, pct: 58 },
      { time: "2 PM", amount: 17400, tables: 15, pct: 66 },
      { time: "4 PM", amount: 5650, tables: 5, pct: 24 },
      { time: "6 PM", amount: 15200, tables: 11, pct: 56 },
      { time: "8 PM", amount: 26800, tables: 21, pct: 100 },
      { time: "10 PM", amount: 22200, tables: 16, pct: 82 },
    ],
    dishes: [
      { name: "Butter Chicken", sold: 38, rev: "₹15,960", share: 96 },
      { name: "Paneer Tikka", sold: 31, rev: "₹10,540", share: 72 },
      { name: "Garlic Naan", sold: 84, rev: "₹6,720", share: 54 },
    ],
    payments: [
      { id: "upi", label: "UPI", pct: 70, amount: "₹71,855", bills: 55, barClass: "bg-[var(--ok)]", textClass: "text-[var(--ok)]" },
      { id: "cash", label: "Cash", pct: 20, amount: "₹20,530", bills: 17, barClass: "bg-[var(--accent)]", textClass: "text-[var(--accent)]" },
      { id: "card", label: "Card", pct: 10, amount: "₹10,265", bills: 10, barClass: "bg-[var(--ink-secondary)]", textClass: "text-[var(--ink-secondary)]" },
    ],
  },
};

const STAFF_SHIFT = [
  { name: "Chef Arjun", role: "Head Kitchen", status: "On Pass", orders: "34 KOTs" },
  { name: "Rohan M.", role: "Floor Captain", status: "Active", orders: "18 Tables" },
  { name: "Priya K.", role: "Counter Desk", status: "Settling", orders: "₹64.2k" },
];

const BOKEH_LIGHTS = [
  { x: "12%", y: "26%", size: 90, opacity: 0.14, dur: 7.2, delay: 0 },
  { x: "84%", y: "22%", size: 110, opacity: 0.12, dur: 8.5, delay: 1.1 },
  { x: "20%", y: "74%", size: 70, opacity: 0.1, dur: 6.4, delay: 0.5 },
  { x: "78%", y: "70%", size: 130, opacity: 0.11, dur: 9.0, delay: 1.8 },
  { x: "50%", y: "18%", size: 60, opacity: 0.13, dur: 6.8, delay: 0.8 },
  { x: "90%", y: "52%", size: 80, opacity: 0.09, dur: 7.6, delay: 2.2 },
];

const CURVED_STEAM_PATHS = [
  "M 180 600 Q 150 480 190 360 T 165 120",
  "M 420 600 Q 455 460 410 330 T 440 90",
  "M 680 600 Q 645 470 695 340 T 665 110",
  "M 860 600 Q 890 490 850 370 T 880 140",
];

const LOGO_SPARKS = [
  { angle: -155, dist: 120, size: 4, delay: 0.25 },
  { angle: -120, dist: 145, size: 3, delay: 0.3 },
  { angle: -70, dist: 135, size: 5, delay: 0.22 },
  { angle: -30, dist: 150, size: 3, delay: 0.32 },
  { angle: 18, dist: 130, size: 4, delay: 0.28 },
  { angle: 65, dist: 140, size: 3, delay: 0.34 },
  { angle: 125, dist: 132, size: 4, delay: 0.26 },
  { angle: 162, dist: 125, size: 3, delay: 0.36 },
];

const OPENING_TABLES = [
  { label: "T1", at: 0.65 },
  { label: "T2", at: 0.98 },
  { label: "T3", at: 1.32 },
  { label: "T4", at: 1.66 },
] as const;

function getCueFromTime(t: number): number {
  if (t < CUE_TIMES.order) return 0;
  if (t < CUE_TIMES.kitchen) return 1;
  if (t < CUE_TIMES.billing) return 2;
  if (t < CUE_TIMES.report) return 3;
  if (t < CUE_TIMES.remote) return 4;
  if (t < CUE_TIMES.finale) return 5;
  return 6;
}

/* -------------------------------------------------------------------------- */
/* Web Audio Restaurant Foley & Ambience Engine                                */
/* -------------------------------------------------------------------------- */

type SoundType =
  | "tap"
  | "bell"
  | "pay"
  | "print-step"
  | "cut"
  | "footstep"
  | "clink"
  | "sizzle"
  | "money-tick"
  | "register-ding"
  | "reveal-swell";

class CinemaSoundEngine {
  private ctx: AudioContext | null = null;
  private ambienceNode: AudioBufferSourceNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceClinkTimer: ReturnType<typeof setInterval> | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock() {
    this.ensureContext();
  }

  public startAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || this.ambienceNode) return;
    try {
      const length = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.015) * 0.6;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 420;
      filter.Q.value = 0.65;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.018, ctx.currentTime + 1.2);

      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start();

      this.ambienceNode = source;
      this.ambienceGain = gain;
      this.ambienceClinkTimer = setInterval(() => {
        if (this.enabled && Math.random() > 0.45) this.play("clink", 0.22);
      }, 2900);
    } catch {
      /* ignore */
    }
  }

  public stopAmbience() {
    if (this.ambienceClinkTimer) {
      clearInterval(this.ambienceClinkTimer);
      this.ambienceClinkTimer = null;
    }
    if (this.ambienceGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.ambienceGain.gain.cancelScheduledValues(now);
        this.ambienceGain.gain.setValueAtTime(this.ambienceGain.gain.value, now);
        this.ambienceGain.gain.linearRampToValueAtTime(0.0001, now + 0.5);
      } catch {
        /* ignore */
      }
    }
    const node = this.ambienceNode;
    this.ambienceNode = null;
    this.ambienceGain = null;
    if (node) {
      setTimeout(() => {
        try {
          node.stop();
          node.disconnect();
        } catch {
          /* ignore */
        }
      }, 550);
    }
  }

  public play(type: SoundType, volumeScale = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === "tap") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.05);
      gain.gain.setValueAtTime(0.065 * volumeScale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
      return;
    }

    if (type === "reveal-swell") {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const start = now + i * 0.05;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.032 * volumeScale, start + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.0005, start + 1.35);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.4);
      });
      return;
    }

    if (type === "money-tick") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(1150 + Math.random() * 280, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.028);
      gain.gain.setValueAtTime(0.036 * volumeScale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
      return;
    }

    if (type === "register-ding") {
      [1046.5, 1318.5, 1567.98].forEach((freq, i) => {
        const start = now + i * 0.06;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.08 * volumeScale, start);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.45);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.48);
      });
      return;
    }

    if (type === "footstep") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(135 + Math.random() * 25, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.065);
      gain.gain.setValueAtTime(0.085 * volumeScale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
      return;
    }

    if (type === "clink") {
      const base = 2600 + Math.random() * 700;
      [base, base * 1.47].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime((i === 0 ? 0.035 : 0.015) * volumeScale, now);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
      });
      return;
    }

    if (type === "sizzle") {
      const duration = 1.6;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(3400, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.038 * volumeScale, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start(now);
      return;
    }

    if (type === "bell") {
      [1560, 3120].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime((idx === 0 ? 0.11 : 0.04) * volumeScale, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.9);
      });
      return;
    }

    if (type === "pay") {
      [587.33, 880].forEach((freq, idx) => {
        const start = now + idx * 0.11;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.09 * volumeScale, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.38);
      });
      return;
    }

    if (type === "print-step") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.linearRampToValueAtTime(175, now + 0.09);
      gain.gain.setValueAtTime(0.035 * volumeScale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
      return;
    }

    if (type === "cut") {
      const bufferSize = Math.floor(ctx.sampleRate * 0.15);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.32));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2600, now);
      filter.Q.setValueAtTime(2.0, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16 * volumeScale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start(now);
    }
  }
}

const soundEngine = new CinemaSoundEngine();

/* -------------------------------------------------------------------------- */
/* Rhythm-Synced Live Cinema Caption Bar                                       */
/* -------------------------------------------------------------------------- */

function CinemaCaptionBar({
  audioTime,
  isPaused,
  visible,
}: {
  audioTime: number;
  isPaused: boolean;
  visible: boolean;
}) {
  const activeCue = useMemo(
    () => CAPTION_TRACK.find((c) => audioTime >= c.start && audioTime < c.end) ?? null,
    [audioTime]
  );

  const wordTimeline = useMemo(() => {
    if (!activeCue) return [];
    const words = activeCue.text.split(" ");
    const weights = words.map((w) => Math.max(2, w.replace(/[^a-zA-Z0-9]/g, "").length + 1));
    const total = weights.reduce((a, b) => a + b, 0);
    let acc = 0;
    return words.map((word, idx) => {
      const startRatio = acc / total;
      acc += weights[idx];
      const endRatio = acc / total;
      return { word, startRatio, endRatio };
    });
  }, [activeCue]);

  const progress = activeCue
    ? Math.min(1, Math.max(0, (audioTime - activeCue.start) / (activeCue.end - activeCue.start)))
    : 0;

  const isGuide = activeCue?.speaker === "guide";
  const accentColor = isGuide ? "var(--ok)" : "var(--accent)";

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4 sm:bottom-7 sm:px-8">
      <AnimatePresence mode="wait">
        {visible && activeCue && (
          <motion.div
            key={`${activeCue.start}-${activeCue.text}`}
            initial={{ opacity: 0, y: 14, scale: 0.97, filter: "blur(6px)" }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              filter: "blur(0px)",
              transition: { duration: 0.34, ease: CINEMA_EASE },
            }}
            exit={{
              opacity: 0,
              y: -10,
              scale: 0.98,
              filter: "blur(6px)",
              transition: { duration: 0.22, ease: CINEMA_EASE },
            }}
            className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-strong)]/80 bg-[var(--bg)]/80 px-5 py-3.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:px-6"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-5 shrink-0 items-end gap-[3px]" aria-hidden>
                {[0.45, 1.0, 0.7, 0.85].map((peak, idx) => (
                  <motion.span
                    key={idx}
                    className="w-[3px] rounded-full"
                    style={{ backgroundColor: accentColor }}
                    animate={
                      !isPaused
                        ? { height: ["28%", `${Math.round(peak * 100)}%`, "35%", `${Math.round(peak * 78)}%`, "28%"] }
                        : { height: "28%" }
                    }
                    transition={{
                      duration: BEAT_S * 2,
                      delay: idx * 0.14,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                ))}
              </div>

              <div className="min-w-0 flex-1">
                <span
                  className="mb-1 block font-mono text-[9px] font-bold uppercase tracking-[0.26em]"
                  style={{ color: accentColor }}
                >
                  {activeCue.tag}
                </span>
                <p className="flex flex-wrap gap-x-[0.3em] text-base font-medium leading-snug tracking-tight sm:text-lg">
                  {wordTimeline.map(({ word, startRatio, endRatio }, idx) => {
                    const isSpoken = progress >= endRatio;
                    const isCurrent = progress >= startRatio && progress < endRatio;
                    return (
                      <span
                        key={`${idx}-${word}`}
                        className="inline-block transition-all duration-150"
                        style={{
                          color: isCurrent || isSpoken ? "var(--ink)" : "var(--muted)",
                          opacity: isCurrent ? 1 : isSpoken ? 0.92 : 0.42,
                          transform: isCurrent ? "translateY(-1px)" : "translateY(0px)",
                          textShadow: isCurrent ? `0 0 18px ${accentColor}` : "none",
                        }}
                      >
                        {word}
                      </span>
                    );
                  })}
                </p>
              </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/5">
              <div
                className="h-full transition-[width] duration-75 ease-linear"
                style={{ width: `${progress * 100}%`, backgroundColor: accentColor }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Shared UI Helpers                                                           */
/* -------------------------------------------------------------------------- */

function RevealLine({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <span className="block overflow-hidden pb-2">
      <motion.span
        className="block"
        initial={{ y: "115%", opacity: 0.2 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay, duration: 0.72, ease: CINEMA_EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

function SerratedEdge({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 280 10" preserveAspectRatio="none" className={`block h-[8px] w-full ${flip ? "rotate-180" : ""}`} aria-hidden>
      <path
        d="M0 10 L7 0 L14 10 L21 0 L28 10 L35 0 L42 10 L49 0 L56 10 L63 0 L70 10 L77 0 L84 10 L91 0 L98 10 L105 0 L112 10 L119 0 L126 10 L133 0 L140 10 L147 0 L154 10 L161 0 L168 10 L175 0 L182 10 L189 0 L196 10 L203 0 L210 10 L217 0 L224 10 L231 0 L238 10 L245 0 L252 10 L259 0 L266 10 L273 0 L280 10 Z"
        fill="var(--surface)"
      />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* CUE 0 (0:00.0 -> 0:05.3): Animated Two-Beat Evening Opening Sequence        */
/* -------------------------------------------------------------------------- */

function OpeningScene({
  restaurantName,
  branchName,
  city,
  sceneTime,
  isPaused,
}: {
  restaurantName: string;
  branchName: string;
  city?: string;
  sceneTime: number;
  isPaused: boolean;
}) {
  const beat: 0 | 1 = sceneTime < 2.55 ? 0 : 1;
  const passReadyState = sceneTime >= 3.7;

  const playedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (isPaused) return;
    const playOnce = (key: string, sfx: SoundType, vol = 1) => {
      if (!playedRef.current.has(key)) {
        playedRef.current.add(key);
        soundEngine.play(sfx, vol);
      }
    };
    if (sceneTime >= 0.12) playOnce("open-clink", "clink", 0.55);
    if (sceneTime >= 0.65) playOnce("open-t1", "tap", 0.32);
    if (sceneTime >= 1.32) playOnce("open-t3", "tap", 0.4);
    if (beat === 1) playOnce("open-plate", "reveal-swell", 0.5);
  }, [sceneTime, beat, isPaused]);

  return (
    <div className="relative flex min-h-[56dvh] w-full max-w-4xl flex-col items-center justify-center overflow-visible">
      <div aria-hidden className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        <motion.div
          initial={{ x: "0%", opacity: 0.92 }}
          animate={{ x: "-105%", opacity: 0 }}
          transition={{ duration: 1.05, ease: CINEMA_EASE }}
          className="absolute inset-y-0 left-0 w-1/2 border-r border-[var(--accent)]/60 bg-[var(--bg)] shadow-[8px_0_40px_rgba(212,162,76,0.22)]"
        />
        <motion.div
          initial={{ x: "0%", opacity: 0.92 }}
          animate={{ x: "105%", opacity: 0 }}
          transition={{ duration: 1.05, ease: CINEMA_EASE }}
          className="absolute inset-y-0 right-0 w-1/2 border-l border-[var(--accent)]/60 bg-[var(--bg)] shadow-[-8px_0_40px_rgba(212,162,76,0.22)]"
        />
      </div>

      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden">
        <motion.span
          key={`open-bg-${beat}`}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 0.045, scale: 1.04 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: CINEMA_EASE }}
          className="whitespace-nowrap select-none font-black uppercase leading-none tracking-[-0.05em] text-[var(--ink)] text-[14vw]"
        >
          {beat === 0 ? "DOORS OPEN" : "FIRST PLATE"}
        </motion.span>
      </div>

      <AnimatePresence mode="wait">
        {beat === 0 ? (
          <motion.div
            key="open-beat-doors"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1, transition: { duration: 0.7, ease: CINEMA_EASE } }}
            exit={{ opacity: 0, scale: 1.08, filter: "blur(10px)", transition: { duration: 0.3, ease: CINEMA_EASE } }}
            className="relative z-20 flex flex-col items-center text-center"
          >
            <motion.div
              aria-hidden
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 0.22, scale: 1.05 }}
              transition={{ duration: 1.2, ease: CINEMA_EASE }}
              className="pointer-events-none absolute -top-12 h-56 w-80 rounded-full blur-[90px]"
              style={{ background: "var(--accent)" }}
            />

            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.5, ease: CINEMA_EASE }}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-4 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-[var(--accent)] backdrop-blur"
            >
              <motion.span
                className="h-2 w-2 rounded-full bg-[var(--accent)] shadow-[0_0_12px_2px_var(--accent)]"
                animate={isPaused ? { opacity: 1 } : { opacity: [1, 0.35, 1], scale: [1, 1.2, 1] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              />
              <span>Doors Open · Tonight&apos;s Service</span>
            </motion.div>

            <h1 className="mt-6 text-4xl font-semibold leading-[1.06] tracking-[-0.04em] sm:text-6xl lg:text-7xl">
              <RevealLine delay={0.18}>{restaurantName}</RevealLine>
            </h1>

            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.42, duration: 0.85, ease: CINEMA_EASE }}
              className="mt-5 h-[1.5px] w-40 origin-center bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent"
            />

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.52, duration: 0.55 }}
              className="mt-4 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.24em] text-[var(--muted)]"
            >
              <span>{branchName}</span>
              {city && (
                <>
                  <span>·</span>
                  <MapPin size={11} className="text-[var(--accent)]" />
                  <span>{city}</span>
                </>
              )}
            </motion.p>

            <div className="mt-9 flex items-center gap-2.5 sm:gap-3.5">
              {OPENING_TABLES.map((tbl) => {
                const lit = sceneTime >= tbl.at;
                return (
                  <motion.div
                    key={tbl.label}
                    animate={{
                      scale: lit ? 1 : 0.92,
                      opacity: lit ? 1 : 0.32,
                    }}
                    transition={{ type: "spring", stiffness: 320, damping: 20 }}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${lit
                      ? "border-[var(--accent)]/60 bg-[var(--surface)] text-[var(--ink)] shadow-[0_0_24px_-6px_var(--accent)]"
                      : "border-[var(--border)] bg-[var(--surface)]/40 text-[var(--muted)]"
                      }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full transition-colors ${lit ? "bg-[var(--accent)] shadow-[0_0_10px_2px_var(--accent)]" : "bg-[var(--border-strong)]"
                        }`}
                    />
                    <span>{tbl.label}</span>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="open-beat-plate"
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.55, ease: CINEMA_EASE } }}
            exit={{ opacity: 0, scale: 1.12, filter: "blur(10px)", transition: { duration: 0.28, ease: CINEMA_EASE } }}
            className="relative z-20 flex flex-col items-center text-center"
          >
            <div className="flex flex-col items-center">
              <div className="h-2.5 w-60 rounded-full border border-[var(--accent)]/70 bg-[var(--surface-raised)] shadow-[0_0_32px_4px_var(--accent)] sm:w-72" />
              <div
                className="h-20 w-56 blur-2xl sm:w-64"
                style={{
                  background: "linear-gradient(to bottom, var(--accent), transparent)",
                  opacity: 0.25,
                }}
              />
            </div>

            <div className="relative -mt-10 flex flex-col items-center">
              <div className="mb-1 flex items-end gap-5">
                {[0, 1, 2].map((wisp) => (
                  <motion.span
                    key={wisp}
                    className="h-7 w-[2px] rounded-full bg-gradient-to-t from-[var(--accent)]/80 to-transparent blur-[1px]"
                    animate={
                      isPaused
                        ? { y: 0, opacity: 0.3 }
                        : { y: [8, -18], opacity: [0, 0.72, 0] }
                    }
                    transition={{
                      duration: 1.45,
                      delay: wisp * 0.28,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                ))}
              </div>

              <motion.svg
                width="180"
                height="92"
                viewBox="0 0 180 92"
                fill="none"
                initial={{ y: 8 }}
                animate={{ y: [8, 0, 2] }}
                transition={{ duration: 0.85, ease: CINEMA_EASE }}
                style={{ filter: "drop-shadow(0 18px 34px rgba(0,0,0,0.8))" }}
              >
                <circle cx="90" cy="14" r="7" fill="var(--surface-raised)" stroke="var(--accent)" strokeWidth="2" />
                <path
                  d="M 24 72 A 66 56 0 0 1 156 72 Z"
                  fill="url(#clocheGrad)"
                  stroke="var(--accent)"
                  strokeWidth="2"
                />
                <path
                  d="M 48 60 A 46 38 0 0 1 78 30"
                  stroke="white"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  opacity="0.32"
                />
                <rect x="8" y="72" width="164" height="10" rx="5" fill="var(--surface-raised)" stroke="var(--border-strong)" strokeWidth="1.5" />
                <defs>
                  <linearGradient id="clocheGrad" x1="24" y1="16" x2="156" y2="78" gradientUnits="userSpaceOnUse">
                    <stop stopColor="var(--surface-raised)" />
                    <stop offset="0.55" stopColor="var(--surface)" />
                    <stop offset="1" stopColor="#09090b" />
                  </linearGradient>
                </defs>
              </motion.svg>
            </div>

            <motion.div
              key={passReadyState ? "pass-go" : "pass-check"}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className={`mt-6 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.22em] backdrop-blur transition-colors ${passReadyState
                ? "border-[var(--ok)]/60 bg-[var(--status-online-bg)] text-[var(--ok)] shadow-[0_0_24px_-6px_var(--ok)]"
                : "border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)]"
                }`}
            >
              {passReadyState ? <UtensilsCrossed size={12} /> : <Sparkles size={12} />}
              <span>{passReadyState ? "First Order Incoming · Table T3" : "Kitchen Pass Ready · Line Armed"}</span>
            </motion.div>

            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--muted)]">
              {restaurantName} · Service Commencing
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Ending Reveal Logo (ONLY place BombayDeskWelcomeLogo appears on this page)  */
/* -------------------------------------------------------------------------- */

function BrandLogoReveal({
  showMark,
  showName,
  instantReveal,
  isPaused,
}: {
  showMark: boolean;
  showName: boolean;
  instantReveal: boolean;
  isPaused: boolean;
}) {
  return (
    <motion.div
      layout="position"
      transition={{ duration: 0.65, ease: CINEMA_EASE }}
      animate={{ scale: showName ? 1.0 : 1.08, y: 0 }}
      className="relative flex origin-center items-center justify-center overflow-visible px-6 py-2"
    >
      {/* Rotating Ambient Conic Light Rays */}
      {!instantReveal && (
        <motion.div
          aria-hidden
          initial={{ opacity: 0, scale: 0.45, rotate: -25 }}
          animate={{
            opacity: showName ? 0.14 : 0.34,
            scale: 1.15,
            rotate: isPaused ? 0 : 35,
          }}
          transition={{
            opacity: { duration: 1.1, ease: CINEMA_EASE },
            scale: { duration: 1.3, ease: CINEMA_EASE },
            rotate: { duration: 14, ease: "linear" },
          }}
          className="pointer-events-none absolute -z-10 h-64 w-64 rounded-full blur-2xl sm:h-80 sm:w-80"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, var(--accent) 28deg, transparent 62deg, transparent 120deg, var(--accent) 148deg, transparent 184deg, transparent 240deg, var(--accent) 268deg, transparent 304deg)",
          }}
        />
      )}

      {/* Anamorphic Horizontal Flare Line */}
      {!instantReveal && (
        <motion.span
          aria-hidden
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: [0, 1.35, 0.4], opacity: [0, 0.9, 0] }}
          transition={{ duration: 1.05, times: [0, 0.35, 1], ease: CINEMA_EASE }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-[2px] w-72 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent shadow-[0_0_24px_4px_var(--accent)] sm:w-96"
        />
      )}

      {/* Converging Corner Registration Ticks */}
      {!instantReveal && (
        <>
          {[
            { pos: "left-0 top-0 border-l-2 border-t-2 rounded-tl-md", x: -18, y: -14 },
            { pos: "right-0 top-0 border-r-2 border-t-2 rounded-tr-md", x: 18, y: -14 },
            { pos: "left-0 bottom-0 border-l-2 border-b-2 rounded-bl-md", x: -18, y: 14 },
            { pos: "right-0 bottom-0 border-r-2 border-b-2 rounded-br-md", x: 18, y: 14 },
          ].map((b, idx) => (
            <motion.span
              key={idx}
              aria-hidden
              initial={{ x: b.x, y: b.y, opacity: 0, scale: 0.7 }}
              animate={{
                x: [b.x, 0, 0],
                y: [b.y, 0, 0],
                opacity: [0, 0.85, 0],
                scale: [0.7, 1, 1.06],
              }}
              transition={{ duration: 1.15, times: [0, 0.48, 1], ease: CINEMA_EASE }}
              className={`pointer-events-none absolute h-4 w-4 border-[var(--accent)] ${b.pos}`}
            />
          ))}
        </>
      )}

      {/* Floating Spark Motes */}
      {!instantReveal &&
        LOGO_SPARKS.map((s, idx) => {
          const rad = (s.angle * Math.PI) / 180;
          const tx = Math.cos(rad) * s.dist;
          const ty = Math.sin(rad) * s.dist;
          return (
            <motion.span
              key={idx}
              aria-hidden
              initial={{ x: 0, y: 0, opacity: 0, scale: 0 }}
              animate={{ x: tx, y: ty, opacity: [0, 0.95, 0], scale: [0, 1.2, 0] }}
              transition={{ delay: s.delay, duration: 1.15, ease: CINEMA_EASE }}
              className="pointer-events-none absolute left-1/2 top-1/2 rounded-full bg-[var(--accent)] shadow-[0_0_12px_2px_var(--accent)]"
              style={{ width: s.size, height: s.size }}
            />
          );
        })}

      {/* Unclipped Container Letting BombayDeskWelcomeLogo Run Its Own Mark & Name Animation */}
      <div
        className="relative inline-flex min-w-max items-center justify-center overflow-visible"
        style={{ filter: "drop-shadow(0 0 28px rgba(212, 162, 76, 0.36))" }}
      >
        <BombayDeskWelcomeLogo
          layout="stacked"
          size={112}
          showMark={showMark}
          showName={showName}
          showSubtitle={false}
        />
      </div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* Restaurant Atmosphere Backdrop (with Gateway of India Skyline)              */
/* -------------------------------------------------------------------------- */

function RestaurantBackdrop({ cue, isPlayingFilm }: { cue: number; isPlayingFilm: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full opacity-[0.22]"
        animate={{ scale: cue === 0 ? 1.02 : cue === 6 ? 1.06 : 1.0, y: cue === 2 ? -10 : 0 }}
        transition={{ duration: 1.8, ease: CINEMA_EASE }}
        fill="none"
      >
        {[180, 460, 740, 1020].map((cx) => (
          <path
            key={cx}
            d={`M ${cx - 110} 520 L ${cx - 110} 230 A 110 110 0 0 1 ${cx + 110} 230 L ${cx + 110} 520`}
            stroke="var(--border-strong)"
            strokeWidth="1"
            opacity="0.55"
          />
        ))}
        <line x1="0" y1="520" x2="1200" y2="520" stroke="var(--border-strong)" strokeWidth="1" opacity="0.5" />
        {[-520, -260, 0, 260, 520].map((offset) => (
          <line key={offset} x1={600 + offset * 0.45} y1="520" x2={600 + offset * 1.45} y2="720" stroke="var(--border)" strokeWidth="1" opacity="0.45" />
        ))}
        <line x1="0" y1="585" x2="1200" y2="585" stroke="var(--border)" strokeWidth="1" opacity="0.3" />
        <line x1="0" y1="655" x2="1200" y2="655" stroke="var(--border)" strokeWidth="1" opacity="0.22" />
      </motion.svg>

      <div className="absolute inset-0">
        {BOKEH_LIGHTS.map((b, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full blur-2xl"
            style={{
              left: b.x,
              top: b.y,
              width: b.size,
              height: b.size,
              background:
                cue >= 3 && i % 2 === 0
                  ? "radial-gradient(circle, var(--ok) 0%, transparent 70%)"
                  : "radial-gradient(circle, var(--accent) 0%, transparent 70%)",
            }}
            animate={{ opacity: [b.opacity * 0.55, b.opacity * 1.25, b.opacity * 0.6], scale: [0.92, 1.12, 0.95], y: [0, -10, 0] }}
            transition={{ duration: b.dur, delay: b.delay, repeat: Infinity, ease: "easeInOut" }}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        {(cue === 0 || cue === 6) && (
          <motion.div key={`pendants-${cue}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.1 }} className="absolute inset-0">
            <div className="flex justify-around px-10">
              {[0, 1, 2].map((lamp) => (
                <div key={lamp} className="flex flex-col items-center">
                  <div className="h-12 w-[1px] bg-[var(--border-strong)]/60 sm:h-16" />
                  <div className="h-2.5 w-11 rounded-t-full border border-[var(--border-strong)] bg-[var(--surface-raised)]" />
                  <div
                    className="-mt-1 h-[360px] w-[260px] blur-3xl sm:w-[340px]"
                    style={{ background: "radial-gradient(ellipse at top, var(--accent) 0%, transparent 72%)", opacity: lamp === 1 ? 0.18 : 0.08 }}
                  />
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {cue === 2 && (
          <motion.div key="kitchen-env" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9 }} className="absolute inset-0">
            <motion.div
              className="absolute -bottom-24 left-1/2 h-72 w-[780px] -translate-x-1/2 rounded-full blur-[120px]"
              style={{ background: "var(--accent)" }}
              animate={{ opacity: [0.14, 0.22, 0.14] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
            />
            <svg viewBox="0 0 1000 600" className="absolute inset-0 h-full w-full" fill="none">
              {CURVED_STEAM_PATHS.map((d, idx) => (
                <motion.path
                  key={idx}
                  d={d}
                  stroke="var(--accent)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  style={{ filter: "blur(6px)" }}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: [0, 0.65, 1], opacity: [0, 0.22, 0], y: [20, -40] }}
                  transition={{ duration: 4.2 + idx * 0.5, delay: idx * 0.45, repeat: Infinity, ease: "easeInOut" }}
                />
              ))}
            </svg>
          </motion.div>
        )}

        {cue === 5 && (
          <motion.div key="bombay-skyline" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 1.2, ease: CINEMA_EASE }} className="absolute inset-x-0 bottom-0 h-[42vh]">
            <svg viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice" className="h-full w-full opacity-35" fill="none">
              <line x1="0" y1="270" x2="1200" y2="270" stroke="var(--accent)" strokeWidth="1" opacity="0.4" />
              <line x1="180" y1="288" x2="420" y2="288" stroke="var(--accent)" strokeWidth="1" opacity="0.25" />
              <line x1="720" y1="295" x2="1020" y2="295" stroke="var(--accent)" strokeWidth="1" opacity="0.25" />
              <path
                d="M 480 270 L 480 120 L 495 105 L 495 92 L 505 85 L 515 92 L 515 105 L 530 120 L 530 140 L 670 140 L 670 120 L 685 105 L 685 92 L 695 85 L 705 92 L 705 105 L 720 120 L 720 270 L 650 270 L 650 205 A 50 50 0 0 0 550 205 L 550 270 Z"
                fill="var(--surface-raised)"
                stroke="var(--accent)"
                strokeWidth="1.2"
                opacity="0.7"
              />
              <path d="M 800 270 L 800 175 L 860 175 L 860 155 A 35 35 0 0 1 930 155 L 930 175 L 990 175 L 990 270 Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1" opacity="0.55" />
              <path d="M 40 270 Q 220 245 430 270" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="4 10" opacity="0.5" />
            </svg>
          </motion.div>
        )}

        {(cue === 3 || cue === 4) && (
          <motion.div key="counter-env" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.0 }} className="absolute inset-0 flex items-center justify-center">
            <div className="h-[460px] w-[620px] rounded-full blur-[150px]" style={{ background: "var(--ok)", opacity: 0.11 }} />
          </motion.div>
        )}
      </AnimatePresence>

      <div
        className="absolute inset-0 opacity-[0.045] mix-blend-overlay"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: isPlayingFilm
            ? "radial-gradient(ellipse at center, transparent 36%, rgba(0,0,0,0.65) 100%)"
            : "radial-gradient(ellipse at center, transparent 46%, rgba(0,0,0,0.48) 100%)",
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* CUE 1 (0:05.3 -> 0:18.5): Waiter POS Spotlight -> Guest Phone QR -> Sync   */
/* -------------------------------------------------------------------------- */

function TableAndOrderScene({ sceneTime, isPaused }: { sceneTime: number; isPaused: boolean }) {
  const phase: 0 | 1 | 2 = sceneTime < 2.1 ? 0 : sceneTime < 9.6 ? 1 : 2;
  const waiterFocused = phase === 1 && sceneTime < 6.1;
  const qrFocused = phase === 1 && sceneTime >= 6.1;

  const wTime = Math.max(0, sceneTime - 2.1);
  const punchedCount = WAITER_PUNCH_STEPS.filter((step) => wTime >= step.at).length;
  const activeStep = punchedCount > 0 ? WAITER_PUNCH_STEPS[punchedCount - 1] : null;
  const waiterSubmitted = wTime >= 3.05;
  const waiterItemQty = POS_ORDER_LINES.slice(0, punchedCount).reduce((sum, l) => sum + l.qty, 0);
  const waiterSubtotal = POS_ORDER_LINES.slice(0, punchedCount).reduce((sum, l) => sum + l.price, 0);

  const qTime = Math.max(0, sceneTime - 6.1);
  const qrLocked = qTime >= 0.65;
  const qStage: "scan" | "menu" | "placed" =
    qTime < 1.15 ? "scan" : qTime < 2.6 ? "menu" : "placed";
  const guestOrderPressing = qStage === "menu" && qTime >= 2.38;

  const addedGuestItems = GUEST_QR_MENU.filter((m) => qTime >= m.addAt);
  const guestCartCount = addedGuestItems.reduce((sum, m) => sum + m.qty, 0);
  const guestCartTotal = addedGuestItems.reduce((sum, m) => sum + m.price * m.qty, 0);

  const playedSoundsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (isPaused) return;
    const playOnce = (key: string, sfx: SoundType, vol = 1) => {
      if (!playedSoundsRef.current.has(key)) {
        playedSoundsRef.current.add(key);
        soundEngine.play(sfx, vol);
      }
    };

    if (sceneTime >= 0.05) playOnce("t3-seat", "clink", 0.65);
    if (sceneTime >= 2.1) playOnce("focus-waiter", "tap", 0.8);
    if (wTime >= 0.35) playOnce("w-1", "tap", 0.9);
    if (wTime >= 1.25) playOnce("w-2", "tap", 0.9);
    if (wTime >= 2.15) playOnce("w-3", "tap", 0.9);
    if (wTime >= 3.05) playOnce("w-send", "pay", 0.75);

    if (sceneTime >= 6.1) playOnce("focus-qr", "tap", 0.8);
    if (qTime >= 0.65) playOnce("q-lock", "tap", 0.7);
    if (qTime >= 1.45) playOnce("q-add-1", "tap", 0.95);
    if (qTime >= 1.9) playOnce("q-add-2", "tap", 0.95);
    if (qTime >= 2.6) playOnce("q-order", "pay", 0.85);

    if (sceneTime >= 9.6) playOnce("kot-sync", "bell", 0.65);
  }, [sceneTime, wTime, qTime, isPaused]);

  return (
    <div className="flex w-full flex-col items-center [perspective:1200px]">
      <div className="relative flex min-h-[50dvh] w-full items-center justify-center">
        <AnimatePresence mode="wait">
          {phase === 0 && (
            <motion.div
              key="shot-floor-zoom"
              style={{ transformPerspective: 1000 }}
              initial={{ opacity: 0, scale: 0.78, rotateX: 38, rotateZ: -10, y: 24 }}
              animate={{
                opacity: 1,
                scale: 1.06,
                rotateX: 24,
                rotateZ: -3,
                y: 0,
                transition: { duration: 1.05, ease: CINEMA_EASE },
              }}
              exit={{
                opacity: 0,
                scale: 1.25,
                filter: "blur(8px)",
                transition: { duration: 0.28, ease: CINEMA_EASE },
              }}
              className="relative flex flex-col items-center justify-center [transform-style:preserve-3d]"
            >
              <div className="relative flex h-52 w-52 items-center justify-center rounded-3xl border-2 border-[var(--accent)]/80 bg-[var(--surface)] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.75)]">
                {[
                  "-top-5 left-1/2 -translate-x-1/2 h-4 w-16 rounded-t-xl",
                  "-bottom-5 left-1/2 -translate-x-1/2 h-4 w-16 rounded-b-xl",
                  "-left-5 top-1/2 -translate-y-1/2 w-4 h-16 rounded-l-xl",
                  "-right-5 top-1/2 -translate-y-1/2 w-4 h-16 rounded-r-xl",
                ].map((pos, idx) => (
                  <motion.span
                    key={idx}
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 + idx * 0.06, type: "spring", stiffness: 320, damping: 20 }}
                    className={`absolute border border-[var(--accent)]/60 bg-[var(--surface-raised)] shadow-lg ${pos}`}
                  />
                ))}
                {[
                  "top-3.5 left-1/2 -translate-x-1/2",
                  "bottom-3.5 left-1/2 -translate-x-1/2",
                  "left-3.5 top-1/2 -translate-y-1/2",
                  "right-3.5 top-1/2 -translate-y-1/2",
                ].map((pos, idx) => (
                  <span
                    key={idx}
                    className={`absolute h-8 w-8 rounded-full border border-[var(--border-strong)] bg-[var(--surface-raised)] shadow-inner ${pos}`}
                  />
                ))}

                <div className="flex flex-col items-center">
                  <motion.span
                    className="mb-1.5 h-3 w-3 rounded-full bg-[var(--accent)] shadow-[0_0_22px_6px_var(--accent)]"
                    animate={isPaused ? { scale: 1 } : { scale: [1, 1.3, 0.95, 1.2, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                  <span className="font-mono text-lg font-bold tracking-tight text-[var(--ink)]">T3</span>
                  <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--accent)]">
                    4 Covers · Ready
                  </span>
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35, duration: 0.4 }}
                  className="absolute -right-12 -top-6 rounded-full border border-[var(--accent)]/60 bg-[var(--bg)]/90 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[var(--accent)] shadow-xl backdrop-blur"
                >
                  2 Ways to Order
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55, duration: 0.45 }}
                className="mt-10 flex items-center gap-2.5"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/50 bg-[var(--accent-soft)] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
                  <Utensils size={11} /> Waiter POS
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--muted)]">or</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ok)]/50 bg-[var(--status-online-bg)] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--ok)]">
                  <QrCode size={11} /> Table QR
                </span>
              </motion.div>
            </motion.div>
          )}

          {phase === 1 && (
            <motion.div
              key="shot-dual-spotlight"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1, transition: { duration: 0.45, ease: CINEMA_EASE } }}
              exit={{ opacity: 0, scale: 1.06, filter: "blur(8px)", transition: { duration: 0.28 } }}
              className="flex w-full max-w-4xl flex-col items-center gap-3"
            >
              <div className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)]/80 p-1 md:hidden">
                <span
                  className={`rounded-full px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-wider transition-colors ${waiterFocused ? "bg-[var(--accent)] text-[var(--accent-foreground)]" : "text-[var(--muted)]"
                    }`}
                >
                  1 · Waiter POS
                </span>
                <span
                  className={`rounded-full px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-wider transition-colors ${qrFocused ? "bg-[var(--ok)] text-white" : "text-[var(--muted)]"
                    }`}
                >
                  2 · Table QR
                </span>
              </div>

              <div className="grid w-full items-stretch gap-5 md:grid-cols-2">
                <motion.div
                  animate={{
                    scale: waiterFocused ? 1.03 : 0.92,
                    opacity: waiterFocused ? 1 : 0.42,
                    filter: waiterFocused ? "blur(0px)" : "blur(1.2px)",
                  }}
                  transition={{ duration: 0.5, ease: CINEMA_EASE }}
                  className={`${waiterFocused ? "z-20 flex" : "z-10 hidden md:flex"
                    } flex-col justify-between rounded-3xl border-2 bg-[var(--surface)] p-4 shadow-2xl transition-colors sm:p-5 ${waiterFocused
                      ? "border-[var(--accent)] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85),0_0_40px_-12px_var(--accent)]"
                      : "border-[var(--border-strong)]"
                    }`}
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-[var(--accent)] px-2 py-0.5 font-mono text-[10px] font-black text-[var(--accent-foreground)]">
                          1 · WAITER POS
                        </span>
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--ink)]">
                          Rohan · T3
                        </span>
                      </div>
                      <Utensils size={14} className="text-[var(--accent)]" />
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1.5">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] text-[var(--muted)]">
                        <Search size={11} className="text-[var(--accent)]" />
                        <span>
                          {activeStep ? (
                            <>
                              Code: <strong className="text-[var(--ink)]">{activeStep.code}</strong>
                            </>
                          ) : (
                            "Tap code or dish..."
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {["Mains", "Breads", "Drinks"].map((cat) => {
                          const catActive = activeStep?.category === cat && !waiterSubmitted;
                          return (
                            <span
                              key={cat}
                              className={`rounded-md px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase tracking-wider transition-colors ${catActive
                                ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                                : "text-[var(--muted)]"
                                }`}
                            >
                              {cat}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      {POS_ORDER_LINES.map((item, idx) => {
                        const punched = punchedCount > idx;
                        const justTapped = punchedCount === idx + 1 && !waiterSubmitted && waiterFocused;
                        return (
                          <motion.div
                            key={item.code}
                            animate={{
                              scale: justTapped ? 1.02 : 1,
                              opacity: punched ? 1 : 0.45,
                            }}
                            transition={{ duration: 0.25 }}
                            className={`relative flex items-center justify-between overflow-hidden rounded-xl border px-3 py-2 text-xs transition-colors ${justTapped
                              ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                              : punched
                                ? "border-[var(--accent)]/40 bg-[var(--surface-raised)]"
                                : "border-[var(--border)] bg-[var(--surface-raised)]/40"
                              }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold transition-colors ${punched
                                  ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                                  : "border border-[var(--border-strong)] text-[var(--muted)]"
                                  }`}
                              >
                                {punched ? `${item.qty}×` : <Plus size={10} />}
                              </span>
                              <div>
                                <p className="font-medium leading-tight text-[var(--ink)]">{item.name}</p>
                                {punched && (
                                  <p className="mt-0.5 font-mono text-[9px] text-[var(--accent)]">
                                    {item.modifiers[0]} · {item.station}
                                  </p>
                                )}
                              </div>
                            </div>
                            <span className="font-mono text-[10px] font-semibold text-[var(--ink-secondary)]">
                              ₹{item.price}
                            </span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>

                  <motion.div
                    animate={{ scale: waiterSubmitted && wTime < 3.35 ? 0.96 : 1 }}
                    transition={{ duration: 0.15 }}
                    className={`mt-3.5 flex items-center justify-between rounded-xl px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${waiterSubmitted
                      ? "bg-[var(--status-online-bg)] text-[var(--ok)]"
                      : "bg-[var(--accent)] text-[var(--accent-foreground)]"
                      }`}
                  >
                    {waiterSubmitted ? (
                      <>
                        <span className="flex items-center gap-1.5">
                          <Check size={13} strokeWidth={3} /> Order Punched · T3
                        </span>
                        <span>{waiterItemQty} Items</span>
                      </>
                    ) : (
                      <>
                        <span>{waiterItemQty > 0 ? `${waiterItemQty} Items · ₹${waiterSubtotal}` : "Taking Order..."}</span>
                        <span>Send →</span>
                      </>
                    )}
                  </motion.div>
                </motion.div>

                <motion.div
                  animate={{
                    scale: qrFocused ? 1.03 : 0.92,
                    opacity: qrFocused ? 1 : 0.42,
                    filter: qrFocused ? "blur(0px)" : "blur(1.2px)",
                  }}
                  transition={{ duration: 0.5, ease: CINEMA_EASE }}
                  className={`${qrFocused ? "z-20 flex" : "z-10 hidden md:flex"
                    } flex-col justify-between rounded-3xl border-2 bg-[var(--surface)] p-4 shadow-2xl transition-colors sm:p-5 ${qrFocused
                      ? "border-[var(--ok)] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85),0_0_40px_-12px_var(--ok)]"
                      : "border-[var(--border-strong)]"
                    }`}
                >
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-[var(--ok)] px-2 py-0.5 font-mono text-[10px] font-black text-white">
                        2 · TABLE QR
                      </span>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--ink)]">
                        {qrFocused
                          ? qStage === "scan"
                            ? "Scanning QR"
                            : qStage === "menu"
                              ? "Phone Menu"
                              : "Order Sent"
                          : "Guest Phone"}
                      </span>
                    </div>
                    <Smartphone size={14} className="text-[var(--ok)]" />
                  </div>

                  <div className="mx-auto my-3 flex w-full max-w-[260px] flex-col overflow-hidden rounded-[26px] border-[3px] border-[var(--border-strong)] bg-[var(--bg)] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.9)]">
                    <div className="flex items-center justify-center border-b border-[var(--border)]/60 bg-[var(--surface-raised)] py-1.5">
                      <span className="h-1.5 w-10 rounded-full bg-[var(--border-strong)]" />
                    </div>

                    <div className="relative h-[222px] overflow-hidden p-3">
                      <AnimatePresence mode="wait">
                        {qStage === "scan" && (
                          <motion.div
                            key="phone-scan"
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.08, filter: "blur(4px)" }}
                            transition={{ duration: 0.25 }}
                            className="flex h-full flex-col items-center justify-center gap-3"
                          >
                            <div className="relative flex h-28 w-28 flex-col items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-inner">
                              <span className="absolute left-1.5 top-1.5 h-3.5 w-3.5 rounded-tl border-l-2 border-t-2 border-[var(--ok)]" />
                              <span className="absolute right-1.5 top-1.5 h-3.5 w-3.5 rounded-tr border-r-2 border-t-2 border-[var(--ok)]" />
                              <span className="absolute bottom-1.5 left-1.5 h-3.5 w-3.5 rounded-bl border-b-2 border-l-2 border-[var(--ok)]" />
                              <span className="absolute bottom-1.5 right-1.5 h-3.5 w-3.5 rounded-br border-b-2 border-r-2 border-[var(--ok)]" />

                              <QrCode size={64} className="text-[var(--ink)]" />
                              <span className="mt-1 font-mono text-[8px] font-bold uppercase tracking-[0.2em] text-[var(--muted)]">
                                Table T3
                              </span>

                              <motion.div
                                className="absolute inset-x-2 h-[2px] rounded-full bg-[var(--ok)] shadow-[0_0_12px_2px_var(--ok)]"
                                animate={
                                  isPaused || !qrFocused
                                    ? { top: "48%" }
                                    : { top: ["12%", "86%", "12%"] }
                                }
                                transition={{ duration: 1.15, repeat: Infinity, ease: "easeInOut" }}
                              />
                            </div>

                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider transition-colors ${qrLocked
                                ? "bg-[var(--status-online-bg)] text-[var(--ok)]"
                                : "bg-[var(--surface-raised)] text-[var(--muted)]"
                                }`}
                            >
                              {qrLocked ? (
                                <>
                                  <Check size={10} strokeWidth={3} /> Table T3 Detected
                                </>
                              ) : (
                                "Scan QR · Zero App"
                              )}
                            </span>
                          </motion.div>
                        )}

                        {qStage === "menu" && (
                          <motion.div
                            key="phone-menu"
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -12 }}
                            transition={{ duration: 0.25 }}
                            className="flex h-full flex-col justify-between"
                          >
                            <div>
                              <div className="mb-2 flex items-center justify-between border-b border-[var(--border)] pb-1.5">
                                <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[var(--ink)]">
                                  Menu · Table T3
                                </span>
                                <span className="rounded bg-[var(--status-online-bg)] px-1.5 py-0.5 font-mono text-[8px] font-bold text-[var(--ok)]">
                                  LIVE
                                </span>
                              </div>

                              <div className="space-y-1.5">
                                {GUEST_QR_MENU.map((dish) => {
                                  const isAdded = qTime >= dish.addAt;
                                  return (
                                    <div
                                      key={dish.name}
                                      className={`flex items-center justify-between rounded-lg border px-2 py-1.5 transition-colors ${isAdded
                                        ? "border-[var(--ok)]/60 bg-[var(--status-online-bg)]/40"
                                        : "border-[var(--border)] bg-[var(--surface)]"
                                        }`}
                                    >
                                      <div className="flex items-center gap-1.5">
                                        <span
                                          className={`flex h-2.5 w-2.5 shrink-0 items-center justify-center rounded-[2px] border ${dish.veg ? "border-[var(--ok)]" : "border-[var(--accent)]"
                                            }`}
                                        >
                                          <span
                                            className={`h-1.5 w-1.5 rounded-full ${dish.veg ? "bg-[var(--ok)]" : "bg-[var(--accent)]"
                                              }`}
                                          />
                                        </span>
                                        <div>
                                          <p className="text-[10px] font-semibold leading-tight text-[var(--ink)]">
                                            {dish.name}
                                          </p>
                                          <p className="font-mono text-[8px] text-[var(--muted)]">
                                            ₹{dish.price} · {dish.tag}
                                          </p>
                                        </div>
                                      </div>

                                      <motion.span
                                        animate={{ scale: isAdded ? [1, 1.15, 1] : 1 }}
                                        transition={{ duration: 0.25 }}
                                        className={`rounded-md px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase ${isAdded
                                          ? "bg-[var(--ok)] text-white"
                                          : "border border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--ink-secondary)]"
                                          }`}
                                      >
                                        {isAdded ? `${dish.qty}×` : "+ ADD"}
                                      </motion.span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            <motion.div
                              animate={{
                                opacity: guestCartCount > 0 ? 1 : 0.35,
                                scale: guestOrderPressing ? 0.94 : 1,
                              }}
                              transition={{ duration: 0.18 }}
                              className="flex items-center justify-between rounded-xl bg-[var(--ok)] px-2.5 py-1.5 font-mono text-[9px] font-bold text-white shadow-lg"
                            >
                              <span className="flex items-center gap-1">
                                <ShoppingBag size={10} />
                                {guestCartCount > 0 ? `${guestCartCount} items · ₹${guestCartTotal}` : "Tap to add"}
                              </span>
                              <span>Order →</span>
                            </motion.div>
                          </motion.div>
                        )}

                        {qStage === "placed" && (
                          <motion.div
                            key="phone-placed"
                            initial={{ opacity: 0, scale: 0.88 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ type: "spring", stiffness: 360, damping: 22 }}
                            className="flex h-full flex-col items-center justify-center text-center"
                          >
                            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--ok)] bg-[var(--status-online-bg)] text-[var(--ok)] shadow-[0_0_24px_-4px_var(--ok)]">
                              <Check size={24} strokeWidth={3} />
                            </div>
                            <p className="mt-3 text-sm font-bold text-[var(--ink)]">Order Placed!</p>
                            <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-[var(--ok)]">
                              Table T3 · {guestCartCount} Items
                            </p>
                            <p className="mt-1 text-[10px] text-[var(--muted)]">
                              Sent directly to the kitchen line
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  <div
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${qStage === "placed"
                      ? "bg-[var(--status-online-bg)] text-[var(--ok)]"
                      : "bg-[var(--surface-raised)] text-[var(--muted)]"
                      }`}
                  >
                    <span>{qStage === "placed" ? "Self-Order Synced" : "Browse & Self-Order"}</span>
                    {qStage === "placed" ? <Check size={13} strokeWidth={3} /> : <QrCode size={12} />}
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}

          {phase === 2 && (
            <motion.div
              key="shot-kot-fire"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.12, filter: "blur(10px)" }}
              transition={{ duration: 0.45, ease: CINEMA_EASE }}
              className="flex w-full max-w-2xl flex-col items-center text-center"
            >
              <div className="mb-5 flex w-full items-center justify-center gap-3 sm:gap-5">
                <div className="flex items-center gap-2 rounded-2xl border border-[var(--accent)]/60 bg-[var(--accent-soft)] px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
                  <Utensils size={13} />
                  <span>Waiter POS</span>
                  <Check size={12} strokeWidth={3} />
                </div>

                <div className="h-[2px] w-8 overflow-hidden rounded-full bg-[var(--border-strong)] sm:w-14">
                  <motion.div
                    className="h-full w-full bg-[var(--accent)]"
                    initial={{ x: "-100%" }}
                    animate={{ x: "0%" }}
                    transition={{ duration: 0.45, ease: CINEMA_EASE }}
                  />
                </div>

                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-raised)] font-mono text-[9px] font-bold text-[var(--ink)]">
                  SYNC
                </span>

                <div className="h-[2px] w-8 overflow-hidden rounded-full bg-[var(--border-strong)] sm:w-14">
                  <motion.div
                    className="h-full w-full bg-[var(--ok)]"
                    initial={{ x: "100%" }}
                    animate={{ x: "0%" }}
                    transition={{ duration: 0.45, ease: CINEMA_EASE }}
                  />
                </div>

                <div className="flex items-center gap-2 rounded-2xl border border-[var(--ok)]/60 bg-[var(--status-online-bg)] px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--ok)]">
                  <QrCode size={13} />
                  <span>Table QR</span>
                  <Check size={12} strokeWidth={3} />
                </div>
              </div>

              <motion.div
                initial={{ scale: 1.2, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 420, damping: 20 }}
                className="flex items-center gap-2.5 rounded-2xl border-2 border-[var(--accent)] bg-[var(--accent-soft)] px-6 py-3.5 shadow-[0_0_50px_-8px_var(--accent)]"
              >
                <Check size={20} strokeWidth={3} className="text-[var(--accent)]" />
                <span className="font-mono text-sm font-black uppercase tracking-[0.22em] text-[var(--ink)]">
                  KOT #42 Fired · 8 Items
                </span>
              </motion.div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {[
                  { station: "CURRY", items: "2 items" },
                  { station: "TANDOOR", items: "4 items" },
                  { station: "BAR", items: "2 items" },
                ].map((s, idx) => (
                  <motion.div
                    key={s.station}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 + idx * 0.1, duration: 0.35 }}
                    className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 font-mono text-[10px]"
                  >
                    <span className="font-bold tracking-widest text-[var(--accent)]">{s.station}</span>
                    <span className="ml-2 text-[var(--muted)]">{s.items}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* CUE 2 (0:18.5 -> 0:32.0): KOT -> Cook -> Ready -> 3-Beat Steadicam Serve    */
/* -------------------------------------------------------------------------- */

function WaiterServingShot({ serveTime, isPaused }: { serveTime: number; isPaused: boolean }) {
  const beat: 0 | 1 | 2 = serveTime < 1.35 ? 0 : serveTime < 3.2 ? 1 : 2;
  const footstepIdx = serveTime >= 1.55 && serveTime < 3.15 ? Math.floor((serveTime - 1.55) / 0.4) : -1;

  const playedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (isPaused) return;
    if (footstepIdx >= 0 && !playedRef.current.has(`step-${footstepIdx}`)) {
      playedRef.current.add(`step-${footstepIdx}`);
      soundEngine.play("footstep");
    }
    if (beat === 2 && !playedRef.current.has("arrive-clink")) {
      playedRef.current.add("arrive-clink");
      soundEngine.play("clink", 1.0);
    }
  }, [footstepIdx, beat, isPaused]);

  return (
    <div className="relative flex min-h-[54dvh] w-full flex-col items-center justify-center overflow-hidden [perspective:1200px]">
      <AnimatePresence mode="wait">
        {beat === 0 && (
          <motion.div
            key="serve-pickup"
            style={{ transformPerspective: 1000 }}
            initial={{ opacity: 0, scale: 0.9, rotateX: 16, y: 24 }}
            animate={{ opacity: 1, scale: 1.04, rotateX: 8, y: 0, transition: { duration: 0.6, ease: CINEMA_EASE } }}
            exit={{ opacity: 0, x: -90, scale: 1.08, filter: "blur(8px)", transition: { duration: 0.28, ease: CINEMA_EASE } }}
            className="relative flex w-full max-w-xl flex-col items-center"
          >
            <div className="mb-8 flex w-72 flex-col items-center">
              <div className="h-2.5 w-full rounded-full border border-[var(--accent)]/60 bg-[var(--surface-raised)] shadow-[0_0_30px_4px_var(--accent)]" />
              <div className="h-20 w-64 blur-2xl" style={{ background: "linear-gradient(to bottom, var(--accent), transparent)", opacity: 0.22 }} />
            </div>
            <motion.div
              initial={{ y: 12 }}
              animate={{ y: [12, 12, -22] }}
              transition={{ duration: 1.2, times: [0, 0.55, 1], ease: CINEMA_EASE }}
              className="relative z-10 -mt-16 flex flex-col items-center"
            >
              <div className="flex items-end gap-3 px-6">
                {[
                  { label: "Curry", size: "h-12 w-20" },
                  { label: "Tandoor", size: "h-14 w-24" },
                  { label: "Bar", size: "h-11 w-16" },
                ].map((dish, idx) => (
                  <div key={dish.label} className="relative flex flex-col items-center">
                    <motion.span className="mb-1 h-4 w-0.5 rounded-full bg-[var(--accent)]" animate={{ y: [0, -10], opacity: [0, 0.75, 0] }} transition={{ duration: 1.1, repeat: Infinity, delay: idx * 0.25 }} />
                    <span className="h-2 w-2 rounded-full bg-[var(--ink-secondary)]" />
                    <div className={`${dish.size} flex items-end justify-center rounded-t-full border border-[var(--border-strong)] bg-gradient-to-b from-[var(--surface-raised)] to-[var(--surface)] pb-1.5 shadow-xl`}>
                      <span className="font-mono text-[8px] font-bold uppercase tracking-widest text-[var(--muted)]">{dish.label}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="h-3.5 w-80 rounded-b-xl border border-[var(--accent)]/70 bg-[var(--surface-raised)] shadow-[0_25px_50px_-10px_rgba(0,0,0,0.8)] sm:w-96" />
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5, duration: 0.3 }}
                className="mt-4 flex items-center gap-2 rounded-full border border-[var(--ok)]/50 bg-[var(--status-online-bg)] px-4 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--ok)]"
              >
                <UtensilsCrossed size={12} />
                <span>Waiter Rohan · Tray Picked Up</span>
              </motion.div>
            </motion.div>
            <div className="mt-6 h-2 w-full max-w-lg rounded-full bg-gradient-to-r from-transparent via-[var(--border-strong)] to-transparent opacity-60" />
          </motion.div>
        )}

        {beat === 1 && (
          <motion.div
            key="serve-walk"
            style={{ transformPerspective: 1100 }}
            initial={{ opacity: 0, x: 80, rotateY: 10 }}
            animate={{ opacity: 1, x: 0, rotateY: 0, transition: { duration: 0.4, ease: CINEMA_EASE } }}
            exit={{ opacity: 0, scale: 1.22, filter: "blur(10px)", transition: { duration: 0.28, ease: CINEMA_EASE } }}
            className="relative flex h-[340px] w-full items-center justify-center overflow-hidden"
          >
            <motion.div initial={{ x: "22%" }} animate={{ x: "-28%" }} transition={{ duration: 1.75, ease: "linear" }} className="pointer-events-none absolute inset-0 flex items-center justify-around opacity-35">
              {["T1", "T2", "T4", "T5"].map((tbl) => (
                <div key={tbl} className="flex h-24 w-24 flex-col items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)]/50 blur-[1px]">
                  <span className="mb-1 h-2 w-2 rounded-full bg-[var(--accent)] shadow-[0_0_12px_3px_var(--accent)]" />
                  <span className="font-mono text-[10px] text-[var(--muted)]">{tbl}</span>
                </div>
              ))}
            </motion.div>
            <motion.div animate={isPaused ? { y: 0, rotateZ: 0 } : { y: [0, -7, 0, -5, 0], rotateZ: [-1.2, 1.2, -0.8, 1.0, -0.5] }} transition={{ duration: 1.5, ease: "easeInOut" }} className="relative z-10 flex flex-col items-center">
              <div className="mb-3 rounded-full border border-[var(--accent)]/50 bg-[var(--bg)]/85 px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--accent)] backdrop-blur">
                En Route → Table T3
              </div>
              <div className="flex items-end gap-2.5">
                <div className="h-11 w-16 rounded-t-full border border-[var(--border-strong)] bg-[var(--surface-raised)]" />
                <div className="h-14 w-24 rounded-t-full border border-[var(--accent)]/60 bg-[var(--surface-raised)] shadow-[0_0_30px_-8px_var(--accent)]" />
                <div className="h-10 w-14 rounded-t-full border border-[var(--border-strong)] bg-[var(--surface-raised)]" />
              </div>
              <div className="h-3.5 w-72 rounded-b-xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[0_30px_60px_-10px_rgba(0,0,0,0.85)]" />
            </motion.div>
          </motion.div>
        )}

        {beat === 2 && (
          <motion.div
            key="serve-arrive"
            style={{ transformPerspective: 1000 }}
            initial={{ opacity: 0, scale: 0.86, rotateX: 20 }}
            animate={{ opacity: 1, scale: 1, rotateX: 0, transition: { duration: 0.55, ease: CINEMA_EASE } }}
            exit={{ opacity: 0, scale: 1.08, filter: "blur(8px)", transition: { duration: 0.25 } }}
            className="relative flex flex-col items-center text-center"
          >
            <div className="relative flex h-40 w-64 flex-col items-center justify-end">
              <motion.div initial={{ y: 0, opacity: 1, rotate: 0 }} animate={{ y: -64, opacity: 0.18, rotate: -6 }} transition={{ delay: 0.35, duration: 0.75, ease: CINEMA_EASE }} className="absolute bottom-7 z-20 flex flex-col items-center">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--ink-secondary)]" />
                <div className="h-20 w-40 rounded-t-full border border-[var(--border-strong)] bg-gradient-to-b from-[var(--surface-raised)] to-[var(--surface)] shadow-2xl" />
              </motion.div>
              <motion.div initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5, duration: 0.45 }} className="z-10 mb-1 flex flex-col items-center">
                <div className="mb-1 flex gap-3">
                  {[0, 1, 2].map((s) => (
                    <motion.span key={s} className="h-5 w-0.5 rounded-full bg-[var(--ok)]" animate={{ y: [0, -14], opacity: [0, 0.85, 0] }} transition={{ duration: 1.2, repeat: Infinity, delay: s * 0.2 }} />
                  ))}
                </div>
                <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[var(--ink)]">Table T3 · 8 Items</span>
              </motion.div>
              <div className="h-4 w-48 rounded-full border-2 border-[var(--ok)] bg-[var(--surface-raised)] shadow-[0_0_40px_-6px_var(--ok)]" />
            </div>
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.7, type: "spring", stiffness: 360, damping: 20 }}
              className="mt-6 flex items-center gap-2.5 rounded-2xl border-2 border-[var(--ok)] bg-[var(--status-online-bg)] px-6 py-2.5 shadow-[0_0_40px_-8px_var(--ok)]"
            >
              <Check size={18} strokeWidth={3.5} className="text-[var(--ok)]" />
              <span className="font-mono text-sm font-black uppercase tracking-[0.24em] text-[var(--ok)]">Served Hot · 04:45</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CookingAndDeliveryScene({ sceneTime, isPaused }: { sceneTime: number; isPaused: boolean }) {
  const shot: 0 | 1 | 2 | 3 = sceneTime < 2.7 ? 0 : sceneTime < 6.1 ? 1 : sceneTime < 8.5 ? 2 : 3;
  const chefGrabbed = sceneTime >= 1.5;
  const cookedCount = sceneTime < 3.5 ? 0 : sceneTime < 4.3 ? 1 : sceneTime < 5.1 ? 2 : 3;

  const prepSecs = Math.round(252 * Math.min(1, Math.max(0, (sceneTime - 2.7) / 2.4)));
  const prepLabel = `${String(Math.floor(prepSecs / 60)).padStart(2, "0")}:${String(prepSecs % 60).padStart(2, "0")}`;

  const playedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (isPaused) return;
    const playOnce = (key: string, sfx: SoundType, vol = 1) => {
      if (!playedRef.current.has(key)) {
        playedRef.current.add(key);
        soundEngine.play(sfx, vol);
      }
    };
    if (shot === 0) playOnce("k-print", "print-step");
    if (chefGrabbed) playOnce("k-grab", "tap");
    if (shot === 1) playOnce("k-sizzle", "sizzle");
    if (cookedCount >= 1) playOnce("k-c1", "tap");
    if (cookedCount >= 2) playOnce("k-c2", "sizzle", 0.65);
    if (cookedCount >= 3) playOnce("k-c3", "tap");
    if (shot === 2) playOnce("k-bell", "bell");
  }, [shot, chefGrabbed, cookedCount, isPaused]);

  return (
    <div className="relative flex w-full flex-col items-center">
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.span
            key={`bg-word-${shot}`}
            initial={{ x: "-10%", opacity: 0, scale: 0.94 }}
            animate={{ x: "0%", opacity: 0.06, scale: 1.04 }}
            exit={{ x: "10%", opacity: 0, scale: 1.12 }}
            transition={{ duration: 0.75, ease: CINEMA_EASE }}
            className="whitespace-nowrap select-none font-black uppercase leading-none tracking-[-0.05em] text-[var(--ink)] text-[14vw]"
          >
            {shot === 0 && "KOT PRINT"}
            {shot === 1 && "FIRING"}
            {shot === 2 && "ORDER UP"}
            {shot === 3 && "SERVING"}
          </motion.span>
        </AnimatePresence>
      </div>

      <div className="relative z-10 flex min-h-[54dvh] w-full items-center justify-center">
        <AnimatePresence mode="wait">
          {shot === 0 && (
            <motion.div
              key="shot-kot-print"
              initial={{ opacity: 0, x: -70 }}
              animate={{ opacity: 1, x: 0, transition: { duration: 0.55, ease: CINEMA_EASE } }}
              exit={{ opacity: 0, x: 70, filter: "blur(8px)", transition: { duration: 0.28 } }}
              className="flex flex-col items-center"
            >
              <div className="z-20 flex w-64 items-center justify-between rounded-t-xl border border-b-0 border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 py-2">
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-[var(--accent)]">KITCHEN KOT PRINTER</span>
                <motion.span className="h-2 w-2 rounded-full bg-[var(--accent)]" animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 0.3, repeat: Infinity }} />
              </div>
              <div className="z-20 h-3 w-64 rounded-b-lg border border-[var(--border-strong)] bg-black/85" />
              <div className="relative -mt-1 w-64 overflow-hidden px-3 pb-4">
                <motion.div
                  initial={{ y: -220 }}
                  animate={chefGrabbed ? { y: -18, scale: 1.05, rotate: -3 } : { y: [-220, -140, -70, 0] }}
                  transition={chefGrabbed ? { type: "spring", stiffness: 320, damping: 20 } : { duration: 1.15, ease: "easeOut" }}
                  className="rounded-b-xl border border-t-0 border-[var(--accent)]/60 bg-[var(--surface)] p-4 font-mono text-[11px] shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-dashed border-[var(--border-strong)] pb-2">
                    <span className="font-bold text-[var(--accent)]">KOT #42</span>
                    <span className="text-[10px] text-[var(--muted)]">TBL T3 · 4 COV</span>
                  </div>
                  <div className="mt-2.5 space-y-1.5 text-[var(--ink)]">
                    {ORDER_ITEMS.map((item) => (
                      <div key={item.name} className="flex justify-between">
                        <span>{item.qty} {item.name}</span>
                        <span className="text-[9px] text-[var(--muted)]">{item.station}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </div>
              <AnimatePresence>
                {chefGrabbed && (
                  <motion.div initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="mt-2 flex items-center gap-2 rounded-full border border-[var(--accent)]/50 bg-[var(--accent-soft)] px-4 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
                    <ChefHat size={14} />
                    <span>Chef Picked Up KOT #42</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {shot === 1 && (
            <motion.div
              key="shot-cooking-time"
              initial={{ opacity: 0, scale: 0.9, x: -50 }}
              animate={{ opacity: 1, scale: 1, x: 0, transition: { duration: 0.5, ease: CINEMA_EASE } }}
              exit={{ opacity: 0, scale: 1.12, filter: "blur(8px)", transition: { duration: 0.28 } }}
              className="flex w-full max-w-md flex-col items-center"
            >
              <div className="relative z-10 h-3 w-full rounded-full border border-[var(--border-strong)] bg-[var(--surface-raised)] shadow-md" />
              <div className="-mt-1 w-[92%] rounded-b-2xl border border-t-0 border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-dashed border-[var(--border-strong)] pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                      <ChefHat size={18} />
                    </div>
                    <div>
                      <p className="font-mono text-xs font-bold text-[var(--ink)]">PREPARING · #42</p>
                      <p className="font-mono text-[10px] text-[var(--muted)]">Chef Arjun · Pass 1</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent)]">
                    <Flame size={12} className="animate-pulse" />
                    <span className="font-mono tabular-nums">{prepLabel}</span>
                  </div>
                </div>
                <div className="mt-4 space-y-2.5">
                  {ORDER_ITEMS.map((item, idx) => {
                    const done = cookedCount > idx;
                    return (
                      <div key={item.name} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3.5 py-2.5 text-xs">
                        <div className="flex items-center gap-2.5">
                          <span className={`flex h-5 w-5 items-center justify-center rounded-full border transition-colors ${done ? "border-[var(--ok)] bg-[var(--ok)] text-white" : "border-[var(--border-strong)] text-transparent"}`}>
                            <Check size={11} strokeWidth={3.5} />
                          </span>
                          <span className={done ? "text-[var(--ink)] line-through opacity-65" : "text-[var(--ink)]"}>
                            {item.qty} {item.name}
                          </span>
                        </div>
                        <span className={`font-mono text-[9px] font-bold uppercase tracking-wider ${done ? "text-[var(--ok)]" : "text-[var(--accent)]"}`}>
                          {done ? "Plated" : "Cooking"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {shot === 2 && (
            <motion.div
              key="shot-mark-ready"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1, transition: { type: "spring", stiffness: 320, damping: 22 } }}
              exit={{ opacity: 0, scale: 1.25, filter: "blur(10px)", transition: { duration: 0.25 } }}
              className="flex flex-col items-center text-center"
            >
              <motion.div animate={{ rotate: [-14, 14, -10, 10, 0] }} transition={{ duration: 0.55 }} className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[var(--ok)] bg-[var(--status-online-bg)] text-[var(--ok)] shadow-[0_0_50px_-5px_var(--ok)]">
                <Bell size={28} />
              </motion.div>
              <motion.h2 initial={{ letterSpacing: "0.02em", scale: 0.9 }} animate={{ letterSpacing: "-0.04em", scale: 1.05 }} transition={{ duration: 0.7, ease: CINEMA_EASE }} className="text-5xl font-black uppercase leading-none text-[var(--ok)] sm:text-7xl lg:text-8xl">
                Order Ready
              </motion.h2>
              <p className="mt-4 font-mono text-xs font-bold uppercase tracking-[0.28em] text-[var(--ink-secondary)]">
                KOT #42 Marked Ready · Waiter Rohan Notified
              </p>
            </motion.div>
          )}

          {shot === 3 && <WaiterServingShot serveTime={Math.max(0, sceneTime - 8.5)} isPaused={isPaused} />}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* CUE 3 (0:32.0 -> 0:42.0): Counter POS -> Split Pay -> Voice-Synced Auto-Cut */
/* -------------------------------------------------------------------------- */

function CounterBillingAndPrintScene({
  restaurantName,
  sceneTime,
  isPaused,
  onPrintingChange,
}: {
  restaurantName: string;
  sceneTime: number;
  isPaused: boolean;
  onPrintingChange: (isPrinting: boolean) => void;
}) {
  const printStart = 6.3 + BILL_CUT_OFFSET;
  const cutAt = 9.15 + BILL_CUT_OFFSET;

  const phase: 0 | 1 | 2 | 3 =
    sceneTime < 4.8 ? 0 : sceneTime < printStart ? 1 : sceneTime < cutAt ? 2 : 3;
  const splitStep: 0 | 1 | 2 = sceneTime < 2.2 ? 0 : sceneTime < 3.5 ? 1 : 2;

  const printProgress =
    phase < 2 ? 0 : phase === 2 ? Math.min(1, Math.max(0, (sceneTime - printStart) / (cutAt - printStart))) : 1;
  const isActivelyPrinting = phase === 2 && !isPaused;
  const printStepIdx =
    phase === 2 && sceneTime < cutAt - 0.35 ? Math.floor((sceneTime - printStart) / 0.36) : -1;

  useEffect(() => {
    onPrintingChange(isActivelyPrinting);
    return () => onPrintingChange(false);
  }, [isActivelyPrinting, onPrintingChange]);

  const playedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (isPaused) return;
    const playOnce = (key: string, sfx: SoundType, vol = 1) => {
      if (!playedRef.current.has(key)) {
        playedRef.current.add(key);
        soundEngine.play(sfx, vol);
      }
    };
    if (splitStep === 1) playOnce("b-s1", "tap");
    if (splitStep === 2) playOnce("b-s2", "pay");
    if (phase === 1) playOnce("b-inv", "tap");
    if (printStepIdx >= 0) playOnce(`b-p-${printStepIdx}`, "print-step");
    if (phase === 3) {
      playOnce("b-cut", "cut");
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try { navigator.vibrate([40, 30, 70]); } catch { /* ignore */ }
      }
    }
  }, [splitStep, phase, printStepIdx, isPaused]);

  return (
    <div className="relative flex w-full flex-col items-center [perspective:1200px]">
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.span
            key={`bill-word-${phase}`}
            initial={{ x: "-10%", opacity: 0, scale: 0.94 }}
            animate={{ x: "0%", opacity: 0.06, scale: 1.04 }}
            exit={{ x: "10%", opacity: 0, scale: 1.12 }}
            transition={{ duration: 0.65, ease: CINEMA_EASE }}
            className="whitespace-nowrap select-none font-black uppercase leading-none tracking-[-0.05em] text-[var(--ink)] text-[14vw]"
          >
            {phase === 0 && "SPLIT PAY"}
            {phase === 1 && "TAX INVOICE"}
            {phase === 2 && "PRINTING"}
            {phase === 3 && "AUTO-CUT"}
          </motion.span>
        </AnimatePresence>
      </div>

      <div className="relative z-10 flex min-h-[56dvh] w-full items-center justify-center">
        <AnimatePresence mode="wait">
          {phase === 0 && (
            <motion.div
              key="bill-counter-pos"
              style={{ transformPerspective: 1100 }}
              initial={{ opacity: 0, scale: 0.88, rotateX: 12, y: 20 }}
              animate={{ opacity: 1, scale: 1, rotateX: 4, y: 0, transition: { duration: 0.65, ease: CINEMA_EASE } }}
              exit={{ opacity: 0, scale: 1.24, filter: "blur(8px)", transition: { duration: 0.3, ease: CINEMA_EASE } }}
              className="flex w-full max-w-lg flex-col items-center"
            >
              <div className="w-full rounded-3xl border-2 border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[0_35px_90px_-15px_rgba(0,0,0,0.8)] sm:p-6">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Monitor size={16} />
                    </span>
                    <div>
                      <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink)]">Counter Desk POS · Table T3</p>
                      <p className="font-mono text-[10px] text-[var(--muted)]">Invoice #BD-1042 · GST 5% Included</p>
                    </div>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${splitStep === 2 ? "bg-[var(--status-online-bg)] text-[var(--ok)]" : "bg-[var(--accent-soft)] text-[var(--accent)]"}`}>
                    {splitStep === 2 ? "Settled" : splitStep === 1 ? "Split 2 Modes" : "Pending"}
                  </span>
                </div>

                <div className="my-4 flex items-baseline justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] px-5 py-3.5">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--muted)]">Payable Total</p>
                    <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">UPI, Card, Cash or Split across 2 modes</p>
                  </div>
                  <p className="font-mono text-3xl font-bold tracking-tight text-[var(--ink)]">₹1,407</p>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: "upi", label: "UPI", icon: Smartphone, active: splitStep >= 1 },
                    { id: "card", label: "Card", icon: CreditCard, active: false },
                    { id: "cash", label: "Cash", icon: Banknote, active: splitStep >= 1 },
                    { id: "split", label: "Split 2×", icon: Split, active: splitStep >= 1 },
                  ].map(({ id, label, icon: Icon, active }) => (
                    <div key={id} className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 font-mono text-[10px] font-bold transition-colors ${active ? "border-[var(--ok)] bg-[var(--status-online-bg)] text-[var(--ok)]" : "border-[var(--border)] bg-[var(--surface-raised)] text-[var(--muted)]"}`}>
                      <Icon size={15} />
                      <span>{label}</span>
                    </div>
                  ))}
                </div>

                <AnimatePresence>
                  {splitStep >= 1 && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-3 grid grid-cols-2 gap-2 overflow-hidden">
                      <div className="flex items-center justify-between rounded-xl border border-[var(--ok)]/40 bg-[var(--surface-raised)] px-3 py-2 font-mono text-[11px]">
                        <span className="text-[var(--muted)]">UPI QR</span>
                        <strong className="text-[var(--ok)]">₹907</strong>
                      </div>
                      <div className="flex items-center justify-between rounded-xl border border-[var(--ok)]/40 bg-[var(--surface-raised)] px-3 py-2 font-mono text-[11px]">
                        <span className="text-[var(--muted)]">Cash</span>
                        <strong className="text-[var(--ok)]">₹500</strong>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <div className="h-5 w-16 bg-[var(--border-strong)]/70" />
              <div className="h-2 w-40 rounded-full bg-[var(--border-strong)]" />
            </motion.div>
          )}

          {phase >= 1 && (
            <motion.div
              key="bill-printer-stage"
              initial={{ opacity: 0, scale: 0.85, y: 28 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.55, ease: CINEMA_EASE } }}
              className="relative flex w-full max-w-[390px] flex-col items-center"
            >
              <AnimatePresence>
                {phase >= 2 && (
                  <motion.div
                    initial={{ opacity: 0, y: -18, scaleX: 0.92 }}
                    animate={{ opacity: 1, y: 0, scaleX: 1 }}
                    transition={{ duration: 0.35, ease: CINEMA_EASE }}
                    className="relative z-30 flex w-full items-center justify-between rounded-xl border border-[var(--accent)]/65 bg-[var(--surface-raised)] px-4 py-2.5 shadow-[0_14px_35px_rgba(0,0,0,0.8)]"
                  >
                    <div className="flex items-center gap-2">
                      {phase === 3 ? (
                        <Scissors size={14} className="text-[var(--ok)]" />
                      ) : (
                        <Printer size={14} className="text-[var(--accent)]" />
                      )}
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--ink)]">
                        {phase === 3 ? "80MM THERMAL · AUTO-CUT!" : "80MM THERMAL · PRINTING..."}
                      </span>
                    </div>
                    <motion.span
                      className={`h-2.5 w-2.5 rounded-full ${phase === 3 ? "bg-[var(--ok)]" : "bg-[var(--accent)]"}`}
                      animate={phase === 3 ? { opacity: 1, scale: [1, 1.35, 1] } : { opacity: [1, 0.25, 1] }}
                      transition={phase === 3 ? { duration: 0.35 } : { duration: 0.24, repeat: Infinity }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="relative z-20 -mt-1 flex w-full flex-col items-center pt-1">
                {phase === 3 && (
                  <motion.div
                    aria-hidden
                    initial={{ scaleX: 0, opacity: 1 }}
                    animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
                    transition={{ duration: 0.42, times: [0, 0.45, 1], ease: CINEMA_EASE }}
                    className="pointer-events-none absolute top-0 left-0 right-0 z-40 h-[3px] origin-left rounded-full bg-white shadow-[0_0_20px_4px_var(--accent)]"
                  />
                )}

                <motion.div
                  animate={
                    phase === 1
                      ? { y: 8, rotate: 0, scale: 1.0 }
                      : phase === 2
                        ? { y: 10 - Math.round(printProgress * 18), rotate: 0, scale: 1.0 }
                        : { y: 34, rotate: -1.6, scale: 0.985 }
                  }
                  transition={
                    phase === 3
                      ? { type: "spring", stiffness: 320, damping: 20 }
                      : { duration: 0.14, ease: "easeOut" }
                  }
                  className="relative mx-auto w-[92%]"
                  style={{ filter: "drop-shadow(0 30px 45px rgba(0,0,0,0.72))" }}
                >
                  <SerratedEdge />
                  <div className="bg-[var(--surface)] px-6 py-5 font-mono text-xs text-[var(--ink)] sm:px-7">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
                      <span>INV #BD-1042</span>
                      <span>TABLE T3</span>
                    </div>
                    <p className="mt-1.5 text-center text-sm font-bold uppercase tracking-[0.22em]">{restaurantName}</p>
                    <p className="mt-0.5 text-center text-[9px] uppercase tracking-widest text-[var(--muted)]">Tax Invoice · GSTIN 27AABCB1234F1Z5</p>

                    <div className="my-4 space-y-2 border-y border-dashed border-[var(--border-strong)] py-3 text-[var(--ink-secondary)]">
                      <div className="flex justify-between"><span>2× Butter Chicken</span><span>840.00</span></div>
                      <div className="flex justify-between"><span>4× Garlic Naan</span><span>320.00</span></div>
                      <div className="flex justify-between"><span>2× Fresh Lime Soda</span><span>180.00</span></div>
                      <div className="mt-2 flex justify-between border-t border-dotted border-[var(--border)] pt-2 text-[10px] text-[var(--muted)]">
                        <span>CGST 2.5% + SGST 2.5%</span>
                        <span>67.00</span>
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-widest text-[var(--muted)]">Grand Total</span>
                      <span className="text-xl font-bold tracking-tight">₹1,407</span>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between rounded-lg border border-[var(--ok)]/50 bg-[var(--status-online-bg)] px-3.5 py-2">
                      <span className="text-[9px] font-black uppercase tracking-[0.16em] text-[var(--ok)]">
                        {phase === 3 ? "Cut & Ready · UPI ₹907 + Cash ₹500" : "Split Paid · UPI ₹907 + Cash ₹500"}
                      </span>
                      <Check size={13} strokeWidth={3.5} className="text-[var(--ok)]" />
                    </div>
                  </div>
                  <SerratedEdge flip />
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* CUE 4 (0:42.0 -> 0:52.0): Money-Counting -> Interactive 3D Zoom Report      */
/* -------------------------------------------------------------------------- */

function NightlyReportScene({
  sceneTime,
  isPaused,
  onUserInteract,
  onContinueFilm,
}: {
  sceneTime: number;
  isPaused: boolean;
  onUserInteract: () => void;
  onContinueFilm: () => void;
}) {
  const [shift, setShift] = useState<ShiftKey>("dinner");
  const [manualZoom, setManualZoom] = useState<ZoomPanel | null>(null);
  const [activeBarIdx, setActiveBarIdx] = useState<number>(3);
  const [activePayId, setActivePayId] = useState<"upi" | "cash" | "card">("upi");
  const [userTouched, setUserTouched] = useState(false);

  const beat: 0 | 1 = sceneTime < 2.95 ? 0 : 1;
  const autoZoom: ZoomPanel =
    sceneTime < 4.3 ? "none" : sceneTime < 6.6 ? "hourly" : sceneTime < 8.7 ? "payments" : "none";
  const zoomPanel = manualZoom ?? autoZoom;

  const countProgress = Math.min(1, Math.max(0, sceneTime / 2.15));
  const easedCount = 1 - Math.pow(1 - countProgress, 2.4);
  const liveCountValue = Math.round(64200 * easedCount);

  const moneyTickIdx = sceneTime >= 0.12 && sceneTime <= 2.1 ? Math.floor((sceneTime - 0.12) / 0.11) : -1;
  const registerDinged = sceneTime >= 2.25;

  const playedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (isPaused) return;
    if (moneyTickIdx >= 0 && !playedRef.current.has(`m-${moneyTickIdx}`)) {
      playedRef.current.add(`m-${moneyTickIdx}`);
      soundEngine.play("money-tick", 0.75);
    }
    if (registerDinged && !playedRef.current.has("m-ding")) {
      playedRef.current.add("m-ding");
      soundEngine.play("register-ding");
    }
  }, [moneyTickIdx, registerDinged, isPaused]);

  const report = SHIFT_REPORTS[shift];
  const activeBar = report.hourly[activeBarIdx] ?? report.hourly[0];
  const activePay = report.payments.find((p) => p.id === activePayId) ?? report.payments[0];

  const markInteracted = () => {
    if (!userTouched) {
      setUserTouched(true);
      onUserInteract();
    }
  };

  const handleSelectShift = (next: ShiftKey) => {
    markInteracted();
    soundEngine.play("tap");
    setShift(next);
    setActiveBarIdx(next === "lunch" ? 1 : next === "fullday" ? 4 : 3);
  };

  const handleToggleZoom = (panel: ZoomPanel) => {
    markInteracted();
    soundEngine.play("tap");
    setManualZoom((prev) => ((prev ?? autoZoom) === panel ? "none" : panel));
  };

  return (
    <div className="relative flex w-full max-w-5xl flex-col items-center [perspective:1200px]">
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden">
        <motion.span
          key={`rpt-bg-${beat}-${zoomPanel}`}
          initial={{ x: "-6%", opacity: 0, scale: 0.96 }}
          animate={{ x: "0%", opacity: 0.055, scale: zoomPanel !== "none" ? 1.08 : 1 }}
          transition={{ duration: 0.8, ease: CINEMA_EASE }}
          className="whitespace-nowrap select-none font-black uppercase leading-none tracking-[-0.05em] text-[var(--ink)] text-[14vw]"
        >
          {beat === 0 ? "REVENUE" : zoomPanel === "hourly" ? "PEAK FLOW" : zoomPanel === "dishes" ? "TOP SELLERS" : zoomPanel === "payments" ? "SETTLEMENTS" : "LIVE REPORT"}
        </motion.span>
      </div>

      <AnimatePresence mode="wait">
        {beat === 0 ? (
          <motion.div
            key="report-countup"
            initial={{ opacity: 0, scale: 0.72 }}
            animate={{ opacity: 1, scale: 1.12, transition: { duration: 2.3, ease: CINEMA_EASE } }}
            exit={{ opacity: 0, scale: 1.38, filter: "blur(12px)", transition: { duration: 0.35, ease: CINEMA_EASE } }}
            className="relative z-10 flex min-h-[50dvh] flex-col items-center justify-center text-center"
          >
            <div aria-hidden className="pointer-events-none absolute h-56 w-96 rounded-full blur-[110px]" style={{ background: "var(--ok)", opacity: 0.16 }} />
            <p className="font-mono text-xs font-bold uppercase tracking-[0.34em] text-[var(--ok)]">Tonight&apos;s Total Collection</p>
            <p className="mt-4 font-mono text-6xl font-black tracking-tight text-[var(--ink)] sm:text-8xl">
              ₹{liveCountValue.toLocaleString("en-IN")}
            </p>
            {sceneTime >= 1.9 && (
              <motion.div initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="mt-5 inline-flex items-center gap-2 rounded-full border border-[var(--ok)]/50 bg-[var(--status-online-bg)] px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-[var(--ok)]">
                <TrendingUp size={14} />
                <span>+18.4% vs Last Night · Zooming Into Report</span>
              </motion.div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="report-full"
            style={{ transformPerspective: 1200 }}
            initial={{ opacity: 0, scale: 1.14, rotateX: 8, y: 20 }}
            animate={{ opacity: 1, scale: 1, rotateX: 0, y: 0, transition: { duration: 0.7, ease: CINEMA_EASE } }}
            className="relative z-10 w-full"
          >
            <div className="w-full rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)]/95 p-5 shadow-[0_35px_90px_-15px_rgba(0,0,0,0.85)] backdrop-blur sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--ok)]" />
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[var(--ok)]">Interactive Live Report · Click Any Card to Zoom</p>
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-3">
                    <motion.p key={`rev-${shift}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="font-mono text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
                      ₹{report.revenue.toLocaleString("en-IN")}
                    </motion.p>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-online-bg)] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[var(--ok)]">
                      <TrendingUp size={12} />
                      {report.growth}
                    </span>
                    <span className="hidden rounded-full border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--muted)] sm:inline">
                      GST <strong className="text-[var(--ink)]">{report.gst}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-raised)] p-1">
                  {(["lunch", "dinner", "fullday"] as ShiftKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectShift(key)}
                      className={`rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-all ${shift === key ? "bg-[var(--accent)] text-[var(--accent-foreground)] shadow" : "text-[var(--muted)] hover:text-[var(--ink)]"}`}
                    >
                      {SHIFT_REPORTS[key].label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-[1.35fr_1fr]">
                <motion.div
                  animate={{ scale: zoomPanel === "hourly" ? 1.035 : zoomPanel === "none" ? 1 : 0.96, opacity: zoomPanel === "none" || zoomPanel === "hourly" ? 1 : 0.5 }}
                  transition={{ type: "spring", stiffness: 300, damping: 24 }}
                  className={`relative rounded-2xl border p-4 transition-colors ${zoomPanel === "hourly" ? "z-20 border-[var(--accent)] bg-[var(--surface-raised)] shadow-[0_0_40px_-12px_var(--accent)]" : "border-[var(--border)] bg-[var(--surface-raised)]"}`}
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Hourly Revenue · Tap Bars</p>
                      <p className="mt-0.5 font-mono text-xs font-bold text-[var(--ink)]">
                        {activeBar.time} — <span className="text-[var(--accent)]">₹{activeBar.amount.toLocaleString("en-IN")}</span>{" "}
                        <span className="text-[10px] font-normal text-[var(--muted)]">({activeBar.tables} tables)</span>
                      </p>
                    </div>
                    <button type="button" onClick={() => handleToggleZoom("hourly")} aria-label="Zoom hourly chart" className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]">
                      {zoomPanel === "hourly" ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                    </button>
                  </div>
                  <div className="flex h-28 items-end gap-2 pt-2">
                    {report.hourly.map((bar, idx) => {
                      const isSelected = idx === activeBarIdx;
                      return (
                        <button
                          key={`${shift}-${bar.time}`}
                          type="button"
                          onMouseEnter={() => { setActiveBarIdx(idx); if (userTouched) soundEngine.play("tap", 0.5); }}
                          onClick={() => { markInteracted(); setActiveBarIdx(idx); soundEngine.play("tap"); }}
                          className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5 focus:outline-none"
                        >
                          <motion.div
                            initial={{ height: "0%" }}
                            animate={{ height: `${bar.pct}%`, scaleX: isSelected ? 1.08 : 1 }}
                            transition={{ delay: 0.08 * idx, duration: 0.65, ease: CINEMA_EASE }}
                            className={`w-full rounded-t-lg transition-colors ${isSelected ? "bg-[var(--accent)] shadow-[0_0_20px_-2px_var(--accent)]" : "bg-[var(--border-strong)]/70 group-hover:bg-[var(--accent)]/60"}`}
                          />
                          <span className={`font-mono text-[9px] uppercase tracking-wider ${isSelected ? "font-bold text-[var(--accent)]" : "text-[var(--muted)]"}`}>{bar.time}</span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>

                <motion.div
                  animate={{ scale: zoomPanel === "dishes" ? 1.035 : zoomPanel === "none" ? 1 : 0.96, opacity: zoomPanel === "none" || zoomPanel === "dishes" ? 1 : 0.5 }}
                  transition={{ type: "spring", stiffness: 300, damping: 24 }}
                  className={`relative flex flex-col justify-between rounded-2xl border p-4 transition-colors ${zoomPanel === "dishes" ? "z-20 border-[var(--accent)] bg-[var(--surface-raised)] shadow-[0_0_40px_-12px_var(--accent)]" : "border-[var(--border)] bg-[var(--surface-raised)]"}`}
                >
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Top Sellers · {report.label}</p>
                    <button type="button" onClick={() => handleToggleZoom("dishes")} aria-label="Zoom top sellers" className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]">
                      {zoomPanel === "dishes" ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                    </button>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {report.dishes.map((dish, idx) => (
                      <motion.div
                        key={`${shift}-${dish.name}`}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.12 * idx, duration: 0.4 }}
                        onClick={() => handleToggleZoom("dishes")}
                        className="cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs transition-colors hover:border-[var(--accent)]/50"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-[var(--ink)]">{dish.name}</span>
                          <span className="font-mono font-bold text-[var(--accent)]">{dish.rev}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--border)]">
                            <motion.div className="h-full rounded-full bg-[var(--accent)]" initial={{ width: "0%" }} animate={{ width: `${dish.share}%` }} transition={{ delay: 0.2 + idx * 0.1, duration: 0.7, ease: CINEMA_EASE }} />
                          </div>
                          <span className="font-mono text-[9px] text-[var(--muted)]">{dish.sold} sold</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-[1.35fr_1fr]">
                <motion.div
                  animate={{ scale: zoomPanel === "payments" ? 1.035 : zoomPanel === "none" ? 1 : 0.96, opacity: zoomPanel === "none" || zoomPanel === "payments" ? 1 : 0.5 }}
                  transition={{ type: "spring", stiffness: 300, damping: 24 }}
                  className={`relative rounded-2xl border p-4 transition-colors ${zoomPanel === "payments" ? "z-20 border-[var(--ok)] bg-[var(--surface-raised)] shadow-[0_0_40px_-12px_var(--ok)]" : "border-[var(--border)] bg-[var(--surface-raised)]"}`}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {report.payments.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => { markInteracted(); setActivePayId(p.id); soundEngine.play("tap"); }}
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-all ${activePayId === p.id ? "scale-105 border-[var(--ok)] bg-[var(--surface)] text-[var(--ink)]" : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"}`}
                        >
                          <span className={p.textClass}>{p.label}</span> {p.pct}%
                        </button>
                      ))}
                    </div>
                    <button type="button" onClick={() => handleToggleZoom("payments")} aria-label="Zoom payment split" className="flex h-6 w-6 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--ok)] hover:text-[var(--ok)]">
                      {zoomPanel === "payments" ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
                    </button>
                  </div>

                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                    {report.payments.map((p, idx) => (
                      <motion.button
                        key={`${shift}-${p.id}`}
                        type="button"
                        onClick={() => { markInteracted(); setActivePayId(p.id); soundEngine.play("tap"); }}
                        className={`h-full transition-opacity ${p.barClass} ${activePayId === p.id ? "opacity-100" : "opacity-55 hover:opacity-85"}`}
                        initial={{ width: "0%" }}
                        animate={{ width: `${p.pct}%` }}
                        transition={{ delay: 0.25 + idx * 0.15, duration: 0.85, ease: CINEMA_EASE }}
                      />
                    ))}
                  </div>

                  <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[var(--muted)]">
                    <span>Selected: <strong className={activePay.textClass}>{activePay.label}</strong> ({activePay.bills} bills)</span>
                    <strong className="text-xs text-[var(--ink)]">{activePay.amount}</strong>
                  </div>
                </motion.div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "Covers", val: report.covers, icon: Users },
                    { label: "Avg Bill", val: report.avgBill, icon: ReceiptText },
                    { label: "Avg Turn", val: report.avgTurn, icon: Clock },
                  ].map(({ label, val, icon: Icon }) => (
                    <motion.div key={`${shift}-${label}`} whileHover={{ scale: 1.05 }} className="flex flex-col justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-2.5 text-center">
                      <Icon size={13} className="mx-auto text-[var(--accent)]" />
                      <p className="mt-1 font-mono text-sm font-bold text-[var(--ink)]">{val}</p>
                      <p className="font-mono text-[8px] uppercase tracking-wider text-[var(--muted)]">{label}</p>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            {isPaused && userTouched && (
              <div className="mt-5 flex justify-center">
                <motion.button
                  type="button"
                  initial={{ opacity: 0, y: 8, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  onClick={() => { soundEngine.play("tap"); onContinueFilm(); }}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)] bg-[var(--accent)] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent-foreground)] shadow-[0_0_30px_-6px_var(--accent)] transition-transform hover:scale-105"
                >
                  <Play size={13} fill="currentColor" />
                  <span>Continue Film</span>
                  <ArrowRight size={14} />
                </motion.button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* CUE 5 (0:52.0 -> 1:03.2): Tactical Delivery Map + Gateway Remote Control    */
/* -------------------------------------------------------------------------- */

const MAP_W = 320;
const MAP_H = 140;

type MapPoint = readonly [number, number];

const DELIVERY_ROUTE: readonly MapPoint[] = [
  [44, 108],
  [123, 108],
  [128, 103],
  [128, 77],
  [133, 72],
  [193, 72],
  [198, 67],
  [198, 39],
  [203, 34],
  [276, 34],
];

const AMBIENT_ROUTE: readonly MapPoint[] = [
  [58, 14],
  [58, 67],
  [63, 72],
  [104, 72],
];

const FULL_ROUTE_POINTS = DELIVERY_ROUTE.map(([x, y]) => `${x},${y}`).join(" ");
const AMBIENT_ROUTE_POINTS = AMBIENT_ROUTE.map(([x, y]) => `${x},${y}`).join(" ");

const CITY_BLOCKS: readonly { x: number; y: number; w: number; h: number; park?: boolean }[] = [
  { x: 8, y: 6, w: 42, h: 20 },
  { x: 66, y: 6, w: 54, h: 20 },
  { x: 136, y: 6, w: 54, h: 20, park: true },
  { x: 206, y: 6, w: 54, h: 20 },
  { x: 276, y: 6, w: 36, h: 20 },
  { x: 8, y: 42, w: 42, h: 22 },
  { x: 66, y: 42, w: 54, h: 22 },
  { x: 136, y: 42, w: 54, h: 22 },
  { x: 206, y: 42, w: 54, h: 22 },
  { x: 276, y: 42, w: 36, h: 22 },
  { x: 8, y: 80, w: 42, h: 20 },
  { x: 66, y: 80, w: 54, h: 20 },
  { x: 136, y: 80, w: 54, h: 20 },
  { x: 206, y: 80, w: 54, h: 20 },
  { x: 276, y: 80, w: 36, h: 20 },
  { x: 8, y: 116, w: 42, h: 18 },
  { x: 66, y: 116, w: 54, h: 18 },
  { x: 136, y: 116, w: 54, h: 18 },
  { x: 206, y: 116, w: 54, h: 18 },
  { x: 276, y: 116, w: 36, h: 18 },
];

function samplePolyline(points: readonly MapPoint[], progress: number) {
  const clamped = Math.min(1, Math.max(0, progress));
  let total = 0;
  const segLens: number[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1][0] - points[i][0];
    const dy = points[i + 1][1] - points[i][1];
    const len = Math.hypot(dx, dy);
    segLens.push(len);
    total += len;
  }

  let target = clamped * total;
  const trail: MapPoint[] = [points[0]];

  for (let i = 0; i < segLens.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const len = segLens[i];
    if (target <= len || i === segLens.length - 1) {
      const ratio = len > 0 ? Math.min(1, target / len) : 1;
      const x = x1 + (x2 - x1) * ratio;
      const y = y1 + (y2 - y1) * ratio;
      const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      trail.push([x, y]);
      return {
        x,
        y,
        angle,
        trailPoints: trail.map(([px, py]) => `${px},${py}`).join(" "),
      };
    }
    target -= len;
    trail.push(points[i + 1]);
  }

  const last = points[points.length - 1];
  return {
    x: last[0],
    y: last[1],
    angle: 0,
    trailPoints: points.map(([px, py]) => `${px},${py}`).join(" "),
  };
}

function DeliveryMiniMap({
  progress,
  arrived,
  isPaused,
  eta,
  distanceKm,
}: {
  progress: number;
  arrived: boolean;
  isPaused: boolean;
  eta: string;
  distanceKm: string;
}) {
  const rider = samplePolyline(DELIVERY_ROUTE, progress);
  const ambientRider = samplePolyline(AMBIENT_ROUTE, Math.min(1, 0.25 + progress * 0.6));
  const pinColor = arrived ? "var(--ok)" : "var(--accent)";

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] shadow-[inset_0_0_24px_rgba(0,0,0,0.45)]">
      <div className="relative aspect-[320/140] w-full overflow-hidden">
        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="absolute inset-0 h-full w-full" aria-hidden>
          {CITY_BLOCKS.map((b, idx) => (
            <rect
              key={idx}
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              rx={3}
              fill={b.park ? "var(--ok)" : "var(--surface)"}
              fillOpacity={b.park ? 0.1 : 0.85}
              stroke={b.park ? "var(--ok)" : "var(--border)"}
              strokeOpacity={b.park ? 0.25 : 0.7}
              strokeWidth={0.6}
            />
          ))}

          <path d="M 142 22 Q 162 11 184 20" stroke="var(--ok)" strokeWidth={0.8} strokeDasharray="2 3" opacity={0.35} fill="none" />

          {[34, 72, 108].map((y) => (
            <line key={`h-${y}`} x1={0} y1={y} x2={MAP_W} y2={y} stroke="var(--border-strong)" strokeWidth={0.6} strokeDasharray="3 4" opacity={0.45} />
          ))}
          {[58, 128, 198, 268].map((x) => (
            <line key={`v-${x}`} x1={x} y1={0} x2={x} y2={MAP_H} stroke="var(--border-strong)" strokeWidth={0.6} strokeDasharray="3 4" opacity={0.45} />
          ))}

          <polyline points={AMBIENT_ROUTE_POINTS} fill="none" stroke="var(--ok)" strokeWidth={1.2} strokeDasharray="2 4" strokeLinecap="round" strokeLinejoin="round" opacity={0.28} />
          <circle cx={ambientRider.x} cy={ambientRider.y} r={3.2} fill="var(--ok)" fillOpacity={0.8} />
          {!isPaused && (
            <motion.circle
              cx={ambientRider.x}
              cy={ambientRider.y}
              r={3.2}
              fill="none"
              stroke="var(--ok)"
              strokeWidth={1}
              animate={{ r: [3.2, 8], opacity: [0.6, 0] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
            />
          )}

          <circle cx={242} cy={108} r={2.8} fill="var(--ink-secondary)" opacity={0.55} />
          {!isPaused && (
            <motion.circle
              cx={242}
              cy={108}
              r={2.8}
              fill="none"
              stroke="var(--ink-secondary)"
              strokeWidth={0.8}
              animate={{ r: [2.8, 7.5], opacity: [0.45, 0] }}
              transition={{ duration: 1.8, delay: 0.4, repeat: Infinity, ease: "easeOut" }}
            />
          )}

          <polyline points={FULL_ROUTE_POINTS} fill="none" stroke="var(--surface-raised)" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
          <polyline points={FULL_ROUTE_POINTS} fill="none" stroke="var(--accent)" strokeWidth={1.8} strokeDasharray="3.5 4.5" strokeLinecap="round" strokeLinejoin="round" opacity={0.42} />

          <polyline points={rider.trailPoints} fill="none" stroke={pinColor} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0.22} />
          <polyline points={rider.trailPoints} fill="none" stroke={pinColor} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />

          <circle cx={44} cy={108} r={6.5} fill="var(--bg)" stroke="var(--ok)" strokeWidth={1.8} />
          <circle cx={44} cy={108} r={2.4} fill="var(--ok)" />
          <rect x={21} y={118} width={46} height={13} rx={3.5} fill="var(--bg)" fillOpacity={0.9} stroke="var(--border-strong)" strokeWidth={0.6} />
          <text x={44} y={127.2} textAnchor="middle" fontSize={7.2} fontWeight={700} letterSpacing="0.08em" fill="var(--ok)" fontFamily="ui-monospace, monospace">
            KITCHEN
          </text>

          {!isPaused && (
            <motion.circle
              cx={276}
              cy={34}
              r={6}
              fill="none"
              stroke={pinColor}
              strokeWidth={1.4}
              animate={arrived ? { r: [6, 17], opacity: [0.9, 0] } : { r: [5.5, 13.5], opacity: [0.65, 0] }}
              transition={{ duration: arrived ? 1.0 : 1.45, repeat: Infinity, ease: "easeOut" }}
            />
          )}
          <circle cx={276} cy={34} r={6.5} fill={pinColor} stroke="var(--bg)" strokeWidth={1.8} />
          <circle cx={276} cy={34} r={2.2} fill="var(--bg)" />
          <rect x={257} y={47} width={38} height={13} rx={3.5} fill="var(--bg)" fillOpacity={0.9} stroke="var(--border-strong)" strokeWidth={0.6} />
          <text x={276} y={56.2} textAnchor="middle" fontSize={7.2} fontWeight={700} letterSpacing="0.08em" fill={arrived ? "var(--ok)" : "var(--ink)"} fontFamily="ui-monospace, monospace">
            {arrived ? "DONE" : "GUEST"}
          </text>
        </svg>

        <div className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg)]/85 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase tracking-wider text-[var(--ink)] backdrop-blur">
          <span className={`h-1.5 w-1.5 rounded-full ${arrived ? "bg-[var(--ok)]" : "animate-pulse bg-[var(--accent)]"}`} />
          <span>{arrived ? "Delivered" : "Live Map"}</span>
        </div>

        <div className="pointer-events-none absolute bottom-2 right-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg)]/85 px-1.5 py-0.5 font-mono text-[8px] font-bold tabular-nums text-[var(--ink-secondary)] backdrop-blur">
          {distanceKm} km
        </div>

        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-100 ease-linear"
          style={{
            left: `${(rider.x / MAP_W) * 100}%`,
            top: `${(rider.y / MAP_H) * 100}%`,
          }}
        >
          {!arrived && (
            <span
              aria-hidden
              className="absolute left-1/2 top-1/2 h-6 w-6 -translate-y-1/2 origin-left rounded-r-full opacity-35"
              style={{
                transform: `translateY(-50%) rotate(${rider.angle}deg)`,
                background: "linear-gradient(to right, var(--accent), transparent)",
                clipPath: "polygon(0% 50%, 100% 0%, 100% 100%)",
              }}
            />
          )}

          <div
            className={`relative flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--bg)] transition-colors ${arrived
              ? "bg-[var(--ok)] text-white shadow-[0_0_16px_var(--ok)]"
              : "bg-[var(--accent)] text-[var(--accent-foreground)] shadow-[0_0_16px_var(--accent)]"
              }`}
          >
            {arrived ? <Check size={11} strokeWidth={3.5} /> : <Bike size={11} />}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--surface-raised)]/90 px-2.5 py-1.5 font-mono text-[9px]">
        <span className="text-[var(--muted)]">
          Rider: <strong className="text-[var(--ink)]">Vikram</strong>
        </span>
        <span className={`font-bold uppercase tracking-wider ${arrived ? "text-[var(--ok)]" : "text-[var(--accent)]"}`}>
          {eta}
        </span>
      </div>
    </div>
  );
}

function ZonesAndRemoteControlScene({
  restaurantName,
  sceneTime,
  isPaused,
}: {
  restaurantName: string;
  sceneTime: number;
  isPaused: boolean;
}) {
  const beat: 0 | 1 = sceneTime < 4.2 ? 0 : 1;

  const activeChannel: "zones" | "takeaway" | "delivery" | "all" =
    sceneTime < 1.25
      ? "zones"
      : sceneTime < 2.25
        ? "takeaway"
        : sceneTime < 3.35
          ? "delivery"
          : "all";

  const activeZoneIdx = sceneTime < 0.42 ? 0 : sceneTime < 0.84 ? 1 : 2;
  const activeZoneName = ["AC Hall", "Rooftop", "Garden"][activeZoneIdx];
  const zoneTablesCount = sceneTime < 0.42 ? 8 : sceneTime < 0.84 ? 10 : 12;

  const takeawayToken = sceneTime < 1.6 ? "#T-18" : sceneTime < 1.95 ? "#T-19" : "#T-20";
  const takeawayReadyCount = sceneTime < 1.65 ? 2 : sceneTime < 2.0 ? 3 : 4;

  const deliveryProgress =
    sceneTime < 2.15
      ? 0.08 + (sceneTime / 2.15) * 0.14
      : Math.min(1, 0.22 + ((sceneTime - 2.15) / 1.8) * 0.78);
  const deliveryArrived = deliveryProgress >= 0.99;
  const deliveryEta =
    deliveryProgress < 0.45
      ? "ETA 14m"
      : deliveryProgress < 0.75
        ? "ETA 9m"
        : deliveryProgress < 0.98
          ? "ETA 4m"
          : "Arrived";
  const deliveryDistanceKm = Math.max(0, (1 - deliveryProgress) * 2.4).toFixed(1);
  const deliveryCount = sceneTime < 2.6 ? 4 : sceneTime < 3.0 ? 5 : 6;

  const remoteTab: "idle" | "floor" | "sales" | "staff" =
    sceneTime < 7.6 ? "idle" : sceneTime < 8.55 ? "floor" : sceneTime < 9.45 ? "sales" : "staff";
  const activeStaffIdx =
    remoteTab === "staff"
      ? sceneTime < 9.95
        ? 0
        : sceneTime < 10.45
          ? 1
          : 2
      : -1;
  const liveRemoteSales = sceneTime < 8.6 ? 64200 : sceneTime < 9.0 ? 64480 : 64920;

  const playedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (isPaused) return;
    const playOnce = (key: string, sfx: SoundType, vol = 1) => {
      if (!playedRef.current.has(key)) {
        playedRef.current.add(key);
        soundEngine.play(sfx, vol);
      }
    };
    if (sceneTime >= 0.05) playOnce("z-zone", "tap", 0.75);
    if (sceneTime >= 1.25) playOnce("z-take", "print-step", 0.8);
    if (sceneTime >= 2.25) playOnce("z-del", "pay", 0.65);
    if (sceneTime >= 3.35) playOnce("z-all", "bell", 0.6);
    if (deliveryArrived) playOnce("z-arrived", "clink", 0.55);
    if (beat === 1) playOnce("z-remote", "tap", 0.8);
    if (remoteTab === "floor") playOnce("z-floor", "tap", 0.6);
    if (remoteTab === "sales") playOnce("z-sales", "money-tick", 0.7);
    if (activeStaffIdx >= 0) playOnce(`z-st-${activeStaffIdx}`, "tap", 0.55);
  }, [sceneTime, deliveryArrived, beat, remoteTab, activeStaffIdx, isPaused]);

  const zonesFocused = activeChannel === "zones" || activeChannel === "all";
  const takeawayFocused = activeChannel === "takeaway" || activeChannel === "all";
  const deliveryFocused = activeChannel === "delivery" || activeChannel === "all";

  return (
    <div className="relative flex w-full max-w-5xl flex-col items-center">
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.span
            key={`remote-word-${beat}`}
            initial={{ x: "-8%", opacity: 0 }}
            animate={{ x: "0%", opacity: 0.055 }}
            exit={{ x: "8%", opacity: 0 }}
            transition={{ duration: 0.75, ease: CINEMA_EASE }}
            className="whitespace-nowrap select-none font-black uppercase leading-none tracking-[-0.05em] text-[var(--ink)] text-[13vw]"
          >
            {beat === 0 ? "EVERY CHANNEL" : "ANYWHERE"}
          </motion.span>
        </AnimatePresence>
      </div>

      <div className="relative z-10 flex min-h-[54dvh] w-full items-center justify-center">
        <AnimatePresence mode="wait">
          {beat === 0 ? (
            <motion.div
              key="beat-zones"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: CINEMA_EASE } }}
              exit={{ opacity: 0, x: -60, filter: "blur(8px)", transition: { duration: 0.28 } }}
              className="flex w-full flex-col items-center gap-4"
            >
              <div className="grid w-full items-stretch gap-4 md:grid-cols-3">
                <motion.div
                  animate={{
                    scale: activeChannel === "zones" ? 1.04 : activeChannel === "all" ? 1 : 0.94,
                    opacity: zonesFocused ? 1 : 0.44,
                  }}
                  transition={{ duration: 0.4, ease: CINEMA_EASE }}
                  className={`${activeChannel === "zones" || activeChannel === "all" ? "flex" : "hidden md:flex"
                    } flex-col justify-between rounded-3xl border-2 bg-[var(--surface)]/95 p-5 shadow-2xl backdrop-blur transition-colors ${zonesFocused
                      ? "border-[var(--accent)] shadow-[0_0_40px_-14px_var(--accent)]"
                      : "border-[var(--border-strong)]"
                    }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                        <MapPin size={18} />
                      </div>
                      <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[var(--accent)]">
                        {activeZoneName}
                      </span>
                    </div>

                    <h3 className="mt-3.5 text-lg font-bold tracking-tight text-[var(--ink)]">Zone Ordering</h3>

                    <div className="mt-2.5 flex gap-1">
                      {["AC Hall", "Rooftop", "Garden"].map((zone, idx) => (
                        <span
                          key={zone}
                          className={`rounded-md px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase transition-colors ${idx === activeZoneIdx
                            ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                            : "bg-[var(--surface-raised)] text-[var(--muted)]"
                            }`}
                        >
                          {zone}
                        </span>
                      ))}
                    </div>

                    <div className="mt-3 grid grid-cols-4 gap-1.5">
                      {["T1", "T2", "T3", "T4"].map((tbl, idx) => {
                        const occupied = activeChannel === "all" || idx <= activeZoneIdx + 1;
                        return (
                          <div
                            key={tbl}
                            className={`flex items-center justify-center gap-1 rounded-lg border py-1 font-mono text-[9px] font-bold transition-colors ${occupied
                              ? "border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--accent)]"
                              : "border-[var(--border)] bg-[var(--surface-raised)] text-[var(--muted)]"
                              }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${occupied ? "bg-[var(--accent)]" : "bg-[var(--border-strong)]"}`} />
                            {tbl}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                    <span>{zoneTablesCount} Active Tables</span>
                    <Check size={12} className={zonesFocused ? "text-[var(--accent)]" : "text-[var(--muted)]"} />
                  </div>
                </motion.div>

                <motion.div
                  animate={{
                    scale: activeChannel === "takeaway" ? 1.04 : activeChannel === "all" ? 1 : 0.94,
                    opacity: takeawayFocused ? 1 : 0.44,
                  }}
                  transition={{ duration: 0.4, ease: CINEMA_EASE }}
                  className={`${activeChannel === "takeaway" || activeChannel === "all" ? "flex" : "hidden md:flex"
                    } flex-col justify-between rounded-3xl border-2 bg-[var(--surface)]/95 p-5 shadow-2xl backdrop-blur transition-colors ${takeawayFocused
                      ? "border-[var(--ok)] shadow-[0_0_40px_-14px_var(--ok)]"
                      : "border-[var(--border-strong)]"
                    }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <motion.div
                        animate={activeChannel === "takeaway" && !isPaused ? { y: [0, -3, 0] } : { y: 0 }}
                        transition={{ duration: 0.55, repeat: Infinity }}
                        className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--status-online-bg)] text-[var(--ok)]"
                      >
                        <ShoppingBag size={18} />
                      </motion.div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-online-bg)] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[var(--ok)]">
                        <Printer size={9} /> Token
                      </span>
                    </div>

                    <h3 className="mt-3.5 text-lg font-bold tracking-tight text-[var(--ink)]">Takeaway Counter</h3>
                    <p className="mt-1 text-xs text-[var(--muted)]">Express pickup &amp; instant token call</p>

                    <div className="mt-3 flex items-center justify-between rounded-xl border border-[var(--ok)]/45 bg-[var(--surface-raised)] px-3 py-2">
                      <div>
                        <p className="font-mono text-[8px] uppercase tracking-widest text-[var(--muted)]">Now Calling</p>
                        <motion.p
                          key={takeawayToken}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="font-mono text-sm font-black text-[var(--ok)]"
                        >
                          {takeawayToken}
                        </motion.p>
                      </div>
                      <span className="rounded-lg bg-[var(--status-online-bg)] px-2 py-1 font-mono text-[9px] font-bold uppercase text-[var(--ok)]">
                        Ready
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                    <span>{takeawayReadyCount} Ready for Pickup</span>
                    <Check size={12} className={takeawayFocused ? "text-[var(--ok)]" : "text-[var(--muted)]"} />
                  </div>
                </motion.div>

                <motion.div
                  animate={{
                    scale: activeChannel === "delivery" ? 1.05 : activeChannel === "all" ? 1 : 0.94,
                    opacity: deliveryFocused ? 1 : 0.44,
                  }}
                  transition={{ duration: 0.4, ease: CINEMA_EASE }}
                  className={`${activeChannel === "delivery" || activeChannel === "all" ? "flex" : "hidden md:flex"
                    } flex-col justify-between rounded-3xl border-2 bg-[var(--surface)]/95 p-5 shadow-2xl backdrop-blur transition-colors ${deliveryFocused
                      ? "border-[var(--accent)] shadow-[0_0_40px_-14px_var(--accent)]"
                      : "border-[var(--border-strong)]"
                    }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                        <Bike size={18} />
                      </div>
                      <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[var(--accent)]">
                        {deliveryArrived ? "Dropped" : "GPS Sync"}
                      </span>
                    </div>

                    <h3 className="mt-3.5 text-lg font-bold tracking-tight text-[var(--ink)]">Direct Delivery</h3>

                    <DeliveryMiniMap
                      progress={deliveryProgress}
                      arrived={deliveryArrived}
                      isPaused={isPaused}
                      eta={deliveryEta}
                      distanceKm={deliveryDistanceKm}
                    />
                  </div>

                  <div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                    <span>{deliveryCount} Out for Delivery</span>
                    <Check size={12} className={deliveryFocused ? "text-[var(--accent)]" : "text-[var(--muted)]"} />
                  </div>
                </motion.div>
              </div>

              <AnimatePresence>
                {activeChannel === "all" && (
                  <motion.div
                    initial={{ opacity: 0, y: 12, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35, ease: CINEMA_EASE }}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/60 bg-[var(--accent-soft)] px-4 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)] shadow-[0_0_30px_-8px_var(--accent)]"
                  >
                    <Check size={12} strokeWidth={3} />
                    <span>All 3 Channels Synced · 22 Live Orders on One Desk</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div
              key="beat-remote-bombay"
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0, transition: { duration: 0.6, ease: CINEMA_EASE } }}
              exit={{ opacity: 0, scale: 1.08, filter: "blur(8px)", transition: { duration: 0.3 } }}
              className="flex w-full max-w-4xl flex-col items-center gap-6 md:flex-row md:justify-between"
            >
              <div className="max-w-md text-center md:text-left">
                <div className="relative inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/50 bg-[var(--accent-soft)] px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--accent)]">
                  {!isPaused && (
                    <motion.span
                      aria-hidden
                      className="absolute inset-0 rounded-full border border-[var(--accent)]"
                      animate={{ scale: [1, 1.28], opacity: [0.6, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                    />
                  )}
                  <MapPin size={12} />
                  <span>Gateway of India · Mumbai</span>
                </div>
                <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.04em] text-[var(--ink)] sm:text-4xl">
                  Out of the restaurant? <span className="text-[var(--accent)]">Still in full control.</span>
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                  Track live sales, active tables, staff shifts, and team performance for{" "}
                  <strong className="text-[var(--ink)]">{restaurantName}</strong> from anywhere in India.
                </p>
              </div>

              <div className="w-full max-w-sm rounded-[28px] border-2 border-[var(--border-strong)] bg-[var(--surface)]/95 p-5 shadow-[0_35px_90px_-15px_rgba(0,0,0,0.85)] backdrop-blur">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <div className="flex items-center gap-2">
                    <UserCheck size={16} className="text-[var(--ok)]" />
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--ink)]">Owner Live · Pocket View</span>
                  </div>
                  <span className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase text-[var(--ok)]">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--ok)]" />
                    Live
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <div
                    className={`rounded-xl border px-2 py-1.5 text-center transition-all ${remoteTab === "floor"
                      ? "scale-105 border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--surface-raised)]"
                      }`}
                  >
                    <p className="font-mono text-[8px] uppercase text-[var(--muted)]">Floor</p>
                    <p className="font-mono text-xs font-bold text-[var(--ink)]">12 Tbl</p>
                  </div>
                  <div
                    className={`rounded-xl border px-2 py-1.5 text-center transition-all ${remoteTab === "sales"
                      ? "scale-105 border-[var(--ok)] bg-[var(--status-online-bg)]"
                      : "border-[var(--border)] bg-[var(--surface-raised)]"
                      }`}
                  >
                    <p className="font-mono text-[8px] uppercase text-[var(--muted)]">Sales</p>
                    <p className="font-mono text-xs font-bold text-[var(--ok)]">₹{liveRemoteSales.toLocaleString("en-IN")}</p>
                  </div>
                  <div
                    className={`rounded-xl border px-2 py-1.5 text-center transition-all ${remoteTab === "staff"
                      ? "scale-105 border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--surface-raised)]"
                      }`}
                  >
                    <p className="font-mono text-[8px] uppercase text-[var(--muted)]">Staff</p>
                    <p className="font-mono text-xs font-bold text-[var(--accent)]">3 On</p>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {STAFF_SHIFT.map((member, idx) => {
                    const highlighted = activeStaffIdx === idx;
                    return (
                      <motion.div
                        key={member.name}
                        animate={{
                          scale: highlighted ? 1.03 : 1,
                          opacity: activeStaffIdx >= 0 && !highlighted ? 0.55 : 1,
                        }}
                        transition={{ duration: 0.25 }}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${highlighted
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                          : "border-[var(--border)] bg-[var(--surface-raised)]"
                          }`}
                      >
                        <div>
                          <p className="font-semibold text-[var(--ink)]">{member.name}</p>
                          <p className="font-mono text-[9px] text-[var(--muted)]">{member.role} · {member.status}</p>
                        </div>
                        <span className="rounded-lg bg-[var(--surface)] px-2 py-1 font-mono text-[10px] font-bold text-[var(--accent)]">{member.orders}</span>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* CUE 6 (1:03.2 -> 1:14.0+): Voice-Synced Ending Reveal                       */
/* Stage 0: Emotional Story -> 1: NEW LOGO MARK -> 2: NAME -> 3: TAGLINE -> 4: CTAs */
/* -------------------------------------------------------------------------- */

function GrandRevealScene({
  restaurantName,
  tablesCount,
  categoriesCount,
  menuItemCount,
  audioTime,
  isPaused,
  instantReveal,
  onEnterDashboard,
}: {
  restaurantName: string;
  tablesCount: number;
  categoriesCount: number;
  menuItemCount: number;
  audioTime: number;
  isPaused: boolean;
  instantReveal: boolean;
  onEnterDashboard: () => void;
}) {
  const showEmotionLine2 = instantReveal || audioTime >= REVEAL_TIMES.emotionLine2;
  const showLogo = instantReveal || audioTime >= REVEAL_TIMES.logo;
  const showBrandName = instantReveal || audioTime >= REVEAL_TIMES.brandName;
  const showTagline1 = instantReveal || audioTime >= REVEAL_TIMES.tagline1;
  const showTagline2 = instantReveal || audioTime >= REVEAL_TIMES.tagline2;
  const showActions = instantReveal || audioTime >= REVEAL_TIMES.actions;

  const swellPlayedRef = useRef(false);
  useEffect(() => {
    if (showLogo && !instantReveal && !isPaused && !swellPlayedRef.current) {
      swellPlayedRef.current = true;
      soundEngine.play("reveal-swell");
    }
  }, [showLogo, instantReveal, isPaused]);

  return (
    <div className="relative flex w-full max-w-4xl flex-col items-center justify-center overflow-visible text-center">
      <AnimatePresence mode="wait">
        {!showLogo ? (
          <motion.div
            key="reveal-emotion"
            initial={{ opacity: 0, scale: 0.94, filter: "blur(10px)" }}
            animate={{
              opacity: 1,
              scale: 1,
              filter: "blur(0px)",
              transition: { duration: 0.85, ease: CINEMA_EASE },
            }}
            exit={{
              opacity: 0,
              y: -20,
              scale: 1.05,
              filter: "blur(10px)",
              transition: { duration: 0.26, ease: CINEMA_EASE },
            }}
            className="flex flex-col items-center px-4"
          >
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: CINEMA_EASE }}
              className="font-mono text-xs uppercase tracking-[0.32em] text-[var(--muted)] sm:text-sm"
            >
              Because you didn&apos;t build a restaurant to chase paper.
            </motion.p>

            <motion.h2
              initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
              animate={
                showEmotionLine2
                  ? { opacity: 1, y: 0, filter: "blur(0px)" }
                  : { opacity: 0, y: 18, filter: "blur(8px)" }
              }
              transition={{ duration: 0.75, ease: CINEMA_EASE }}
              className="mt-5 text-3xl font-semibold leading-tight tracking-[-0.04em] text-[var(--ink)] sm:text-5xl lg:text-6xl"
            >
              You built it for <span className="text-[var(--accent)]">moments like this.</span>
            </motion.h2>
          </motion.div>
        ) : (
          <motion.div
            key="reveal-brand-sequence"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, ease: CINEMA_EASE }}
            className="relative flex w-full flex-col items-center overflow-visible"
          >
            {/* Expanding Golden Aperture Rings Behind Logo */}
            <div aria-hidden className="pointer-events-none absolute top-14 left-1/2 -z-10 -translate-x-1/2">
              <motion.div
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 0.26, scale: 1 }}
                transition={{ duration: 1.3, ease: CINEMA_EASE }}
                className="h-64 w-64 -translate-y-1/2 rounded-full blur-[95px]"
                style={{ background: "var(--accent)" }}
              />
              {[220, 360, 520].map((size, idx) => (
                <motion.div
                  key={size}
                  className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--accent)]/25"
                  style={{ width: size, height: size }}
                  initial={{ scale: 0.35, opacity: 0 }}
                  animate={{ scale: 1, opacity: 0.5 - idx * 0.14 }}
                  transition={{ delay: idx * 0.12, duration: 1.2, ease: CINEMA_EASE }}
                />
              ))}
            </div>

            {/* 1 & 2. NEW WELCOME LOGO (Mark at 68.9s, Name at 70.1s) */}
            <BrandLogoReveal
              showMark={showLogo}
              showName={showBrandName}
              instantReveal={instantReveal}
              isPaused={isPaused}
            />

            {/* Subtle Divider Under Revealed Brand Lockup */}
            {showBrandName && (
              <motion.div
                layout="position"
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ delay: 0.18, duration: 0.6, ease: CINEMA_EASE }}
                className="mt-5 h-[1.5px] w-28 origin-center bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent"
              />
            )}

            {/* 3. TAGLINE REVEAL ("Your restaurant." -> "Your desk.") */}
            {showTagline1 && (
              <motion.h1
                layout="position"
                transition={{ duration: 0.55, ease: CINEMA_EASE }}
                className="mt-7 text-4xl font-semibold leading-[1.04] tracking-[-0.05em] sm:mt-8 sm:text-6xl lg:text-[72px]"
              >
                <RevealLine delay={0}>Your restaurant.</RevealLine>
                {showTagline2 && (
                  <RevealLine delay={0}>
                    <span className="relative inline-block text-[var(--accent)]">
                      Your desk.
                      <motion.span
                        aria-hidden
                        className="absolute -bottom-1 left-0 h-[3px] w-full origin-left rounded-full bg-[var(--accent)]"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ delay: 0.28, duration: 0.65, ease: CINEMA_EASE }}
                      />
                    </span>
                  </RevealLine>
                )}
              </motion.h1>
            )}

            {/* 4. READY SUMMARY & ACTION BUTTONS */}
            {showActions && (
              <motion.div
                layout="position"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: CINEMA_EASE }}
                className="mt-7 flex w-full flex-col items-center"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)]/80 px-4 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--ok)] backdrop-blur">
                  <Sparkles size={12} />
                  <span>{restaurantName} · Ready for Service</span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-[var(--subtle)]">
                  {tablesCount > 0 && <span>{tablesCount} Tables</span>}
                  {categoriesCount > 0 && (<><span>·</span><span>{categoriesCount} Categories</span></>)}
                  {menuItemCount > 0 && (<><span>·</span><span>{menuItemCount} Menu Items</span></>)}
                  <span>·</span>
                  <span className="text-[var(--ok)]">QR Menu, Split Pay &amp; Live Staff Ready</span>
                </div>

                <div className="mt-7 flex w-full max-w-sm flex-col gap-3 sm:flex-row">
                  <Link
                    href="/dashboard"
                    onClick={onEnterDashboard}
                    className="app-button app-button-primary app-button-lg flex-1 justify-center"
                  >
                    <LayoutDashboard size={17} />
                    Enter Dashboard
                    <ArrowRight size={16} />
                  </Link>
                  <Link
                    href="/pos"
                    className="app-button app-button-secondary app-button-lg justify-center"
                  >
                    <Utensils size={15} />
                    Open POS
                  </Link>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main Page (Auto-Starts On Arrival · Pause-Only Control While Playing)       */
/* -------------------------------------------------------------------------- */

export default function WelcomePage() {
  const [data, setData] = useState<WelcomeData>({});
  const [loaded, setLoaded] = useState(false);
  const [started, setStarted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [wasSkipped, setWasSkipped] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [playId, setPlayId] = useState(0);
  const [audioTime, setAudioTime] = useState(0);
  const [isVibrating, setIsVibrating] = useState(false);

  const autoStartedRef = useRef(false);
  const isPausedRef = useRef(false);
  const latestTimeRef = useRef(0);
  const clockOffsetRef = useRef(0);
  const clockStartRef = useRef(0);
  const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fadeStartedRef = useRef(false);
  const voRef = useRef<HTMLAudioElement | null>(null);
  const bgmRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) setData(JSON.parse(raw) as WelcomeData);
    } catch {
      /* ignore */
    } finally {
      setLoaded(true);
    }
  }, []);

  const cue = started ? (wasSkipped ? 6 : getCueFromTime(audioTime)) : 0;
  const filmFinished = started && (wasSkipped || audioTime >= CUE_TIMES.end);
  const isPlayingFilm = started && !filmFinished;

  const clearBgmFade = useCallback(() => {
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }
  }, []);

  const fadeOutBgm = useCallback(() => {
    clearBgmFade();
    const audio = bgmRef.current;
    if (!audio || audio.paused) return;
    fadeIntervalRef.current = setInterval(() => {
      if (audio.volume > 0.015) {
        audio.volume = Math.max(0, audio.volume - 0.012);
      } else {
        audio.pause();
        clearBgmFade();
      }
    }, 180);
  }, [clearBgmFade]);

  const tryPlaySyncedAudio = useCallback((seekToSeconds?: number) => {
    const vo = voRef.current;
    const bgm = bgmRef.current;
    const target = seekToSeconds ?? latestTimeRef.current;

    const attempts: Promise<void>[] = [];

    if (bgm && target < CUE_TIMES.end) {
      if (seekToSeconds !== undefined) {
        if (Number.isFinite(bgm.duration) && bgm.duration > 0) {
          bgm.currentTime = Math.min(target, Math.max(0, bgm.duration - 0.1));
        } else {
          bgm.currentTime = target;
        }
      }
      bgm.volume = BGM_VOLUME;
      bgm.muted = false;
      attempts.push(bgm.play());
    }

    if (vo && target < CUE_TIMES.end) {
      if (seekToSeconds !== undefined) {
        if (Number.isFinite(vo.duration) && vo.duration > 0) {
          vo.currentTime = Math.min(target, Math.max(0, vo.duration - 0.1));
        } else {
          vo.currentTime = target;
        }
      }
      vo.volume = 1.0;
      vo.muted = false;
      attempts.push(vo.play());
    }

    if (attempts.length === 0) return;

    Promise.allSettled(attempts).then((results) => {
      const blocked = results.some((r) => r.status === "rejected");
      setAudioBlocked(blocked);
    });
  }, []);

  const startFreshPlayback = useCallback(() => {
    clearBgmFade();
    fadeStartedRef.current = false;
    soundEngine.unlock();
    soundEngine.enabled = true;
    soundEngine.startAmbience();

    latestTimeRef.current = 0;
    clockOffsetRef.current = 0;
    clockStartRef.current = performance.now();
    setAudioTime(0);
    setWasSkipped(false);
    setIsPaused(false);
    isPausedRef.current = false;
    setIsVibrating(false);
    setStarted(true);

    tryPlaySyncedAudio(0);
  }, [clearBgmFade, tryPlaySyncedAudio]);

  const pausePlayback = useCallback((softenBgm = false) => {
    clockOffsetRef.current = latestTimeRef.current;
    setIsPaused(true);
    isPausedRef.current = true;
    setIsVibrating(false);
    voRef.current?.pause();
    soundEngine.stopAmbience();
    if (bgmRef.current) {
      if (softenBgm) {
        bgmRef.current.volume = BGM_VOLUME * 0.45;
      } else {
        bgmRef.current.pause();
      }
    }
  }, []);

  const resumePlayback = useCallback(() => {
    soundEngine.unlock();
    clockStartRef.current = performance.now();
    setIsPaused(false);
    isPausedRef.current = false;

    const currentCue = getCueFromTime(latestTimeRef.current);
    if (currentCue < 6) soundEngine.startAmbience();

    tryPlaySyncedAudio(latestTimeRef.current);
  }, [tryPlaySyncedAudio]);

  const handleTogglePause = useCallback(() => {
    if (!isPlayingFilm) return;
    if (isPaused) {
      resumePlayback();
    } else {
      pausePlayback(false);
    }
  }, [isPlayingFilm, isPaused, pausePlayback, resumePlayback]);

  const handleUnlockAudio = useCallback(() => {
    soundEngine.unlock();
    if (getCueFromTime(latestTimeRef.current) < 6 && !isPausedRef.current) {
      soundEngine.startAmbience();
    }
    if (!isPausedRef.current && latestTimeRef.current < CUE_TIMES.end) {
      tryPlaySyncedAudio(latestTimeRef.current);
    }
  }, [tryPlaySyncedAudio]);

  const handleSkipToFinale = useCallback(() => {
    clearBgmFade();
    soundEngine.stopAmbience();
    voRef.current?.pause();
    bgmRef.current?.pause();
    setIsVibrating(false);
    setIsPaused(false);
    isPausedRef.current = false;
    setAudioBlocked(false);
    setWasSkipped(true);
    setStarted(true);
    setAudioTime(CUE_TIMES.end);
    latestTimeRef.current = CUE_TIMES.end;
  }, [clearBgmFade]);

  const handleReplayFilm = useCallback(() => {
    setPlayId((p) => p + 1);
    startFreshPlayback();
  }, [startFreshPlayback]);

  // Auto-start immediately when the page finishes loading session data
  useEffect(() => {
    if (!loaded || autoStartedRef.current) return;
    autoStartedRef.current = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      handleSkipToFinale();
      return;
    }
    startFreshPlayback();
  }, [loaded, startFreshPlayback, handleSkipToFinale]);

  // If browser blocked unmuted autoplay on direct visit, unlock cleanly on first tap/key
  useEffect(() => {
    if (!audioBlocked || !isPlayingFilm) return;
    const unlockOnce = () => {
      if (!isPausedRef.current) handleUnlockAudio();
    };
    window.addEventListener("pointerdown", unlockOnce, { once: true });
    window.addEventListener("keydown", unlockOnce, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlockOnce);
      window.removeEventListener("keydown", unlockOnce);
    };
  }, [audioBlocked, isPlayingFilm, handleUnlockAudio]);

  // Spacebar toggles Pause / Resume
  useEffect(() => {
    if (!isPlayingFilm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        handleTogglePause();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPlayingFilm, handleTogglePause]);

  // Clock-locked frame loop (drives film smoothly even if audio autoplay is blocked)
  useEffect(() => {
    if (!started || wasSkipped || isPaused) return;
    let rafId = 0;

    const tick = () => {
      const vo = voRef.current;
      let nextTime: number;
      if (vo && !vo.paused && !vo.ended && vo.readyState >= 2 && vo.currentTime > 0) {
        nextTime = vo.currentTime;
        clockOffsetRef.current = nextTime;
        clockStartRef.current = performance.now();
      } else {
        nextTime = clockOffsetRef.current + (performance.now() - clockStartRef.current) / 1000;
      }

      latestTimeRef.current = nextTime;
      setAudioTime(nextTime);

      if (nextTime < CUE_TIMES.end + 0.5) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [started, wasSkipped, isPaused, playId]);

  useEffect(() => {
    if (!started) return;
    if (cue >= 6) soundEngine.stopAmbience();
    if (audioTime >= REVEAL_TIMES.actions && !fadeStartedRef.current && !wasSkipped) {
      fadeStartedRef.current = true;
      fadeOutBgm();
    }
  }, [started, cue, audioTime, wasSkipped, fadeOutBgm]);

  useEffect(() => {
    return () => {
      soundEngine.stopAmbience();
      clearBgmFade();
      voRef.current?.pause();
      bgmRef.current?.pause();
    };
  }, [clearBgmFade]);

  function clearOnboarding() {
    soundEngine.stopAmbience();
    clearBgmFade();
    voRef.current?.pause();
    bgmRef.current?.pause();
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  if (!loaded) {
    return (
      <main className="flex min-h-dvh w-full items-center justify-center bg-[var(--bg)]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--accent)]" />
      </main>
    );
  }

  const restaurantName = data.restaurantName || "Your Restaurant";
  const branchName = data.branchName || "Main Branch";
  const tablesCount = data.created?.tables ?? data.tablesCount ?? 0;
  const categoriesCount = data.created?.menuCategories ?? data.categoriesCount ?? 0;
  const menuItemCount = data.created?.menuItems ?? data.menuItemCount ?? 0;
  const progressPct = Math.min(100, Math.max(0, (audioTime / CUE_TIMES.end) * 100));

  return (
    <MotionConfig reducedMotion="user">
      <motion.main
        animate={
          isVibrating
            ? { x: [0, -2.5, 2.5, -1.8, 1.8, -1, 1, 0], y: [0, 1.8, -1.8, 1.2, -1.2, 0.8, -0.8, 0] }
            : { x: 0, y: 0 }
        }
        transition={isVibrating ? { duration: 0.24, repeat: Infinity, ease: "linear" } : { duration: 0.15 }}
        className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-[var(--bg)] text-[var(--ink)]"
      >
        <audio ref={voRef} src={VOICEOVER_SRC} preload="auto" />
        <audio ref={bgmRef} src={BGM_SRC} preload="auto" />

        <RestaurantBackdrop cue={cue} isPlayingFilm={isPlayingFilm} />

        {/* Top-Right Control: ONLY Pause/Resume while playing (+ subtle Tap for sound only if browser blocked autoplay) */}
        {started && (
          <div className="fixed right-6 top-5 z-40 flex items-center gap-2 sm:right-10">
            {isPlayingFilm && audioBlocked && (
              <button
                type="button"
                onClick={handleUnlockAudio}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/70 bg-[var(--accent-soft)] px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent)] backdrop-blur-md transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-foreground)]"
              >
                <Volume2 size={12} />
                <span>Tap for sound</span>
              </button>
            )}

            {isPlayingFilm ? (
              <button
                type="button"
                onClick={handleTogglePause}
                aria-label={isPaused ? "Resume film" : "Pause film"}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] backdrop-blur-md transition-all ${isPaused
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)] shadow-[0_0_25px_-6px_var(--accent)]"
                  : "border-[var(--border-strong)] bg-[var(--surface)]/75 text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  }`}
              >
                {isPaused ? <Play size={13} fill="currentColor" /> : <Pause size={13} />}
                <span>{isPaused ? "Resume" : "Pause"}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleReplayFilm}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)]/75 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)] backdrop-blur-md transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <RotateCcw size={12} />
                <span>Replay film</span>
              </button>
            )}
          </div>
        )}

        {/* Full-Screen Cinema Frame */}
        <div className="relative z-20 flex min-h-dvh w-full flex-col items-center justify-center px-6 pb-28 pt-14 sm:px-12">
          <AnimatePresence mode="wait">
            {started && cue === 0 && (
              <motion.div key={`cue-0-${playId}`} {...FILM_CUT} className="flex w-full justify-center">
                <OpeningScene
                  restaurantName={restaurantName}
                  branchName={branchName}
                  city={data.city}
                  sceneTime={Math.max(0, audioTime)}
                  isPaused={isPaused}
                />
              </motion.div>
            )}

            {started && cue === 1 && (
              <motion.div key={`cue-1-${playId}`} {...FILM_CUT} className="flex w-full justify-center">
                <TableAndOrderScene sceneTime={Math.max(0, audioTime - CUE_TIMES.order)} isPaused={isPaused} />
              </motion.div>
            )}

            {started && cue === 2 && (
              <motion.div key={`cue-2-${playId}`} {...FILM_CUT} className="flex w-full justify-center">
                <CookingAndDeliveryScene sceneTime={Math.max(0, audioTime - CUE_TIMES.kitchen)} isPaused={isPaused} />
              </motion.div>
            )}

            {started && cue === 3 && (
              <motion.div key={`cue-3-${playId}`} {...FILM_CUT} className="flex w-full justify-center">
                <CounterBillingAndPrintScene
                  restaurantName={restaurantName}
                  sceneTime={Math.max(0, audioTime - CUE_TIMES.billing)}
                  isPaused={isPaused}
                  onPrintingChange={setIsVibrating}
                />
              </motion.div>
            )}

            {started && cue === 4 && (
              <motion.div key={`cue-4-${playId}`} {...FILM_CUT} className="flex w-full justify-center">
                <NightlyReportScene
                  sceneTime={Math.max(0, audioTime - CUE_TIMES.report)}
                  isPaused={isPaused}
                  onUserInteract={() => pausePlayback(true)}
                  onContinueFilm={resumePlayback}
                />
              </motion.div>
            )}

            {started && cue === 5 && (
              <motion.div key={`cue-5-${playId}`} {...FILM_CUT} className="flex w-full justify-center">
                <ZonesAndRemoteControlScene
                  restaurantName={restaurantName}
                  sceneTime={Math.max(0, audioTime - CUE_TIMES.remote)}
                  isPaused={isPaused}
                />
              </motion.div>
            )}

            {started && cue === 6 && (
              <motion.div key={`cue-6-${playId}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, ease: CINEMA_EASE }} className="flex w-full justify-center overflow-visible">
                <GrandRevealScene
                  restaurantName={restaurantName}
                  tablesCount={tablesCount}
                  categoriesCount={categoriesCount}
                  menuItemCount={menuItemCount}
                  audioTime={audioTime}
                  isPaused={isPaused}
                  instantReveal={wasSkipped}
                  onEnterDashboard={clearOnboarding}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Live Voice-Synced & 88 BPM Caption Dock */}
        <CinemaCaptionBar audioTime={audioTime} isPaused={isPaused} visible={isPlayingFilm} />

        {/* Clock-Locked Bottom Film Progress Hairline */}
        {isPlayingFilm && (
          <div className="fixed bottom-0 left-0 right-0 z-40 h-[3px] bg-white/10">
            <div
              className="h-full bg-[var(--accent)] transition-[width] duration-75 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </motion.main>
    </MotionConfig>
  );
}