"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type RefObject,
} from "react";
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
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import BombayDeskWelcomeLogo from "@/components/brand/BombayDeskWelcomeLogo";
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

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const CARD_SPRING = {
  type: "spring" as const,
  stiffness: 320,
  damping: 26,
  mass: 0.9,
};

const COMPACT_QUERY = "(max-width: 639px)";

function subscribeCompact(callback: () => void) {
  const mql = window.matchMedia(COMPACT_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getCompactSnapshot() {
  return window.matchMedia(COMPACT_QUERY).matches;
}

function useIsCompactViewport() {
  return useSyncExternalStore(
    subscribeCompact,
    getCompactSnapshot,
    () => false
  );
}

const FINALE_COPY: Record<
  StoryLanguage,
  { subtitle: string; description: string; replay: string }
> = {
  en: {
    subtitle: "RESTAURANT OPERATIONS",
    description:
      "QR ordering, waiter tablets, live kitchen KOTs, and door-side billing—all in one rhythm.",
    replay: "Watch Story Again",
  },
  hi: {
    subtitle: "रेस्टोरेंट ऑपरेशंस",
    description:
      "QR ऑर्डरिंग, वेटर टैबलेट, लाइव किचन KOT और दरवाज़े पर बिलिंग—सब कुछ एक ही लय में।",
    replay: "कहानी फिर से देखें",
  },
  mr: {
    subtitle: "रेस्टॉरंट ऑपरेशन्स",
    description:
      "QR ऑर्डरिंग, वेटर टॅबलेट, लाइव्ह किचन KOT आणि दाराशीच बिलिंग—सगळं एकाच लयीत.",
    replay: "कथा पुन्हा पहा",
  },
};

function FinaleLogoLockup({ language }: { language: StoryLanguage }) {
  const isCompact = useIsCompactViewport();
  const [revealStep, setRevealStep] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    const nameTimer = window.setTimeout(() => setRevealStep(2), 420);
    const subtitleTimer = window.setTimeout(() => setRevealStep(3), 720);
    return () => {
      window.clearTimeout(nameTimer);
      window.clearTimeout(subtitleTimer);
    };
  }, []);

  return (
    <div
      className="flex justify-center"
      style={
        {
          "--ink": "#f7f5ee",
          "--muted": "#b8ceb4",
        } as CSSProperties
      }
    >
      <BombayDeskWelcomeLogo
        layout="stacked"
        size={isCompact ? 68 : 96}
        showMark
        showName={revealStep >= 2}
        showSubtitle={revealStep >= 3}
        nameText="Bombay Desk"
        subtitleText={FINALE_COPY[language].subtitle}
        cinematicGlow
        sheen
        interactive={false}
      />
    </div>
  );
}

function MiniUpiQR() {
  return (
    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-[#f7f4ec] p-1 sm:h-11 sm:w-11">
      <svg viewBox="0 0 29 29" className="h-full w-full" aria-hidden="true">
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
      {/* Animated vertical QR scan laser */}
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0.5 top-0 h-[2px] rounded-full bg-[#38a156] shadow-[0_0_6px_#38a156]"
        animate={{ y: [2, 34, 2] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

function VoiceEqualizer({ active, isChaos }: { active: boolean; isChaos: boolean }) {
  const barColor = isChaos ? "bg-[#ff8661]" : "bg-[#a8c48a]";
  return (
    <span className="mt-1 flex h-3 shrink-0 items-end gap-[2px]" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className={`w-[2px] rounded-full ${active ? barColor : "bg-white/30"}`}
          animate={
            active
              ? {
                  height:
                    i === 1
                      ? ["4px", "12px", "6px", "11px", "4px"]
                      : ["3px", "9px", "4px", "10px", "3px"],
                }
              : { height: "3px" }
          }
          transition={
            active
              ? {
                  duration: 0.85 + i * 0.14,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.08,
                }
              : { duration: 0.2 }
          }
        />
      ))}
    </span>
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

const OWNER_BARS = [42, 60, 76, 94];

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
  const voLive = isSpeaking && soundEnabled;

  return (
    <MotionConfig reducedMotion="user">
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:p-8 lg:p-14">
        {/* Readability vignette */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(ellipse 65% 60% at 14% 88%, rgba(21,26,20,0.92) 0%, rgba(21,26,20,0.54) 48%, rgba(21,26,20,0) 82%), linear-gradient(to bottom, rgba(21,26,20,0.5) 0%, rgba(21,26,20,0) 24%)",
          }}
        />

        {/* Animated Crimson pressure vignette strictly during Chapter 01 Chaos */}
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          initial={false}
          animate={
            isChaos
              ? { opacity: [0.7, 1, 0.72] }
              : { opacity: 0 }
          }
          transition={
            isChaos
              ? { duration: 2.6, repeat: Infinity, ease: "easeInOut" }
              : { duration: 0.65, ease: EASE_OUT }
          }
          style={{
            background:
              "radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0) 50%, rgba(160,34,16,0.34) 100%)",
          }}
        />

        {/* Subtle emerald calm aura during Chapters 02-07 */}
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          initial={false}
          animate={{ opacity: !isChaos ? 0.55 : 0 }}
          transition={{ duration: 0.85, ease: EASE_OUT }}
          style={{
            background:
              "radial-gradient(ellipse 55% 45% at 86% 18%, rgba(118,199,134,0.14) 0%, rgba(118,199,134,0) 70%)",
          }}
        />

        {/* Top HUD: Brand + Sound Unlock + Language Toggle + Chapter Progress */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="flex flex-wrap items-start justify-between gap-2 sm:items-center sm:gap-4"
        >
          <div className="shrink-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-white/75">
              Bombay Desk
            </p>
            <p className="mt-0.5 hidden text-xs text-white/50 sm:block">
              The restaurant, reimagined.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            <AnimatePresence>
              {soundEnabled && !audioUnlocked && (
                <motion.button
                  key="unlock-btn"
                  type="button"
                  onClick={onToggleSound}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    boxShadow: [
                      "0 0 0 0 rgba(168,196,138,0.45)",
                      "0 0 0 7px rgba(168,196,138,0)",
                    ],
                  }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{
                    opacity: { duration: 0.25 },
                    scale: { type: "spring", stiffness: 360, damping: 24 },
                    boxShadow: { duration: 1.6, repeat: Infinity, ease: "easeOut" },
                  }}
                  className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#a8c48a]/60 bg-[#172119]/92 px-3 py-1 text-[10px] font-medium text-[#e2f6d4] backdrop-blur-md transition-colors hover:bg-[#233326] sm:px-3.5 sm:py-1.5 sm:text-[11px]"
                >
                  <Volume2 className="h-3.5 w-3.5 animate-pulse" />
                  <span className="hidden sm:inline">Enable Voice &amp; Sound</span>
                  <span className="sm:hidden">Sound On</span>
                </motion.button>
              )}
            </AnimatePresence>

            {/* EN / HI / MR Language Switcher with sliding spring pill */}
            <div
              className="pointer-events-auto flex items-center rounded-full border border-white/15 bg-[#151a14]/85 p-0.5 text-[10px] font-semibold tracking-wider backdrop-blur-md"
              role="group"
              aria-label="Voiceover language"
            >
              {(["en", "hi", "mr"] as const).map((lang) => {
                const active = language === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => onSelectLanguage(lang)}
                    aria-pressed={active}
                    className={`relative rounded-full px-2 py-0.5 uppercase transition-colors sm:py-1 ${
                      active ? "text-[#142017]" : "text-white/65 hover:text-white"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="story-lang-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#a8c48a]"
                      />
                    )}
                    <span className="relative z-10">{lang}</span>
                  </button>
                );
              })}
            </div>

            <div
              className="pointer-events-auto flex items-center gap-1 sm:gap-1.5"
              role="group"
              aria-label="Story chapters"
            >
              {STORY_CHAPTERS.map((item, index) => (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectChapter(index)}
                  title={STORY_CHAPTER_TITLES[language][index]?.eyebrow ?? item.eyebrow}
                  aria-label={`Jump to ${item.eyebrow}`}
                  aria-current={index === chapterIndex ? "step" : undefined}
                  whileHover={{ scaleY: 1.55 }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: "spring", stiffness: 450, damping: 24 }}
                  className="group py-2 focus:outline-none"
                >
                  <span className="block h-1 w-4 overflow-hidden rounded-full bg-white/25 transition-colors group-hover:bg-white/45 sm:w-8 lg:w-9">
                    <div
                      ref={(el) => {
                        barFillRefs.current[index] = el;
                      }}
                      className={`h-full w-full origin-left rounded-full ${
                        index === 0 ? "bg-[#ff6d45]" : "bg-[#a8c48a]"
                      }`}
                      style={{ transform: "scaleX(0)" }}
                    />
                  </span>
                </motion.button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Chapter 01 Cause -> Effect Card (compact active-only on mobile, full 3-step on sm+) */}
        <AnimatePresence>
          {chaosPhase > 0 && (
            <motion.div
              key="chaos-card"
              initial={{ opacity: 0, y: -16, x: 14, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.95 }}
              transition={CARD_SPRING}
              className="absolute right-4 top-[5.25rem] z-20 w-[min(calc(100vw-2rem),252px)] rounded-2xl border border-[#ff6238]/55 bg-[#24100c]/88 p-2.5 text-white shadow-2xl backdrop-blur-md sm:right-8 sm:top-24 sm:w-[300px] sm:p-4 lg:right-14 lg:w-[310px]"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5 sm:pb-2">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <motion.span
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ff5a30]/30 text-[#ffc0aa] sm:h-6 sm:w-6"
                    animate={{ rotate: [0, -10, 10, -6, 6, 0] }}
                    transition={{
                      duration: 0.75,
                      repeat: Infinity,
                      repeatDelay: 2.2,
                      ease: "easeInOut",
                    }}
                  >
                    <AlertTriangle className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  </motion.span>
                  <span className="text-[10px] font-semibold tracking-wider text-[#ffd4c2] sm:text-[11px]">
                    WHY CHAOS HAPPENS
                  </span>
                </div>
                <motion.span
                  animate={{ opacity: [0.72, 1, 0.72] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                  className="rounded-full bg-[#7a2112] px-2 py-0.5 text-[9px] font-semibold text-[#ffc3b0] sm:text-[10px]"
                >
                  NO POS
                </motion.span>
              </div>

              <div className="mt-2 space-y-1.5 text-[10px] sm:mt-3 sm:space-y-2 sm:text-[11px]">
                {CHAOS_EXPLAINERS.map((item, idx) => {
                  const active = chaosPhase === item.phase;
                  return (
                    <motion.div
                      key={item.step}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{
                        opacity: active ? 1 : 0.52,
                        scale: active ? 1 : 0.985,
                        x: 0,
                      }}
                      transition={{
                        duration: 0.32,
                        delay: idx * 0.05,
                        ease: EASE_OUT,
                      }}
                      className={`relative overflow-hidden rounded-xl border px-2.5 py-1.5 transition-colors duration-300 sm:px-3 sm:py-2 ${
                        active
                          ? "border-[#ff6d45]/75 bg-[#ff5a30]/22"
                          : "hidden border-white/10 bg-white/5 sm:block"
                      }`}
                    >
                      {active && (
                        <motion.span
                          aria-hidden="true"
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: 1 }}
                          transition={{ duration: 0.3, ease: EASE_OUT }}
                          className="absolute inset-y-1.5 left-0 w-[3px] origin-top rounded-r-full bg-[#ff7952]"
                        />
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[9px] font-semibold uppercase tracking-wider text-[#ff9f7f] sm:text-[10px]">
                          CAUSE {item.step}
                        </span>
                        {active && (
                          <span className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff7952] opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#ff8f6b]" />
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-semibold text-white">{item.cause}</p>
                      <p className="mt-0.5 text-[9px] text-[#ffd4c2]/85 sm:text-[10px]">
                        → {item.effect}
                      </p>
                    </motion.div>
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
              initial={{ opacity: 0, y: -16, x: 14, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.95 }}
              transition={CARD_SPRING}
              className="absolute right-4 top-[5.25rem] z-20 w-[min(calc(100vw-2rem),262px)] rounded-2xl border border-[#8fcf98]/40 bg-[#141d16]/90 p-3 text-white shadow-2xl backdrop-blur-md sm:right-8 sm:top-24 sm:w-[292px] sm:p-4 lg:right-14"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div className="flex items-center gap-2">
                  <motion.span
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-[#6ec47e]/25 text-[#b8f0b0] sm:h-6 sm:w-6"
                    animate={
                      kotPhase === 1
                        ? { rotate: [0, -18, 18, -14, 14, 0], scale: [1, 1.12, 1] }
                        : { rotate: 0, scale: 1 }
                    }
                    transition={
                      kotPhase === 1
                        ? { duration: 0.7, repeat: Infinity, repeatDelay: 0.65 }
                        : { duration: 0.25 }
                    }
                  >
                    <BellRing className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  </motion.span>
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={kotPhase}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2 }}
                      className="text-[10px] font-semibold tracking-wider text-[#d6f5c9] sm:text-[11px]"
                    >
                      {kotPhase === 1 ? "NEW KOT RINGING" : "KITCHEN FIRING"}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#2f5d3a] px-2 py-0.5 text-[9px] font-semibold text-[#d4f6c8] sm:text-[10px]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#9ef5ad]" />
                  LIVE KDS
                </span>
              </div>

              <div className="mt-2.5 space-y-1.5 text-[10px] sm:mt-3 sm:space-y-2 sm:text-[11px]">
                <motion.div
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ ...CARD_SPRING, delay: 0.08 }}
                  className="overflow-hidden rounded-xl border border-[#8fcf98]/25 bg-white/5 px-2.5 py-1.5 sm:px-3 sm:py-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">KOT #104 · Table C</span>
                    <span className="text-[9px] font-medium text-[#9ae09a] sm:text-[10px]">
                      QR Menu
                    </span>
                  </div>
                  <p className="mt-1 text-[9px] text-white/70 sm:text-[10px]">
                    2x Butter Garlic Naan · 1x Paneer Tikka
                  </p>
                  {kotPhase === 2 && (
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-[#58b36d] to-[#b5f2a8]"
                        initial={{ width: "12%" }}
                        animate={{ width: ["18%", "92%", "18%"] }}
                        transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
                      />
                    </div>
                  )}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ ...CARD_SPRING, delay: 0.18 }}
                  className="overflow-hidden rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 sm:px-3 sm:py-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">KOT #105 · Table B</span>
                    <span className="text-[9px] font-medium text-[#b5dfaa] sm:text-[10px]">
                      Waiter Tablet
                    </span>
                  </div>
                  <p className="mt-1 text-[9px] text-white/70 sm:text-[10px]">
                    1x Dal Makhani · 2x Tandoori Roti
                  </p>
                  {kotPhase === 2 && (
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-[#72c484] to-[#c9f7b8]"
                        initial={{ width: "10%" }}
                        animate={{ width: ["14%", "80%", "14%"] }}
                        transition={{
                          duration: 3.8,
                          delay: 0.35,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                      />
                    </div>
                  )}
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chapter 06 Front-Door Reception Settlement Card */}
        <AnimatePresence>
          {billingPhase > 0 && (
            <motion.div
              key="billing-card"
              initial={{ opacity: 0, y: 20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={CARD_SPRING}
              className="absolute right-4 top-[5.25rem] z-20 w-[min(calc(100vw-2rem),262px)] rounded-2xl border border-[#8fcf98]/30 bg-[#141a15]/88 p-3 text-white shadow-2xl backdrop-blur-md sm:bottom-20 sm:right-8 sm:top-auto sm:w-[292px] sm:p-4 lg:right-14"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div className="flex items-center gap-2">
                  <motion.span
                    animate={
                      billingPhase === 1
                        ? { y: [0, -2, 0] }
                        : { y: 0 }
                    }
                    transition={
                      billingPhase === 1
                        ? { duration: 0.45, repeat: Infinity, ease: "easeInOut" }
                        : { duration: 0.2 }
                    }
                  >
                    <Printer className="h-3.5 w-3.5 text-[#9ad694]" />
                  </motion.span>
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
                      className={`relative flex items-center gap-1.5 overflow-hidden rounded-lg border px-2 py-1.5 text-[10px] font-medium transition-colors duration-200 sm:px-2.5 sm:py-2 sm:text-[11px] ${
                        active
                          ? "border-[#96d692]/75 text-[#e4f8d8]"
                          : "border-white/10 bg-white/5 text-white/55"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="billing-active-pill"
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                          className="absolute inset-0 bg-[#31543a]/75"
                        />
                      )}
                      <Icon className="relative z-10 h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                      <span className="relative z-10">{label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-2.5 min-h-[52px] overflow-hidden rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-[10px] sm:mt-3 sm:min-h-[56px] sm:py-2.5 sm:text-[11px]">
                <AnimatePresence mode="wait">
                  {billingPhase === 1 && (
                    <motion.div
                      key="bill-printing"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22 }}
                      className="space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-white/80">
                        <span>Printing itemized bill...</span>
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#9ad694]" />
                      </div>
                      <div className="h-1 overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          className="h-full rounded-full bg-[#9ad694]"
                          initial={{ width: "8%" }}
                          animate={{ width: "100%" }}
                          transition={{ duration: 1.8, ease: "easeInOut" }}
                        />
                      </div>
                    </motion.div>
                  )}

                  {billingPhase === 2 && (
                    <motion.div
                      key="bill-cash"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22 }}
                      className="flex items-center justify-between text-white/85"
                    >
                      <span>Cash received</span>
                      <motion.span
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        transition={CARD_SPRING}
                        className="font-semibold tabular-nums text-[#d6f0c8]"
                      >
                        ₹1,150
                      </motion.span>
                    </motion.div>
                  )}

                  {billingPhase === 3 && (
                    <motion.div
                      key="bill-card"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22 }}
                      className="flex items-center justify-between text-white/85"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <motion.span
                          className="h-2 w-2 rounded-full bg-[#78d2ff]"
                          animate={{ scale: [1, 1.6, 1], opacity: [0.9, 0.35, 0.9] }}
                          transition={{ duration: 1.0, repeat: Infinity }}
                        />
                        Card tap approved
                      </span>
                      <span className="font-semibold tabular-nums text-[#b8e0f5]">
                        ₹1,150
                      </span>
                    </motion.div>
                  )}

                  {billingPhase === 4 && (
                    <motion.div
                      key="bill-upi"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22 }}
                      className="flex items-center justify-between gap-2.5"
                    >
                      <div>
                        <p className="font-semibold text-[#d6f0c8]">UPI QR Scanned</p>
                        <p className="mt-0.5 text-[9px] text-white/55 sm:text-[10px]">
                          Instant ₹1,150
                        </p>
                      </div>
                      <MiniUpiQR />
                    </motion.div>
                  )}

                  {billingPhase === 5 && (
                    <motion.div
                      key="bill-split"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22 }}
                      className="space-y-1"
                    >
                      <motion.div
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 }}
                        className="flex items-center justify-between text-white/80"
                      >
                        <span>UPI</span>
                        <span className="font-medium tabular-nums">₹650</span>
                      </motion.div>
                      <motion.div
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.14 }}
                        className="flex items-center justify-between text-white/80"
                      >
                        <span>Cash</span>
                        <span className="font-medium tabular-nums">₹500</span>
                      </motion.div>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ ...CARD_SPRING, delay: 0.24 }}
                        className="flex items-center gap-1.5 border-t border-white/10 pt-1 font-semibold text-[#a8e69a]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Paid · Split (2 Modes)</span>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chapter 07A Happy Owner Live Mobile Summary Card */}
        <AnimatePresence>
          {ownerPhase === 1 && (
            <motion.div
              key="owner-card"
              initial={{ opacity: 0, y: -16, x: 14, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={CARD_SPRING}
              className="absolute right-4 top-[5.25rem] z-20 w-[min(calc(100vw-2rem),256px)] rounded-2xl border border-[#8fcf98]/40 bg-[#141f17]/90 p-3 text-white shadow-2xl backdrop-blur-md sm:right-8 sm:top-24 sm:w-[286px] sm:p-4 lg:right-14"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div className="flex items-center gap-2">
                  <motion.span
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-[#6ec47e]/25 text-[#c8f5be] sm:h-6 sm:w-6"
                    animate={{ rotate: [0, 12, -12, 0], scale: [1, 1.1, 1] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  </motion.span>
                  <span className="text-[10px] font-semibold tracking-wider text-[#d9f7ce] sm:text-[11px]">
                    OWNER MOBILE · LIVE
                  </span>
                </div>
                <span className="relative overflow-hidden rounded-full bg-[#2b5b36] px-2 py-0.5 text-[9px] font-semibold text-[#d4f6c8] sm:text-[10px]">
                  <motion.span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                    animate={{ x: ["-120%", "120%"] }}
                    transition={{ duration: 2.1, repeat: Infinity, repeatDelay: 1.4 }}
                  />
                  <span className="relative">SYNCED</span>
                </span>
              </div>

              <div className="mt-2.5 flex items-end justify-between gap-3 sm:mt-3">
                <div>
                  <span className="text-[11px] text-white/65 sm:text-xs">
                    Today&apos;s Revenue
                  </span>
                  <motion.p
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.1, ease: EASE_OUT }}
                    className="text-lg font-semibold tabular-nums text-[#dff7d4] sm:text-xl"
                  >
                    ₹48,250
                  </motion.p>
                </div>

                {/* Live rising mini-chart matching the Owner's mobile screen */}
                <div className="flex h-9 items-end gap-1" aria-hidden="true">
                  {OWNER_BARS.map((pct, idx) => (
                    <motion.span
                      key={idx}
                      className="w-2 rounded-t-sm bg-gradient-to-t from-[#3f8f53] to-[#b5f2a8]"
                      initial={{ height: 0 }}
                      animate={{
                        height:
                          idx === OWNER_BARS.length - 1
                            ? [`${pct}%`, "100%", `${pct}%`]
                            : `${pct}%`,
                      }}
                      transition={
                        idx === OWNER_BARS.length - 1
                          ? {
                              height: {
                                duration: 1.8,
                                delay: 0.4,
                                repeat: Infinity,
                                ease: "easeInOut",
                              },
                            }
                          : { duration: 0.55, delay: 0.15 + idx * 0.08, ease: EASE_OUT }
                      }
                    />
                  ))}
                </div>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5 text-[9px] sm:mt-2.5 sm:text-[10px]">
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.18, ease: EASE_OUT }}
                  className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 sm:px-2.5"
                >
                  <p className="text-white/55">Kitchen Delays</p>
                  <p className="mt-0.5 font-semibold text-[#a8e69a]">0 Pending</p>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.28, ease: EASE_OUT }}
                  className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 sm:px-2.5"
                >
                  <p className="text-white/55">Bills Settled</p>
                  <p className="mt-0.5 font-semibold text-[#a8e69a]">100% Synced</p>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chapter 07B Grand Finale Bombay Desk Brand Logo End Card */}
        <AnimatePresence>
          {showFinaleCard && (
            <motion.div
              key="bombay-desk-finale"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
              className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#0f1611]/62 px-4 backdrop-blur-[5px] sm:px-6"
            >
              {/* Warm terracotta breathing aura matching the shard mark */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute h-72 w-72 rounded-full bg-[#E76B4D]/18 blur-3xl sm:h-[26rem] sm:w-[26rem]"
                animate={{ scale: [0.92, 1.1, 0.92], opacity: [0.42, 0.78, 0.42] }}
                transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
              />

              <motion.div
                initial={{ opacity: 0, scale: 0.93, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ duration: 0.52, ease: EASE_OUT }}
                className="relative flex max-h-[88dvh] w-full max-w-lg flex-col items-center overflow-y-auto rounded-3xl border border-[#E76B4D]/25 bg-[#141d17]/92 px-6 py-8 text-center shadow-[0_24px_80px_rgba(0,0,0,0.58)] backdrop-blur-xl sm:px-11 sm:py-11"
              >
                <FinaleLogoLockup language={language} />

                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.92, duration: 0.45, ease: EASE_OUT }}
                  className="mt-5 max-w-xs text-xs leading-5 text-white/75 sm:mt-6 sm:max-w-sm sm:text-sm sm:leading-6"
                >
                  {FINALE_COPY[language].description}
                </motion.p>

                <motion.button
                  type="button"
                  onClick={onReplay}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.08, type: "spring", stiffness: 320, damping: 24 }}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="group mt-6 inline-flex items-center gap-2 rounded-full border border-[#a8c48a]/45 bg-[#25422d] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#e6f9dc] transition-colors hover:bg-[#31583b] focus:outline-none sm:mt-7"
                >
                  <RotateCcw className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-rotate-180" />
                  <span>{FINALE_COPY[language].replay}</span>
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom HUD: Chapter Title + Synced Subtitle + Playback Controls */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: showFinaleCard ? 0 : 1, y: showFinaleCard ? 10 : 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
          className={`w-full max-w-xl ${showFinaleCard ? "pointer-events-none" : ""}`}
        >
          <AnimatePresence mode="wait">
            <motion.div key={`${language}-${chapter.id}`}>
              <div className="overflow-hidden">
                <motion.p
                  initial={{ opacity: 0, y: "100%" }}
                  animate={{ opacity: 1, y: "0%" }}
                  exit={{ opacity: 0, y: "-100%" }}
                  transition={{ duration: 0.36, ease: EASE_OUT }}
                  className={`mb-1.5 text-[10px] font-semibold tracking-[0.22em] sm:mb-2.5 sm:text-xs ${
                    isChaos ? "text-[#ff8661]" : "text-[#b8d49b]"
                  }`}
                >
                  {localizedChapter.eyebrow}
                </motion.p>
              </div>

              <div className="overflow-hidden">
                <motion.h2
                  initial={{ opacity: 0, y: "75%" }}
                  animate={{ opacity: 1, y: "0%" }}
                  exit={{ opacity: 0, y: "-65%" }}
                  transition={{ duration: 0.42, delay: 0.05, ease: EASE_OUT }}
                  className="max-w-lg text-xl font-semibold leading-[1.1] tracking-tight text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.35)] sm:text-3xl md:text-4xl lg:text-[3rem]"
                >
                  {localizedChapter.title}
                </motion.h2>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Synced Voiceover Subtitle Bar */}
          <div className="mt-2.5 min-h-[46px] max-w-lg sm:mt-4 sm:min-h-[54px]">
            <AnimatePresence mode="wait">
              {caption && (
                <motion.div
                  key={caption}
                  initial={{ opacity: 0, y: 10, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.99 }}
                  transition={{ duration: 0.28, ease: EASE_OUT }}
                  className={`inline-flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] leading-4 backdrop-blur-md sm:gap-2.5 sm:px-3.5 sm:py-2.5 sm:text-sm sm:leading-6 ${
                    isChaos
                      ? "border-[#ff6d45]/35 bg-[#24120e]/82 text-[#ffe5da]"
                      : "border-white/12 bg-[#141a15]/80 text-white/90"
                  }`}
                >
                  <span className="flex shrink-0 items-center gap-1">
                    <Mic
                      className={`mt-0.5 h-3.5 w-3.5 sm:mt-1 ${
                        voLive
                          ? isChaos
                            ? "text-[#ff8661]"
                            : "text-[#a8c48a]"
                          : "text-white/40"
                      }`}
                    />
                    <VoiceEqualizer active={voLive} isChaos={isChaos} />
                  </span>
                  <span>{caption}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Playback & Sound control bar */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, delay: 0.14, ease: EASE_OUT }}
            className="pointer-events-auto mt-3 flex w-full max-w-md items-center gap-2 rounded-full border border-white/12 bg-[#151a14]/85 px-2.5 py-1.5 backdrop-blur-md sm:mt-5 sm:gap-2.5 sm:px-3 sm:py-2"
          >
            <motion.button
              type="button"
              onClick={isEnded ? onReplay : onTogglePlay}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              aria-label={
                isEnded ? "Replay story" : isPlaying ? "Pause story" : "Play story"
              }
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
            </motion.button>

            <motion.button
              type="button"
              onClick={onToggleSound}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              aria-label={
                soundEnabled
                  ? "Mute voiceover and sound"
                  : "Enable voiceover and sound"
              }
              title={soundEnabled ? "Mute voiceover & SFX" : "Enable voiceover & SFX"}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors focus:outline-none ${
                soundEnabled && audioUnlocked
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
            </motion.button>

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
          </motion.div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}