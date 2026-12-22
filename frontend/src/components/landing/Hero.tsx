"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  ArrowDown,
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
} from "lucide-react";

type Product = {
  id: string;
  name: string;
  price: number;
  category: "Starters" | "Main Course" | "Beverages" | "Desserts";
  image: string;
};

type LaunchOrigin = {
  x: number;
  y: number;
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
const LAUNCH_NAV_DELAY_MS = 560;
const LAUNCH_SAFETY_RESET_MS = 3500;
const emptySubscribe = () => () => {};

/* -------------------------------------------------------------------------- */
/*  Cinema Transition Overlay (expands from Watch 3D Story click coordinates) */
/* -------------------------------------------------------------------------- */

function StoryLaunchOverlay({
  origin,
  reduceMotion,
}: {
  origin: LaunchOrigin | null;
  reduceMotion: boolean;
}) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) return null;

  return createPortal(
    <AnimatePresence>
      {origin && (
        <motion.div
          key="story-launch-portal"
          role="status"
          aria-live="polite"
          aria-label="Opening Bombay Desk 3D Story"
          initial={
            reduceMotion
              ? { opacity: 0 }
              : {
                  opacity: 1,
                  clipPath: `circle(0px at ${origin.x}px ${origin.y}px)`,
                }
          }
          animate={
            reduceMotion
              ? { opacity: 1 }
              : {
                  opacity: 1,
                  clipPath: `circle(155vmax at ${origin.x}px ${origin.y}px)`,
                }
          }
          exit={{ opacity: 0 }}
          transition={
            reduceMotion
              ? { duration: 0.18 }
              : { duration: 0.62, ease: [0.22, 1, 0.36, 1] }
          }
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#121315] text-white"
        >
          {/* Ambient emerald cinema glow */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 0.85, scale: 1.05 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="pointer-events-none absolute h-72 w-72 rounded-full bg-[#76c786]/20 blur-[90px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.86, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.14, ease: EASE }}
            className="relative flex flex-col items-center text-center"
          >
            {/* Play emblem with expanding ring */}
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-[#a8c48a]/40 bg-[#1a281e] shadow-[0_12px_40px_rgba(118,199,134,0.28)]">
              {!reduceMotion && (
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-2xl border border-[#a8c48a]/60"
                  initial={{ scale: 1, opacity: 0.8 }}
                  animate={{ scale: 1.5, opacity: 0 }}
                  transition={{ duration: 0.85, repeat: Infinity, ease: "easeOut" }}
                />
              )}
              <Play size={22} fill="#a8c48a" className="ml-0.5 text-[#a8c48a]" />
            </div>

            <div className="mt-5 flex items-center gap-2">
              <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
                {[0, 1, 2].map((bar) => (
                  <motion.span
                    key={bar}
                    className="w-[2.5px] rounded-full bg-[#a8c48a]"
                    animate={
                      reduceMotion
                        ? { height: "8px" }
                        : {
                            height:
                              bar === 1
                                ? ["4px", "12px", "5px", "11px", "4px"]
                                : ["3px", "9px", "4px", "10px", "3px"],
                          }
                    }
                    transition={{
                      duration: 0.72 + bar * 0.1,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: bar * 0.08,
                    }}
                  />
                ))}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#b8d49b]">
                Opening 3D Story
              </span>
            </div>

            <p className="mt-1.5 font-mono text-[10px] tracking-[0.2em] text-white/45">
              EN · HI · MR
            </p>

            {/* Smooth loading sweep bar */}
            <div className="mt-5 h-[2px] w-40 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.56, ease: EASE }}
                className="h-full w-full origin-left bg-[#a8c48a]"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* -------------------------------------------------------------------------- */
/*  Hero Section                                                              */
/* -------------------------------------------------------------------------- */

export default function Hero() {
  const router = useRouter();
  const reduceMotion = useReducedMotion() ?? false;
  const sectionRef = useRef<HTMLElement>(null);
  const navTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const [launchOrigin, setLaunchOrigin] = useState<LaunchOrigin | null>(null);
  const [pulseKey, setPulseKey] = useState(0);

  // Scroll-linked parallax across the entire hero viewport exit
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.25,
  });

  // Parallax layers
  const orbTopY = useTransform(smoothScroll, [0, 1], [0, reduceMotion ? 0 : -95]);
  const orbBottomY = useTransform(smoothScroll, [0, 1], [0, reduceMotion ? 0 : 75]);
  const gridY = useTransform(smoothScroll, [0, 1], [0, reduceMotion ? 0 : 54]);
  const copyY = useTransform(smoothScroll, [0, 1], [0, reduceMotion ? 0 : -52]);
  const copyOpacity = useTransform(
    smoothScroll,
    [0, 0.72, 1],
    reduceMotion ? [1, 1, 1] : [1, 0.85, 0.22]
  );
  const cueOpacity = useTransform(smoothScroll, [0, 0.16], [1, 0]);

  useEffect(() => {
    router.prefetch("/story");

    const resetOnRestore = () => setLaunchOrigin(null);
    window.addEventListener("pageshow", resetOnRestore);

    return () => {
      window.removeEventListener("pageshow", resetOnRestore);
      if (navTimerRef.current !== null) window.clearTimeout(navTimerRef.current);
      if (safetyTimerRef.current !== null) window.clearTimeout(safetyTimerRef.current);
    };
  }, [router]);

  const handleWatchStory = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      // Preserve standard browser new-tab/modified-click behavior
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0
      ) {
        return;
      }

      event.preventDefault();
      if (launchOrigin) return;

      const rect = event.currentTarget.getBoundingClientRect();
      const x = event.clientX || rect.left + rect.width / 2;
      const y = event.clientY || rect.top + rect.height / 2;

      setPulseKey((prev) => prev + 1);
      setLaunchOrigin({ x, y });

      const delay = reduceMotion ? 160 : LAUNCH_NAV_DELAY_MS;
      navTimerRef.current = window.setTimeout(() => {
        router.push("/story");
      }, delay);

      // Guard against leaving the overlay visible if navigation is interrupted
      safetyTimerRef.current = window.setTimeout(() => {
        setLaunchOrigin(null);
      }, LAUNCH_SAFETY_RESET_MS);
    },
    [launchOrigin, reduceMotion, router]
  );

  const reveal = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 24 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <section
      ref={sectionRef}
      className="relative isolate min-h-[calc(100svh-72px)] overflow-hidden bg-[var(--bg)] font-sans"
    >
      {/* Ambient background with scroll-linked depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <motion.div
          style={{ y: orbTopY }}
          animate={
            reduceMotion
              ? undefined
              : {
                  x: [0, 24, 0],
                  scale: [1, 1.07, 1],
                }
          }
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -right-48 top-[-180px] h-[620px] w-[620px] rounded-full bg-[var(--accent-soft)] opacity-60 blur-[110px]"
        />

        <motion.div
          style={{ y: orbBottomY }}
          animate={reduceMotion ? undefined : { x: [0, -20, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-64 -left-48 h-[560px] w-[560px] rounded-full bg-[var(--accent-soft)] opacity-35 blur-[110px]"
        />

        <motion.div
          style={{
            y: gridY,
            backgroundImage:
              "radial-gradient(var(--border-strong) 1px, transparent 1px)",
            backgroundSize: "30px 30px",
            maskImage: "linear-gradient(to bottom, black 0%, transparent 80%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, transparent 80%)",
          }}
          className="absolute -inset-y-16 inset-x-0 opacity-[0.16]"
        />
      </div>

      <div className="mx-auto flex max-w-[var(--content-max-width)] items-center px-4 pb-16 pt-12 sm:px-6 sm:pb-20 lg:min-h-[calc(100svh-72px)] lg:px-8 lg:py-12">
        <div className="grid w-full items-center gap-14 lg:grid-cols-[0.82fr_1.18fr] lg:gap-10">
          {/* LEFT: Editorial hero with scroll parallax */}
          <motion.div
            style={{ y: copyY, opacity: copyOpacity }}
            initial="hidden"
            animate="visible"
            transition={{
              staggerChildren: reduceMotion ? 0 : 0.1,
              delayChildren: 0.08,
            }}
            className="relative z-10 mx-auto w-full max-w-[570px] lg:mx-0"
          >
            <motion.div variants={reveal} transition={{ duration: 0.7, ease: EASE }}>
              <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--surface)]/75 px-3.5 py-2 backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-45" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.17em] text-[var(--ink-secondary)]">
                  The restaurant operating system
                </span>
              </div>
            </motion.div>

            {/* Masked line-by-line headline reveal */}
            <h1 className="mt-8 text-[clamp(3.1rem,6.2vw,5.6rem)] font-bold leading-[0.98] tracking-[-0.075em] text-[var(--ink)]">
              <span className="block overflow-hidden pb-1">
                <motion.span
                  initial={{ y: reduceMotion ? 0 : "105%", opacity: reduceMotion ? 0 : 1 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.16, ease: EASE }}
                  className="block"
                >
                  Your restaurant.
                </motion.span>
              </span>

              <span className="block overflow-hidden pb-1.5">
                <motion.span
                  initial={{ y: reduceMotion ? 0 : "105%", opacity: reduceMotion ? 0 : 1 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.82, delay: 0.28, ease: EASE }}
                  className="relative inline-block text-[var(--accent)]"
                >
                  In perfect
                  <motion.span
                    aria-hidden="true"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.95, delay: 0.78, ease: EASE }}
                    className="absolute -bottom-0.5 left-0 h-[5px] w-full origin-left rounded-full bg-[var(--accent)]/28"
                  />
                </motion.span>
              </span>

              <span className="block overflow-hidden">
                <motion.span
                  initial={{ y: reduceMotion ? 0 : "105%", opacity: reduceMotion ? 0 : 1 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.4, ease: EASE }}
                  className="block text-[var(--ink)]"
                >
                  sync.
                </motion.span>
              </span>
            </h1>

            <motion.p
              variants={reveal}
              transition={{ duration: 0.75, ease: EASE }}
              className="mt-7 max-w-[455px] text-[15px] leading-[1.85] text-[var(--muted)] sm:text-base"
            >
              From the first order to the final bill, bring your entire
              restaurant operation together in one simple, seamless workspace.
            </motion.p>

            {/* Actions */}
            <motion.div
              variants={reveal}
              transition={{ duration: 0.75, ease: EASE }}
              className="mt-9 flex flex-wrap items-center gap-3"
            >
              {/* Primary CTA */}
              <motion.div
                whileHover={reduceMotion ? undefined : { y: -2 }}
                whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              >
                <Link
                  href="/register"
                  className="group relative inline-flex h-[52px] items-center gap-3 overflow-hidden rounded-[var(--radius-button)] bg-[var(--accent)] px-6 text-sm font-bold text-[var(--ink)] shadow-[0_8px_28px_-12px_var(--accent)] transition-shadow duration-300 hover:shadow-[0_14px_34px_-12px_var(--accent)]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                  />
                  <span className="relative">Get Started</span>
                  <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-black/10 transition-transform duration-300 group-hover:translate-x-1">
                    <ArrowRight size={15} />
                  </span>
                </Link>
              </motion.div>

              {/* Animated Watch 3D Story Button */}
              <motion.div
                whileHover={reduceMotion ? undefined : { y: -2 }}
                whileTap={reduceMotion ? undefined : { scale: 0.95 }}
              >
                <Link
                  href="/story"
                  onClick={handleWatchStory}
                  onMouseEnter={() => router.prefetch("/story")}
                  className="group relative inline-flex h-[52px] items-center gap-3 overflow-hidden rounded-[var(--radius-button)] border border-[var(--border-strong)] bg-[var(--surface)]/85 px-5 text-sm font-semibold text-[var(--ink)] backdrop-blur-sm transition-colors duration-300 hover:border-[var(--accent)] hover:bg-[var(--surface)]"
                >
                  {/* Hover sheen */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[var(--accent)]/12 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                  />

                  {/* Click ripple burst */}
                  <AnimatePresence>
                    {pulseKey > 0 && (
                      <motion.span
                        key={pulseKey}
                        aria-hidden="true"
                        initial={{ scale: 0.2, opacity: 0.55 }}
                        animate={{ scale: 2.8, opacity: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.55, ease: EASE }}
                        className="pointer-events-none absolute left-6 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)]/35"
                      />
                    )}
                  </AnimatePresence>

                  {/* Pulsing Play icon badge */}
                  <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)] transition-transform duration-300 group-hover:scale-110">
                    {!reduceMotion && (
                      <motion.span
                        aria-hidden="true"
                        animate={{ scale: [1, 1.55], opacity: [0.55, 0] }}
                        transition={{
                          duration: 2.1,
                          repeat: Infinity,
                          ease: "easeOut",
                        }}
                        className="absolute inset-0 rounded-full border border-[var(--accent)]/60"
                      />
                    )}
                    <Play
                      size={12}
                      fill="currentColor"
                      className={`relative ml-0.5 transition-transform duration-300 ${
                        launchOrigin ? "scale-125" : "group-hover:scale-105"
                      }`}
                    />
                  </span>

                  <span className="relative">Watch 3D Story</span>

                  <span className="relative hidden rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-[var(--subtle)] transition-colors duration-300 group-hover:border-[var(--accent)]/40 group-hover:text-[var(--accent)] sm:inline">
                    EN · HI · MR
                  </span>
                </Link>
              </motion.div>
            </motion.div>

            {/* Trust notes */}
            <motion.div
              variants={reveal}
              transition={{ duration: 0.75, ease: EASE }}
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

            {/* Bottom signature */}
            <motion.div
              variants={reveal}
              transition={{ duration: 0.75, ease: EASE }}
              className="mt-12 hidden items-center gap-3 lg:flex"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.8, delay: 0.85, ease: EASE }}
                className="h-px w-10 origin-left bg-[var(--border-strong)]"
              />
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--subtle)]">
                Built for the rhythm of restaurants
              </span>
            </motion.div>
          </motion.div>

          {/* RIGHT: Scroll-linked animated product experience */}
          <DashboardVisual
            reduceMotion={reduceMotion}
            scrollProgress={smoothScroll}
          />
        </div>
      </div>

      {/* Scroll indicator fading out smoothly as the user starts scrolling */}
      <motion.div
        style={{ opacity: cueOpacity }}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-5 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--subtle)] sm:flex"
      >
        <span>Scroll to explore</span>
        <motion.span
          animate={reduceMotion ? undefined : { y: [0, 4, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        >
          <ArrowDown size={13} />
        </motion.span>
      </motion.div>

      {/* Fullscreen radial transition into /story */}
      <StoryLaunchOverlay origin={launchOrigin} reduceMotion={reduceMotion} />
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Interactive POS Product Preview (with scroll-linked depth)                */
/* -------------------------------------------------------------------------- */

function DashboardVisual({
  reduceMotion,
  scrollProgress,
}: {
  reduceMotion: boolean;
  scrollProgress: MotionValue<number>;
}) {
  const [selectedCategory, setSelectedCategory] =
    useState<(typeof CATEGORIES)[number]>("All");

  const [cart, setCart] = useState<Record<string, number>>({
    "paneer-tikka": 1,
    "butter-chicken": 1,
  });

  // Layered scroll-linked parallax for mockup + floating status cards
  const windowY = useTransform(scrollProgress, [0, 1], [0, reduceMotion ? 0 : -34]);
  const windowScale = useTransform(
    scrollProgress,
    [0, 1],
    [1, reduceMotion ? 1 : 0.95]
  );
  const windowRotateX = useTransform(
    scrollProgress,
    [0, 1],
    [0, reduceMotion ? 0 : 6]
  );
  const ticketScrollY = useTransform(
    scrollProgress,
    [0, 1],
    [0, reduceMotion ? 0 : -88]
  );
  const ticketRotate = useTransform(
    scrollProgress,
    [0, 1],
    [0, reduceMotion ? 0 : 4]
  );
  const tableScrollY = useTransform(
    scrollProgress,
    [0, 1],
    [0, reduceMotion ? 0 : -48]
  );
  const tableRotate = useTransform(
    scrollProgress,
    [0, 1],
    [0, reduceMotion ? 0 : -3.5]
  );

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
    [cart]
  );

  const totalItems = cartEntries.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cartEntries.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + tax;

  return (
    <motion.div
      id="product"
      initial={{
        opacity: 0,
        y: reduceMotion ? 0 : 42,
        rotateX: reduceMotion ? 0 : 6,
      }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 1.0, delay: 0.22, ease: EASE }}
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

      {/* Main product window with scroll depth */}
      <motion.div
        style={{
          y: windowY,
          scale: windowScale,
          rotateX: windowRotateX,
          transformStyle: "preserve-3d",
        }}
        whileHover={reduceMotion ? undefined : { rotateY: -1.1, y: -4 }}
        transition={{ duration: 0.45, ease: EASE }}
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
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--ok)] opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--ok)]" />
            </span>
            <span className="font-mono text-[9px] text-[var(--subtle)]">
              app.bombaydesk.in
            </span>
          </div>

          <span className="text-[9px] font-semibold uppercase tracking-wider text-[var(--subtle)]">
            Live Preview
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
                  initial={{ opacity: 0, x: reduceMotion ? 0 : -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    delay: reduceMotion ? 0 : 0.28 + index * 0.045,
                    duration: 0.36,
                    ease: EASE,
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

            {/* Category filters with sliding spring active pill */}
            <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
              {CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`relative shrink-0 rounded-full border px-2.5 py-1.5 text-[9px] font-semibold transition-colors duration-200 ${
                      active
                        ? "border-[var(--accent)] text-[var(--ink)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="hero-category-pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full bg-[var(--accent)] shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{category}</span>
                  </button>
                );
              })}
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
                        initial={{ opacity: 0, y: 14, scale: 0.96 }}
                        whileInView={{ opacity: 1, y: 0, scale: 1 }}
                        viewport={{ once: true, amount: 0.15 }}
                        exit={{ opacity: 0, scale: 0.92 }}
                        transition={{
                          duration: 0.35,
                          delay: reduceMotion ? 0 : index * 0.04,
                          ease: EASE,
                        }}
                        whileHover={reduceMotion ? undefined : { y: -3 }}
                        whileTap={reduceMotion ? undefined : { scale: 0.96 }}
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
                              initial={{ scale: 0.45, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{
                                type: "spring",
                                stiffness: 450,
                                damping: 20,
                              }}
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
                  <div className="relative">
                    <ShoppingCart size={14} className="text-[var(--accent)]" />
                    {totalItems > 0 && (
                      <motion.span
                        key={totalItems}
                        initial={{ scale: 0.6 }}
                        animate={{ scale: 1 }}
                        className="absolute -right-2 -top-2 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[var(--ink)] px-1 text-[7px] font-bold text-[var(--bg)]"
                      >
                        {totalItems}
                      </motion.span>
                    )}
                  </div>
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
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={total}
                        initial={{ y: 5, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -4, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                      >
                        ₹{total}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                </div>

                <div className="mt-3 flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] text-[9px] font-bold text-[var(--ink)]">
                  <Check size={11} />
                  {totalItems > 0 ? "Order ready to send" : "Add items to send"}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Floating kitchen ticket with independent scroll parallax */}
      <motion.div
        style={{ y: ticketScrollY, rotate: ticketRotate }}
        initial={{ opacity: 0, x: 35, y: 12 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 0.72, delay: 0.75, ease: EASE }}
        className="absolute -right-3 -top-8 z-20 hidden w-[192px] sm:block lg:-right-8"
      >
        <motion.div
          animate={reduceMotion ? undefined : { y: [0, -9, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 shadow-[0_18px_45px_-20px_rgba(20,40,25,0.35)]"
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
              animate={reduceMotion ? undefined : { opacity: [1, 0.35, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="h-1.5 w-1.5 rounded-full bg-[var(--warn)]"
            />
            <span className="text-[8px] font-medium text-[var(--muted)]">
              Sent to kitchen
            </span>
          </div>
        </motion.div>
      </motion.div>

      {/* Floating table status with independent scroll parallax */}
      <motion.div
        style={{ y: tableScrollY, rotate: tableRotate }}
        initial={{ opacity: 0, x: -28, y: 16 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 0.72, delay: 0.92, ease: EASE }}
        className="absolute -bottom-7 -left-3 z-20 hidden w-[184px] sm:block lg:-left-8"
      >
        <motion.div
          animate={reduceMotion ? undefined : { y: [0, 8, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 shadow-[0_18px_45px_-20px_rgba(20,40,25,0.35)]"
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
                <p className="text-[8px] text-[var(--subtle)]">Dining floor</p>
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
      </motion.div>

      {/* Subtle bottom glow */}
      <motion.div
        aria-hidden="true"
        animate={
          reduceMotion
            ? undefined
            : { opacity: [0.25, 0.55, 0.25], scale: [0.95, 1.05, 0.95] }
        }
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -bottom-16 left-1/2 -z-10 h-36 w-3/4 -translate-x-1/2 rounded-full bg-[var(--accent)]/15 blur-[55px]"
      />
    </motion.div>
  );
}