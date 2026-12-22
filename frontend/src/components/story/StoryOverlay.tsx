"use client";

import type { RefObject } from "react";
import {
  AlertTriangle,
  Banknote,
  BellRing,
  Check,
  CreditCard,
  Mic,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Smartphone,
  Sparkles,
  Split,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  STORY_CHAPTERS,
  STORY_CHAPTER_TITLES,
  type BillingPhase,
  type ChaosPhase,
  type KotPhase,
  type OwnerPhase,
  type StoryLanguage,
} from "./story.config";

interface StoryOverlayProps {
  chapterIndex: number;
  chaosPhase: ChaosPhase;
  kotPhase: KotPhase;
  billingPhase: BillingPhase;
  ownerPhase: OwnerPhase;
  language: StoryLanguage;
  caption: string | null;
  isSpeaking: boolean;
  isPlaying: boolean;
  isEnded: boolean;
  soundEnabled: boolean;
  audioUnlocked: boolean;
  totalDurationLabel: string;
  barFillRefs: RefObject<Array<HTMLDivElement | null>>;
  scrubberRef: RefObject<HTMLInputElement | null>;
  timeLabelRef: RefObject<HTMLSpanElement | null>;
  onTogglePlay: () => void;
  onToggleSound: () => void;
  onReplay: () => void;
  onSeek: (progress: number) => void;
  onSelectChapter: (index: number) => void;
  onSelectLanguage: (lang: StoryLanguage) => void;
  onScrubStart: () => void;
  onScrubEnd: () => void;
}

function BombayDeskMark({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="#1a3122"
        stroke="#8fcf98"
        strokeOpacity="0.45"
        strokeWidth="2"
      />
      <path
        d="M16 42H48"
        stroke="#e6decb"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M21 42V27C21 21.5 25.5 17 31 17H33C38.5 17 43 21.5 43 27V42"
        stroke="#a8d89e"
        strokeWidth="3.2"
        fill="none"
        strokeLinecap="round"
      />
      <rect x="27" y="26" width="10" height="10" rx="2.5" fill="#76c786" />
      <circle cx="46" cy="18" r="3.5" fill="#e6c36e" />
    </svg>
  );
}

function MiniUpiQR() {
  return (
    <svg
      viewBox="0 0 29 29"
      className="h-10 w-10 shrink-0 rounded bg-[#f7f4ec] p-1 sm:h-11 sm:w-11"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="9" height="9" fill="#18271d" rx="1" />
      <rect x="3" y="3" width="5" height="5" fill="#f7f4ec" />
      <rect x="4" y="4" width="3" height="3" fill="#18271d" />
      <rect x="19" y="1" width="9" height="9" fill="#18271d" rx="1" />
      <rect x="21" y="3" width="5" height="5" fill="#f7f4ec" />
      <rect x="22" y="4" width="3" height="3" fill="#18271d" />
      <rect x="1" y="19" width="9" height="9" fill="#18271d" rx="1" />
      <rect x="3" y="21" width="5" height="5" fill="#f7f4ec" />
      <rect x="4" y="22" width="3" height="3" fill="#18271d" />
      <rect x="12" y="2" width="2" height="4" fill="#18271d" />
      <rect x="15" y="4" width="2" height="5" fill="#18271d" />
      <rect x="12" y="12" width="5" height="5" fill="#2e6b3f" rx="0.6" />
      <rect x="3" y="13" width="4" height="2" fill="#18271d" />
      <rect x="19" y="13" width="3" height="4" fill="#18271d" />
      <rect x="24" y="14" width="4" height="3" fill="#18271d" />
      <rect x="13" y="20" width="3" height="4" fill="#18271d" />
      <rect x="18" y="21" width="4" height="3" fill="#2e6b3f" />
      <rect x="24" y="21" width="4" height="7" fill="#18271d" />
      <rect x="19" y="26" width="3" height="2" fill="#18271d" />
    </svg>
  );
}

const CHAOS_EXPLAINERS = [
  {
    phase: 1 as const,
    step: "01",
    cause: "Paper slips walked by hand",
    effect: "Wrong table served · Table C waits 20m",
  },
  {
    phase: 2 as const,
    step: "02",
    cause: "No sync between floor & pass",
    effect: "6 plates go cold · Diners stand up",
  },
  {
    phase: 3 as const,
    step: "03",
    cause: "Manual paper bills at front door",
    effect: "Staff trapped · 3 guests stuck outside",
  },
];

const PAYMENT_MODES = [
  { phase: 2 as const, label: "Cash", icon: Banknote },
  { phase: 3 as const, label: "Card", icon: CreditCard },
  { phase: 4 as const, label: "UPI", icon: Smartphone },
  { phase: 5 as const, label: "Split · 2", icon: Split },
];

export default function StoryOverlay({
  chapterIndex,
  chaosPhase,
  kotPhase,
  billingPhase,
  ownerPhase,
  language,
  caption,
  isSpeaking,
  isPlaying,
  isEnded,
  soundEnabled,
  audioUnlocked,
  totalDurationLabel,
  barFillRefs,
  scrubberRef,
  timeLabelRef,
  onTogglePlay,
  onToggleSound,
  onReplay,
  onSeek,
  onSelectChapter,
  onSelectLanguage,
  onScrubStart,
  onScrubEnd,
}: StoryOverlayProps) {
  const chapter = STORY_CHAPTERS[chapterIndex];
  const localizedChapter = STORY_CHAPTER_TITLES[language][chapterIndex] ?? chapter;
  const isChaos = chaosPhase > 0;
  const showFinaleCard = ownerPhase === 2 || isEnded;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:p-8 lg:p-14">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 65% 60% at 14% 88%, rgba(21,26,20,0.92) 0%, rgba(21,26,20,0.54) 48%, rgba(21,26,20,0) 82%), linear-gradient(to bottom, rgba(21,26,20,0.5) 0%, rgba(21,26,20,0) 24%)",
        }}
      />

      {/* Crimson pressure vignette strictly during Chapter 01 Chaos */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 -z-10 transition-opacity duration-700 ${isChaos ? "opacity-100" : "opacity-0"
          }`}
        style={{
          background:
            "radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0) 50%, rgba(160,34,16,0.32) 100%)",
        }}
      />

      {/* Top HUD: Brand + Sound Unlock + Language Toggle + Chapter Progress */}
      <div className="flex flex-wrap items-start justify-between gap-2 sm:items-center sm:gap-4">
        <div className="shrink-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-white/75">
            Bombay Desk
          </p>
          <p className="mt-0.5 hidden text-xs text-white/50 sm:block">
            The restaurant, reimagined.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          {soundEnabled && !audioUnlocked && (
            <button
              type="button"
              onClick={onToggleSound}
              className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#a8c48a]/60 bg-[#172119]/92 px-3 py-1 text-[10px] font-medium text-[#e2f6d4] shadow-lg backdrop-blur-md transition-colors hover:bg-[#233326] sm:px-3.5 sm:py-1.5 sm:text-[11px]"
            >
              <Volume2 className="h-3.5 w-3.5 animate-pulse" />
              <span className="hidden xs:inline sm:inline">Enable Voice &amp; Sound</span>
              <span className="sm:hidden">Sound On</span>
            </button>
          )}

          {/* EN / HI / MR Language Switcher */}
          <div
            className="pointer-events-auto flex items-center rounded-full border border-white/15 bg-[#151a14]/85 p-0.5 text-[10px] font-semibold tracking-wider backdrop-blur-md"
            role="group"
            aria-label="Voiceover language"
          >
            {(["en", "hi", "mr"] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => onSelectLanguage(lang)}
                aria-pressed={language === lang}
                className={`rounded-full px-2 py-0.5 uppercase transition-colors sm:py-1 ${language === lang
                    ? "bg-[#a8c48a] text-[#142017]"
                    : "text-white/65 hover:text-white"
                  }`}
              >
                {lang}
              </button>
            ))}
          </div>

          <div
            className="pointer-events-auto flex items-center gap-1 sm:gap-1.5"
            role="group"
            aria-label="Story chapters"
          >
            {STORY_CHAPTERS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectChapter(index)}
                title={STORY_CHAPTER_TITLES[language][index]?.eyebrow ?? item.eyebrow}
                aria-label={`Jump to ${item.eyebrow}`}
                aria-current={index === chapterIndex ? "step" : undefined}
                className="group py-2 focus:outline-none"
              >
                <span className="block h-1 w-4 overflow-hidden rounded-full bg-white/25 transition-colors group-hover:bg-white/40 sm:w-8 lg:w-9">
                  <div
                    ref={(el) => {
                      barFillRefs.current[index] = el;
                    }}
                    className={`h-full w-full origin-left rounded-full ${index === 0 ? "bg-[#ff6d45]" : "bg-[#a8c48a]"
                      }`}
                    style={{ transform: "scaleX(0)" }}
                  />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chapter 01 Cause -> Effect Card (compact active-only on mobile, full 3-step on sm+) */}
      <AnimatePresence>
        {chaosPhase > 0 && (
          <motion.div
            key="chaos-card"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="absolute right-4 top-[5.25rem] z-20 w-[min(calc(100vw-2rem),250px)] rounded-2xl border border-[#ff6238]/55 bg-[#24100c]/88 p-2.5 text-white shadow-2xl backdrop-blur-md sm:right-8 sm:top-24 sm:w-[300px] sm:p-4 lg:right-14 lg:w-[310px]"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-1.5 sm:pb-2">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ff5a30]/30 text-[#ffc0aa] sm:h-6 sm:w-6">
                  <AlertTriangle className="h-3 w-3 animate-pulse sm:h-3.5 sm:w-3.5" />
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-[#ffd4c2] sm:text-[11px]">
                  WHY CHAOS HAPPENS
                </span>
              </div>
              <span className="rounded-full bg-[#7a2112] px-2 py-0.5 text-[9px] font-semibold text-[#ffc3b0] sm:text-[10px]">
                NO POS
              </span>
            </div>

            <div className="mt-2 space-y-1.5 text-[10px] sm:mt-3 sm:space-y-2 sm:text-[11px]">
              {CHAOS_EXPLAINERS.map((item) => {
                const active = chaosPhase === item.phase;
                return (
                  <div
                    key={item.step}
                    className={`rounded-xl border px-2.5 py-1.5 transition-all duration-300 sm:px-3 sm:py-2 ${active
                        ? "border-[#ff6d45]/75 bg-[#ff5a30]/22 opacity-100"
                        : "hidden border-white/10 bg-white/5 opacity-55 sm:block"
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] font-semibold uppercase tracking-wider text-[#ff9f7f] sm:text-[10px]">
                        CAUSE {item.step}
                      </span>
                      {active && (
                        <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#ff7952]" />
                      )}
                    </div>
                    <p className="mt-0.5 font-semibold text-white">{item.cause}</p>
                    <p className="mt-0.5 text-[9px] text-[#ffd4c2]/85 sm:text-[10px]">
                      → {item.effect}
                    </p>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chapter 03 Kitchen NEW KOT Alert Card */}
      <AnimatePresence>
        {kotPhase > 0 && (
          <motion.div
            key="kot-card"
            initial={{ opacity: 0, y: -14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="absolute right-4 top-16 z-20 w-[min(calc(100vw-2rem),262px)] rounded-2xl border border-[#8fcf98]/40 bg-[#141d16]/90 p-3 text-white shadow-2xl backdrop-blur-md sm:right-8 sm:top-24 sm:w-[292px] sm:p-4 lg:right-14"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#6ec47e]/25 text-[#b8f0b0] sm:h-6 sm:w-6">
                  <BellRing
                    className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${kotPhase === 1 ? "animate-bounce" : ""}`}
                  />
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-[#d6f5c9] sm:text-[11px]">
                  {kotPhase === 1 ? "NEW KOT RINGING" : "KITCHEN FIRING"}
                </span>
              </div>
              <span className="rounded-full bg-[#2f5d3a] px-2 py-0.5 text-[9px] font-semibold text-[#d4f6c8] sm:text-[10px]">
                LIVE KDS
              </span>
            </div>

            <div className="mt-2.5 space-y-1.5 text-[10px] sm:mt-3 sm:space-y-2 sm:text-[11px]">
              <div className="rounded-xl border border-[#8fcf98]/25 bg-white/5 px-2.5 py-1.5 sm:px-3 sm:py-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">KOT #104 · Table C</span>
                  <span className="text-[9px] font-medium text-[#9ae09a] sm:text-[10px]">
                    QR Menu
                  </span>
                </div>
                <p className="mt-1 text-[9px] text-white/70 sm:text-[10px]">
                  2x Butter Garlic Naan · 1x Paneer Tikka
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 sm:px-3 sm:py-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">KOT #105 · Table B</span>
                  <span className="text-[9px] font-medium text-[#b5dfaa] sm:text-[10px]">
                    Waiter Tablet
                  </span>
                </div>
                <p className="mt-1 text-[9px] text-white/70 sm:text-[10px]">
                  1x Dal Makhani · 2x Tandoori Roti
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chapter 06 Front-Door Reception Settlement Card */}
      <AnimatePresence>
        {billingPhase > 0 && (
          <motion.div
            key="billing-card"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="absolute right-4 top-16 z-20 w-[min(calc(100vw-2rem),262px)] rounded-2xl border border-[#8fcf98]/30 bg-[#141a15]/88 p-3 text-white shadow-2xl backdrop-blur-md sm:bottom-20 sm:right-8 sm:top-auto sm:w-[292px] sm:p-4 lg:right-14"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Printer className="h-3.5 w-3.5 text-[#9ad694]" />
                <span className="text-[10px] font-semibold tracking-wider text-white/85 sm:text-[11px]">
                  RECEPTION · BILL #1042
                </span>
              </div>
              <span className="text-xs font-semibold tabular-nums text-[#d6f0c8]">
                ₹1,150
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:mt-3">
              {PAYMENT_MODES.map(({ phase, label, icon: Icon }) => {
                const active = billingPhase === phase;
                return (
                  <div
                    key={label}
                    className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[10px] font-medium transition-all duration-300 sm:px-2.5 sm:py-2 sm:text-[11px] ${active
                        ? "border-[#96d692]/75 bg-[#31543a]/70 text-[#e4f8d8]"
                        : "border-white/10 bg-white/5 text-white/55"
                      }`}
                  >
                    <Icon className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                    <span>{label}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-2.5 min-h-[48px] rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-[10px] sm:mt-3 sm:min-h-[52px] sm:py-2.5 sm:text-[11px]">
              {billingPhase === 1 && (
                <div className="flex items-center justify-between text-white/75">
                  <span>Printing itemized bill...</span>
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#9ad694]" />
                </div>
              )}
              {billingPhase === 2 && (
                <div className="flex items-center justify-between text-white/85">
                  <span>Cash received</span>
                  <span className="font-semibold tabular-nums text-[#d6f0c8]">₹1,150</span>
                </div>
              )}
              {billingPhase === 3 && (
                <div className="flex items-center justify-between text-white/85">
                  <span>Card tap approved</span>
                  <span className="font-semibold tabular-nums text-[#b8e0f5]">₹1,150</span>
                </div>
              )}
              {billingPhase === 4 && (
                <div className="flex items-center justify-between gap-2.5">
                  <div>
                    <p className="font-semibold text-[#d6f0c8]">UPI QR Scanned</p>
                    <p className="mt-0.5 text-[9px] text-white/55 sm:text-[10px]">
                      Instant ₹1,150
                    </p>
                  </div>
                  <MiniUpiQR />
                </div>
              )}
              {billingPhase === 5 && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-white/80">
                    <span>UPI</span>
                    <span className="font-medium tabular-nums">₹650</span>
                  </div>
                  <div className="flex items-center justify-between text-white/80">
                    <span>Cash</span>
                    <span className="font-medium tabular-nums">₹500</span>
                  </div>
                  <div className="flex items-center gap-1.5 border-t border-white/10 pt-1 font-semibold text-[#a8e69a]">
                    <Check className="h-3.5 w-3.5" />
                    <span>Paid · Split (2 Modes)</span>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chapter 07A Happy Owner Live Mobile Summary Card */}
      <AnimatePresence>
        {ownerPhase === 1 && (
          <motion.div
            key="owner-card"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="absolute right-4 top-16 z-20 w-[min(calc(100vw-2rem),256px)] rounded-2xl border border-[#8fcf98]/40 bg-[#141f17]/90 p-3 text-white shadow-2xl backdrop-blur-md sm:right-8 sm:top-24 sm:w-[286px] sm:p-4 lg:right-14"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#6ec47e]/25 text-[#c8f5be] sm:h-6 sm:w-6">
                  <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-[#d9f7ce] sm:text-[11px]">
                  OWNER MOBILE · LIVE
                </span>
              </div>
              <span className="rounded-full bg-[#2b5b36] px-2 py-0.5 text-[9px] font-semibold text-[#d4f6c8] sm:text-[10px]">
                SYNCED
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between sm:mt-3">
              <span className="text-[11px] text-white/65 sm:text-xs">Today&apos;s Revenue</span>
              <span className="text-lg font-semibold tabular-nums text-[#dff7d4] sm:text-xl">
                ₹48,250
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-[9px] sm:mt-2.5 sm:text-[10px]">
              <div className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 sm:px-2.5">
                <p className="text-white/55">Kitchen Delays</p>
                <p className="mt-0.5 font-semibold text-[#a8e69a]">0 Pending</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 sm:px-2.5">
                <p className="text-white/55">Bills Settled</p>
                <p className="mt-0.5 font-semibold text-[#a8e69a]">100% Synced</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chapter 07B Grand Finale Bombay Desk Brand Logo End Card */}
      <AnimatePresence>
        {showFinaleCard && (
          <motion.div
            key="bombay-desk-finale"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#121914]/55 px-4 backdrop-blur-[4px] sm:px-6"
          >
            <div className="flex max-h-[88dvh] w-full max-w-md flex-col items-center overflow-y-auto rounded-3xl border border-[#8fcf98]/35 bg-[#152018]/92 px-6 py-7 text-center shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:px-11 sm:py-10">
              <BombayDeskMark className="h-14 w-14 drop-shadow-[0_6px_24px_rgba(118,199,134,0.35)] sm:h-16 sm:w-16" />
              <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.34em] text-[#a8c48a] sm:mt-5">
                Restaurant Operations OS
              </p>
              <h3 className="mt-1.5 text-2xl font-semibold tracking-tight text-white sm:mt-2 sm:text-4xl">
                BOMBAY DESK
              </h3>
              <p className="mt-2 max-w-xs text-xs leading-5 text-white/75 sm:mt-2.5 sm:text-sm sm:leading-6">
                QR ordering, waiter tablets, live kitchen KOTs, and door-side billing—all in one rhythm.
              </p>
              <button
                type="button"
                onClick={onReplay}
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#a8c48a]/50 bg-[#25422d] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#e6f9dc] transition-colors hover:bg-[#31583b] focus:outline-none sm:mt-6"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Watch Story Again</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom HUD: Chapter Title + Synced Subtitle + Playback Controls */}
      <div
        className={`w-full max-w-xl transition-opacity duration-500 ${showFinaleCard ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${language}-${chapter.id}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            <p
              className={`mb-1.5 text-[10px] font-semibold tracking-[0.22em] sm:mb-2.5 sm:text-xs ${isChaos ? "text-[#ff8661]" : "text-[#b8d49b]"
                }`}
            >
              {localizedChapter.eyebrow}
            </p>

            <h2 className="max-w-lg text-xl font-semibold leading-[1.1] tracking-tight text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.35)] sm:text-3xl md:text-4xl lg:text-[3rem]">
              {localizedChapter.title}
            </h2>
          </motion.div>
        </AnimatePresence>

        {/* Synced Voiceover Subtitle Bar */}
        <div className="mt-2.5 min-h-[46px] max-w-lg sm:mt-4 sm:min-h-[54px]">
          <AnimatePresence mode="wait">
            {caption && (
              <motion.div
                key={caption}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.28, ease: "easeOut" }}
                className={`inline-flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] leading-4 backdrop-blur-md sm:gap-2.5 sm:px-3.5 sm:py-2.5 sm:text-sm sm:leading-6 ${isChaos
                    ? "border-[#ff6d45]/35 bg-[#24120e]/82 text-[#ffe5da]"
                    : "border-white/12 bg-[#141a15]/80 text-white/90"
                  }`}
              >
                <Mic
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 sm:mt-1 ${isSpeaking && soundEnabled
                      ? isChaos
                        ? "animate-pulse text-[#ff8661]"
                        : "animate-pulse text-[#a8c48a]"
                      : "text-white/40"
                    }`}
                />
                <span>{caption}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Playback & Sound control bar */}
        <div className="pointer-events-auto mt-3 flex w-full max-w-md items-center gap-2 rounded-full border border-white/12 bg-[#151a14]/85 px-2.5 py-1.5 backdrop-blur-md sm:mt-5 sm:gap-2.5 sm:px-3 sm:py-2">
          <button
            type="button"
            onClick={isEnded ? onReplay : onTogglePlay}
            aria-label={isEnded ? "Replay story" : isPlaying ? "Pause story" : "Play story"}
            className="flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-[#a8c48a]/18 px-2.5 text-[11px] font-medium text-[#d8ecc8] transition-colors hover:bg-[#a8c48a]/30 focus:outline-none"
          >
            {isEnded ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay</span>
              </>
            ) : isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span className="hidden sm:inline">Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? "Mute voiceover and sound" : "Enable voiceover and sound"}
            title={soundEnabled ? "Mute voiceover & SFX" : "Enable voiceover & SFX"}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors focus:outline-none ${soundEnabled && audioUnlocked
                ? "bg-[#a8c48a]/25 text-[#d8ecc8] hover:bg-[#a8c48a]/38"
                : soundEnabled
                  ? "bg-[#a8c48a]/18 text-[#d8ecc8] ring-1 ring-[#a8c48a]/50 hover:bg-[#a8c48a]/30"
                  : "bg-white/10 text-white/60 hover:bg-white/18 hover:text-white"
              }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
          </button>

          <input
            ref={scrubberRef}
            type="range"
            min={0}
            max={1}
            step={0.001}
            defaultValue={0}
            onChange={(e) => onSeek(Number(e.currentTarget.value))}
            onPointerDown={onScrubStart}
            onPointerUp={onScrubEnd}
            onPointerCancel={onScrubEnd}
            onBlur={onScrubEnd}
            aria-label="Story timeline"
            className="h-1.5 flex-1 cursor-pointer touch-none appearance-none rounded-full bg-white/20 accent-[#a8c48a]"
          />

          <span
            ref={timeLabelRef}
            className="shrink-0 text-[10px] tabular-nums tracking-wider text-white/65"
          >
            0:00 / {totalDurationLabel}
          </span>
        </div>
      </div>
    </div>
  );
}