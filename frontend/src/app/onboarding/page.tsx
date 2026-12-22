"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type Variants,
} from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Armchair,
  Check,
  CheckCircle2,
  ChevronDown,
  LoaderCircle,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  X,
  UtensilsCrossed,
  Settings2,
} from "lucide-react";

import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";
import { submitOnboarding } from "../../lib/api/onboarding";
import {
  DEFAULT_CATEGORY_NAMES,
  TABLE_SECTIONS,
  TABLE_SHAPES,
  nextTableNumber,
  tableLayout,
  type OnboardingPayload,
} from "../../lib/api/onboarding-schema";

import { useBranch } from "@/app/contexts/BranchContext";
import { SetupWelcome } from "@/components/onboarding/setup-welcome";
import type {
  SetupStage,
  SetupCreatedCounts,
  
} from "@/components/onboarding/setup-welcome";

type TableItem = {
  id: string; // UI only, never sent
  table_number: string;
  capacity: number;
  section: string;
  shape: string;
};

type CategoryItem = {
  id: string; // UI only, never sent
  name: string;
};

type MenuItem = {
  id: string; // UI only, never sent
  name: string;
  category: string; // name of a CategoryItem
  description: string;
  price: number;
  tax: number;
  type: string;
  available: boolean;
};

type StaffItem = {
  name: string;
  role: string;
  email: string;
  phone: string;
};

const STEPS = [
  { label: "Restaurant", icon: Store },
  { label: "Location", icon: MapPin },
  { label: "Business", icon: Settings2 },
  { label: "Tables", icon: Armchair },
  { label: "Menu", icon: UtensilsCrossed },
  { label: "Complete", icon: CheckCircle2 },
];

/* ============================================================
   MOTION SYSTEM
   One easing curve and a few shared variants drive the whole page.
   <MotionConfig reducedMotion="user"> strips movement for people
   who ask for less motion, so none of this needs per-element checks.
   ============================================================ */

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.08 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } },
};

/* headline lines slide up out of a mask */
const rise: Variants = {
  hidden: { y: "105%" },
  show: { y: 0, transition: { duration: 0.8, ease } },
};

/* the step body: direction-aware slide, then its fields stagger in */
const stepVariants: Variants = {
  hidden: (direction: number) => ({ opacity: 0, x: direction * 28 }),
  show: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.35,
      ease,
      staggerChildren: 0.05,
      delayChildren: 0.05,
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -20,
    transition: { duration: 0.18, ease },
  }),
};

/* the big "01 / 06" number rolls like a counter */
const counterVariants: Variants = {
  enter: (direction: number) => ({ y: direction > 0 ? "100%" : "-100%" }),
  center: { y: 0, transition: { duration: 0.35, ease } },
  exit: (direction: number) => ({
    y: direction > 0 ? "-100%" : "100%",
    transition: { duration: 0.25, ease },
  }),
};

const SHORT = "[@media(max-height:800px)]:hidden";
const VERY_SHORT = "[@media(max-height:680px)]:hidden";

function uid() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function OnboardingPage() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const { refreshBranches, setActiveBranch: setContextActiveBranch } = useBranch();
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showSetupWelcome, setShowSetupWelcome] = useState(false);
  const [setupStage, setSetupStage] =
    useState<SetupStage>("submitting");

  const [setupCreated, setSetupCreated] =
    useState<SetupCreatedCounts | undefined>(undefined);
  const [restaurantName, setRestaurantName] = useState("");
  const [restaurantType, setRestaurantType] = useState("Restaurant");
  const [restaurantPhone, setRestaurantPhone] = useState("");
  const [restaurantEmail, setRestaurantEmail] = useState("");

  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [country, setCountry] = useState("India");

  const [gstEnabled, setGstEnabled] = useState(false);
  const [gstNumber, setGstNumber] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [timezone, setTimezone] = useState("Asia/Kolkata");

  const [tables, setTables] = useState<TableItem[]>([
    { id: "t-1", table_number: "Table 1", capacity: 2, section: "Indoor", shape: "square" },
    { id: "t-2", table_number: "Table 2", capacity: 4, section: "Indoor", shape: "square" },
  ]);

  const [categories, setCategories] = useState<CategoryItem[]>(
    DEFAULT_CATEGORY_NAMES.map((name, index) => ({
      id: `c-${index}`,
      name,
    })),
  );
  const [newCategory, setNewCategory] = useState("");

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [staff] = useState<StaffItem[]>([]);
  const [onboardingRequestId, setOnboardingRequestId] = useState("");
  useEffect(() => {
    const storageKey = "bombay-desk:onboarding-request-id";

    try {
      let requestId = sessionStorage.getItem(storageKey);

      if (!requestId) {
        requestId = crypto.randomUUID();
        sessionStorage.setItem(storageKey, requestId);
      }

      setOnboardingRequestId(requestId);
    } catch (error) {
      console.error("Unable to initialize onboarding request ID:", error);
      setError("Unable to initialize restaurant setup. Please refresh and try again.");
    }
  }, []);
  function scrollListToEnd() {
    requestAnimationFrame(() => {
      const el = listRef.current;
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    });
  }



  function previousStep() {
    setError("");
    setDirection(-1);
    setStep((current) => Math.max(current - 1, 0));
  }

  function goToStep(index: number) {
    if (index < step && !loading) {
      setError("");
      setDirection(-1);
      setStep(index);
    }
  }

  function addTable() {
    setTables((current) => [
      ...current,
      {
        id: uid(),
        table_number: nextTableNumber(current.map((t) => t.table_number)),
        capacity: 4,
        section: "Indoor",
        shape: "square",
      },
    ]);
    scrollListToEnd();
  }

  function removeTable(id: string) {
    setTables((current) => current.filter((table) => table.id !== id));
  }

  function updateTable(
    id: string,
    field: keyof Omit<TableItem, "id">,
    value: string | number,
  ) {
    setTables((current) =>
      current.map((table) =>
        table.id === id ? { ...table, [field]: value } : table,
      ),
    );
  }

  function addCategory() {
    const name = newCategory.trim().replace(/\s+/g, " ");
    if (!name) return;

    if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      setError(`"${name}" is already a category.`);
      return;
    }

    setError("");
    setCategories((current) => [...current, { id: uid(), name }]);
    setNewCategory("");
  }

  function removeCategory(id: string) {
    const target = categories.find((c) => c.id === id);
    if (!target) return;

    const remaining = categories.filter((c) => c.id !== id);
    setCategories(remaining);

    // items that used it move to the first remaining category
    setMenuItems((current) =>
      current.map((entry) =>
        entry.category === target.name
          ? { ...entry, category: remaining[0]?.name ?? "" }
          : entry,
      ),
    );
  }

  function addMenuItem() {
    setMenuItems((current) => [
      ...current,
      {
        id: uid(),
        name: "",
        category: categories[0]?.name ?? "",
        description: "",
        price: 0,
        tax: 5,
        type: "veg",
        available: true,
      },
    ]);
    scrollListToEnd();
  }

  function removeMenuItem(id: string) {
    setMenuItems((current) => current.filter((entry) => entry.id !== id));
  }

  function updateMenuItem(
    id: string,
    field: keyof Omit<MenuItem, "id">,
    value: string | number | boolean,
  ) {
    setMenuItems((current) =>
      current.map((entry) =>
        entry.id === id ? { ...entry, [field]: value } : entry,
      ),
    );
  }
  function nextStep() {
    setError("");

    if (step === 0 && !restaurantName.trim()) {
      setError("Please enter your restaurant name.");
      return;
    }

    if (step === 1 && !city.trim()) {
      setError("Please enter your city.");
      return;
    }

    setDirection(1);
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  }



  async function handleComplete(event?: FormEvent) {
    event?.preventDefault();

    if (loading) return;

    try {
      setLoading(true);
      setError("");

      if (!onboardingRequestId) {
        throw new Error(
          "Restaurant setup is still initializing. Please refresh and try again.",
        );
      }

      setSetupStage("submitting");
      setSetupCreated(undefined);
      setShowSetupWelcome(true);

      const validMenuItems = menuItems.filter(
        (entry) => entry.name.trim() !== "",
      );

      const payload: OnboardingPayload = {
        onboardingRequestId,

        restaurant: {
          name: restaurantName.trim(),
          type: restaurantType.trim() || "Restaurant",
          phone: restaurantPhone.trim(),
          email: restaurantEmail.trim(),
        },

        location: {
          address: address.trim(),
          city: city.trim(),
          state: stateName.trim(),
          pincode: pincode.trim(),
          country: country.trim() || "India",
        },

        business: {
          gstEnabled,
          gstNumber: gstNumber.trim(),
          currency,
          timezone,
        },

        tables: tables.map((t, index) => ({
          table_number: t.table_number.trim(),
          capacity: t.capacity,
          section: t.section,
          shape: t.shape,
          ...tableLayout(index),
        })),

        menuCategories: categories.map((c, index) => ({
          name: c.name,
          description: null,
          sort_order: index,
          is_active: true,
        })),

        menuItems: validMenuItems.map(
          ({
            name,
            category,
            description,
            price,
            tax,
            type,
            available,
          }) => ({
            name: name.trim(),
            category,
            description,
            price,
            tax,
            type: type as "veg" | "non_veg" | "egg",
            available,
          }),
        ),

        staff: staff.filter(
          (member) => member.name.trim() !== "",
        ),
      };

      // Stage 1: Submit actual onboarding request.
      const result = await submitOnboarding(payload);

      if (!result.success) {
        throw new Error(
          result.message || "Unable to complete restaurant setup.",
        );
      }

      if (!result.branch?.id) {
        throw new Error(
          "Restaurant setup completed, but no branch ID was returned. Please contact support.",
        );
      }

      // Stage 2: Backend has confirmed successful onboarding.
      setSetupCreated(result.created);
      setSetupStage("server-confirmed");

      // Stage 3: Refresh the global branch context.
      setSetupStage("refreshing");

      await refreshBranches();

      await setContextActiveBranch(result.branch.id);

      // Save final welcome information.
      try {
        sessionStorage.setItem(
          "bombay-desk:onboarding-welcome",
          JSON.stringify({
            restaurantName:
              result.restaurant?.name || restaurantName.trim(),
            restaurantId: result.restaurant?.id,
            branchId: result.branch.id,
            branchName: result.branch.name || "Main Branch",
            city: city.trim(),
            tablesCount: result.created?.tables ?? 0,
            categoriesCount:
              result.created?.menuCategories ?? 0,
            menuItemCount: result.created?.menuItems ?? 0,
          }),
        );
      } catch (storageError) {
        console.error(
          "Unable to save onboarding welcome details:",
          storageError,
        );
      }

      // Stage 4: Everything required for the workspace is ready.
      setSetupStage("complete");

    } catch (err) {
      console.error("Onboarding failed:", err);

      setShowSetupWelcome(false);
      setSetupStage("submitting");
      setSetupCreated(undefined);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete onboarding.",
      );
    } finally {
      setLoading(false);
    }
  }



  const progress = ((step + 1) / STEPS.length) * 100;
  const continueLabel = step === 4 ? "Review setup" : "Continue";


  if (showSetupWelcome) {
    return (
      <SetupWelcome
        restaurantName={restaurantName}
        tables={tables.map((table) => ({
          table_number: table.table_number,
          shape: table.shape,
        }))}
        categories={categories.map(
          (category) => category.name,
        )}
        menuItemCount={menuItems.filter(
          (entry) => entry.name.trim() !== "",
        ).length}
        gstEnabled={gstEnabled}
        stage={setupStage}
        created={setupCreated}
        onFinished={() => {
          try {
            sessionStorage.removeItem(
              "bombay-desk:onboarding-request-id",
            );
          } catch (storageError) {
            console.error(
              "Unable to clear onboarding request ID:",
              storageError,
            );
          }

          router.replace("/onboarding/welcome");
          router.refresh();
        }}
      />
    );
  }
  return (
    <MotionConfig reducedMotion="user">
      <main className="flex h-dvh min-h-0 w-full overflow-hidden bg-[var(--bg)] text-[var(--ink)]">
        <div className="grid h-full min-h-0 w-full grid-cols-1 lg:grid-cols-[minmax(300px,0.78fr)_minmax(0,1.22fr)]">

          {/* BRAND PANEL */}
          <motion.aside
            variants={stagger}
            initial="hidden"
            animate="show"
            className="relative hidden min-h-0 flex-col justify-between gap-4 overflow-y-auto overflow-x-hidden border-r border-[var(--border)] bg-[var(--surface)] p-6 lg:flex xl:p-10"
          >
            {/* decorative ring: scales in once, then drifts very slowly */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1.4, ease }}
                className="absolute -bottom-40 -right-48 h-[440px] w-[440px]"
              >
                <motion.div
                  animate={reduceMotion ? undefined : { y: [0, -10, 0] }}
                  transition={{
                    duration: 9,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="h-full w-full rounded-full border border-[var(--border)] shadow-[0_0_0_45px_var(--accent-soft),0_0_0_90px_var(--surface)]"
                />
              </motion.div>
            </div>

            <motion.div
              variants={item}
              className="relative z-10 flex-shrink-0"
            >
              <Link href="/" className="inline-flex">
                <BombayDeskLogo />
              </Link>
            </motion.div>

            <motion.div
              variants={stagger}
              className="relative z-10 my-auto max-w-lg py-4"
            >
              <motion.span
                variants={item}
                className="block text-[10px] font-bold tracking-[0.2em] text-[var(--accent)]"
              >
                WELCOME TO BOMBAY DESK
              </motion.span>

              <h1 className="mt-4 font-serif text-[clamp(2.25rem,5.6vh,3.75rem)] font-medium leading-[1.04] tracking-tight text-[var(--ink)]">
                <span className="block overflow-hidden pb-1">
                  <motion.span variants={rise} className="block">
                    Your restaurant,
                  </motion.span>
                </span>
                <span className="block overflow-hidden pb-1">
                  <motion.em
                    variants={rise}
                    className="block font-normal text-[var(--accent)]"
                  >
                    without the chaos.
                  </motion.em>
                </span>
              </h1>

              <motion.p
                variants={item}
                className={`mt-5 max-w-md text-sm leading-7 text-[var(--muted)] ${VERY_SHORT}`}
              >
                Bring your billing, tables, menu, kitchen and daily
                operations together in one beautifully simple workspace.
              </motion.p>

              <div className={`mt-7 space-y-3 ${SHORT}`}>
                {[
                  "One connected restaurant workspace",
                  "POS-ready from your first day",
                  "Designed around everyday service",
                ].map((text) => (
                  <motion.div
                    key={text}
                    variants={item}
                    className="flex items-center gap-3 text-xs text-[var(--ink-secondary)]"
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-full border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Check size={13} />
                    </span>
                    {text}
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* FOUNDING 50 OFFER */}
            <motion.div
              variants={item}
              className="relative z-10 w-full flex-shrink-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Sparkles size={13} />
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
                    Founding 50
                  </span>
                </div>

                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[9px] font-bold text-[var(--accent)]">
                  LIMITED LAUNCH
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <h3 className="font-serif text-lg font-medium leading-tight text-[var(--ink)]">
                  Your first 12 months{" "}
                  <em className="font-normal text-[var(--accent)]">
                    are on us.
                  </em>
                </h3>

                <div className="shrink-0 text-right">
                  <span className="font-serif text-2xl font-medium text-[var(--ink)]">
                    <CountUp to={40} />
                    <span className="text-sm text-[var(--muted)]">/50</span>
                  </span>
                  <span className="block text-[9px] font-semibold text-[var(--accent)]">
                    JOINED
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3">
                <div
                  className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--surface)]"
                  role="progressbar"
                  aria-label="Founding 50 registrations"
                  aria-valuemin={0}
                  aria-valuemax={50}
                  aria-valuenow={40}
                >
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: "80%" }}
                    transition={{ duration: 1.2, delay: 0.5, ease }}
                    className="h-full rounded-full bg-[var(--accent)]"
                  />
                </div>

                <span className="shrink-0 text-[10px] font-semibold text-[var(--muted)]">
                  80%
                </span>
              </div>

              <div className="mt-2 flex justify-between text-[9px] text-[var(--muted)]">
                <span>40 restaurants joined</span>
                <span>10 spots remaining</span>
              </div>
            </motion.div>

            <motion.footer
              variants={item}
              className="relative z-10 flex flex-shrink-0 justify-between gap-3 border-t border-[var(--border)] pt-3 text-[9px] text-[var(--muted)]"
            >
              <span>© Bombay Desk</span>
              <span>Every table. Every operation. One Desk.</span>
            </motion.footer>
          </motion.aside>

          {/* MAIN PANEL */}
          <section className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-[var(--bg)]">
            <motion.div
              variants={stagger}
              initial="hidden"
              animate="show"
              className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col px-4 py-4 sm:px-8 sm:py-6 xl:px-12"
            >
              {/* MOBILE BRAND */}
              <motion.header
                variants={item}
                className="mb-3 flex flex-shrink-0 items-center justify-between lg:hidden"
              >
                <Link href="/" className="inline-flex">
                  <BombayDeskLogo />
                </Link>

                <span className="rounded-full border border-[var(--border)] bg-[var(--accent-soft)] px-3 py-2 text-[9px] font-bold tracking-wider text-[var(--accent)]">
                  FOUNDING 50
                </span>
              </motion.header>

              {/* PAGE HEADING */}
              <motion.div
                variants={item}
                className="flex flex-shrink-0 items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <span className="text-[9px] font-bold tracking-[0.2em] text-[var(--accent)]">
                    LET&apos;S GET YOU STARTED
                  </span>

                  <h2 className="mt-1 font-serif text-2xl font-medium tracking-tight sm:text-3xl">
                    Set up your restaurant.
                  </h2>

                  <p
                    className={`mt-1.5 hidden text-xs text-[var(--muted)] sm:block ${VERY_SHORT}`}
                  >
                    A few details now. A smoother service ahead.
                  </p>
                </div>

                <div className="flex flex-shrink-0 items-baseline gap-1 text-sm font-semibold text-[var(--muted)]">
                  <span className="relative inline-block h-9 w-[1.2em] overflow-hidden font-serif text-3xl leading-9 text-[var(--accent)]">
                    <AnimatePresence
                      initial={false}
                      custom={direction}
                    >
                      <motion.span
                        key={step}
                        custom={direction}
                        variants={counterVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        className="absolute inset-0 block"
                      >
                        {String(step + 1).padStart(2, "0")}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                  <span>/</span>
                  {String(STEPS.length).padStart(2, "0")}
                </div>
              </motion.div>

              {/* PROGRESS */}
              <motion.div
                variants={item}
                className="my-3 flex-shrink-0 sm:my-4"
              >
                <div className="h-[3px] overflow-hidden rounded-full bg-[var(--border)]">
                  <motion.div
                    className="h-full rounded-full bg-[var(--accent)]"
                    initial={false}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.5, ease }}
                  />
                </div>

                <motion.div
                  variants={stagger}
                  className="mt-3 grid grid-cols-6 gap-1 sm:gap-2"
                >
                  {STEPS.map((entry, index) => {
                    const Icon = entry.icon;
                    const active = index === step;
                    const complete = index < step;

                    return (
                      <motion.button
                        key={entry.label}
                        variants={item}
                        type="button"
                        disabled={index > step || loading}
                        onClick={() => goToStep(index)}
                        aria-label={`Step ${index + 1}: ${entry.label}`}
                        aria-current={active ? "step" : undefined}
                        className={`flex min-w-0 flex-col items-center gap-2 text-center text-[9px] font-semibold transition-colors sm:flex-row sm:text-[10px] ${active
                          ? "text-[var(--ink)]"
                          : complete
                            ? "text-[var(--ink-secondary)]"
                            : "text-[var(--muted)]"
                          }`}
                      >
                        <span className="relative flex-shrink-0">
                          {active && !reduceMotion && (
                            <motion.span
                              aria-hidden
                              className="absolute inset-0 rounded-full bg-[var(--accent)]"
                              initial={{ opacity: 0.35, scale: 1 }}
                              animate={{ opacity: 0, scale: 1.7 }}
                              transition={{
                                duration: 1.8,
                                repeat: Infinity,
                                ease: "easeOut",
                              }}
                            />
                          )}

                          <motion.span
                            animate={{ scale: active ? 1.08 : 1 }}
                            transition={{ duration: 0.3, ease }}
                            className={`relative grid h-7 w-7 place-items-center rounded-full border transition-colors ${active
                              ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                              : complete
                                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                                : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                              }`}
                          >
                            <AnimatePresence mode="wait" initial={false}>
                              <motion.span
                                key={complete ? "done" : "icon"}
                                initial={{ opacity: 0, scale: 0.4 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.4 }}
                                transition={{ duration: 0.15 }}
                                className="grid place-items-center"
                              >
                                {complete ? (
                                  <Check size={13} />
                                ) : (
                                  <Icon size={13} />
                                )}
                              </motion.span>
                            </AnimatePresence>
                          </motion.span>
                        </span>

                        <span className="hidden truncate sm:block">
                          {entry.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </motion.div>
              </motion.div>

              {/* FORM CARD: takes all remaining height; only its inner body scrolls */}
              <motion.div
                variants={item}
                className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--surface)] shadow-xl"
              >
                {/* error banner grows open and shakes once, so nothing jumps */}
                <AnimatePresence initial={false}>
                  {error && (
                    <motion.div
                      key="error"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25, ease }}
                      className="flex-shrink-0 overflow-hidden px-4 sm:px-6"
                    >
                      <motion.div
                        key={error}
                        role="alert"
                        animate={{ x: [0, -6, 6, -4, 4, 0] }}
                        transition={{ duration: 0.4, delay: 0.1 }}
                        className="mt-4 flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--err)]/30 bg-[var(--status-offline-bg)] px-4 py-2.5 text-xs text-[var(--err)]"
                      >
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-[var(--err)]/10 font-bold">
                          !
                        </span>
                        {error}
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence mode="wait" custom={direction}>
                  <motion.div
                    key={step}
                    custom={direction}
                    variants={stepVariants}
                    initial="hidden"
                    animate="show"
                    exit="exit"
                    className="flex min-h-0 flex-1 flex-col overflow-hidden p-4 sm:p-6"
                  >
                    {/* STEP 1: RESTAURANT */}
                    {step === 0 && (
                      <>
                        <StepIntro
                          number="01"
                          title="Tell us about your restaurant."
                          description="Let's start with the essentials. You can always update these details later."
                        />

                        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-4 pr-1">
                          <Field label="Restaurant name" required>
                            <input
                              autoFocus
                              value={restaurantName}
                              onChange={(e) => setRestaurantName(e.target.value)}
                              placeholder="e.g. Bombay Bistro"
                              className="app-control"
                            />
                          </Field>

                          <Field label="Restaurant type">
                            <SelectBox
                              value={restaurantType}
                              onChange={(e) => setRestaurantType(e.target.value)}

                            >
                              <option>Restaurant</option>
                              <option>Cafe</option>
                              <option>Bar</option>
                              <option>Cloud Kitchen</option>
                              <option>Bakery</option>
                              <option>QSR</option>
                              <option>Other</option>
                            </SelectBox>
                          </Field>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Field label="Contact phone">
                              <input
                                value={restaurantPhone}
                                onChange={(e) =>
                                  setRestaurantPhone(e.target.value)
                                }
                                placeholder="+91 98765 43210"
                                className="app-control"
                              />
                            </Field>

                            <Field label="Business email">
                              <input
                                type="email"
                                value={restaurantEmail}
                                onChange={(e) =>
                                  setRestaurantEmail(e.target.value)
                                }
                                placeholder="hello@restaurant.com"
                                className="app-control"
                              />
                            </Field>
                          </div>
                        </div>
                      </>
                    )}

                    {/* STEP 2: LOCATION */}
                    {step === 1 && (
                      <>
                        <StepIntro
                          number="02"
                          title="Where are you located?"
                          description="Add your primary restaurant address to configure your workspace."
                        />

                        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-4 pr-1">
                          <Field label="Street address">
                            <textarea
                              value={address}
                              onChange={(e) => setAddress(e.target.value)}
                              placeholder="Full restaurant address"
                              rows={2}
                              className="app-control app-textarea"
                            />
                          </Field>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Field label="City" required>
                              <input
                                autoFocus
                                value={city}
                                onChange={(e) => setCity(e.target.value)}
                                placeholder="Mumbai"
                                className="app-control"
                              />
                            </Field>

                            <Field label="State">
                              <input
                                value={stateName}
                                onChange={(e) => setStateName(e.target.value)}
                                placeholder="Maharashtra"
                                className="app-control"
                              />
                            </Field>

                            <Field label="Pincode">
                              <input
                                value={pincode}
                                onChange={(e) => setPincode(e.target.value)}
                                placeholder="400001"
                                className="app-control"
                              />
                            </Field>

                            <Field label="Country">
                              <input
                                value={country}
                                onChange={(e) => setCountry(e.target.value)}
                                className="app-control"
                              />
                            </Field>
                          </div>
                        </div>
                      </>
                    )}

                    {/* STEP 3: BUSINESS */}
                    {step === 2 && (
                      <>
                        <StepIntro
                          number="03"
                          title="Configure your business."
                          description="Choose the settings your billing and POS workspace will use."
                        />

                        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-4 pr-1">
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Field label="Currency">
                              <SelectBox
                                value={currency}
                                onChange={(e) => setCurrency(e.target.value)}

                              >
                                <option value="INR">INR — Indian Rupee</option>
                                <option value="USD">USD — US Dollar</option>
                                <option value="GBP">GBP — British Pound</option>
                                <option value="AED">AED — UAE Dirham</option>
                              </SelectBox>
                            </Field>

                            <Field label="Timezone">
                              <SelectBox
                                value={timezone}
                                onChange={(e) => setTimezone(e.target.value)}

                              >
                                <option value="Asia/Kolkata">Asia/Kolkata</option>
                                <option value="Asia/Dubai">Asia/Dubai</option>
                                <option value="Asia/Singapore">
                                  Asia/Singapore
                                </option>
                                <option value="Europe/London">
                                  Europe/London
                                </option>
                              </SelectBox>
                            </Field>
                          </div>

                          <motion.div
                            variants={item}
                            className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-raised)]"
                          >
                            <label className="flex cursor-pointer items-center gap-3 p-4">
                              <input
                                type="checkbox"
                                checked={gstEnabled}
                                onChange={(e) => setGstEnabled(e.target.checked)}
                                className="h-4 w-4 accent-[var(--accent)]"
                              />

                              <span className="min-w-0 flex-1">
                                <strong className="block text-sm font-semibold">
                                  GST registered
                                </strong>
                                <span className="mt-1 block text-xs text-[var(--muted)]">
                                  Enable GST information for your restaurant.
                                </span>
                              </span>
                            </label>

                            <AnimatePresence initial={false}>
                              {gstEnabled && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: "auto" }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.25, ease }}
                                  className="overflow-hidden px-4"
                                >
                                  <div className="pb-4">
                                    <Field animated={false} label="GST number">
                                      <input
                                        value={gstNumber}
                                        onChange={(e) =>
                                          setGstNumber(e.target.value)
                                        }
                                        placeholder="22AAAAA0000A1Z5"
                                        className="app-control"
                                      />
                                    </Field>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </motion.div>
                        </div>
                      </>
                    )}

                    {/* STEP 4: TABLES */}
                    {step === 3 && (
                      <>
                        <StepIntro
                          number="04"
                          title="Set up your tables."
                          description="Create your starting floor layout. You can edit it whenever you need."
                          action={
                            <button
                              type="button"
                              onClick={addTable}
                              className="app-button app-button-sm app-button-secondary"
                            >
                              <Plus size={15} />
                              Add table
                            </button>
                          }
                        />

                        <ListHeading
                          left="YOUR FLOOR PLAN"
                          right={`${tables.length} TABLES`}
                        />

                        <div
                          ref={listRef}
                          className="relative flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-1 pr-1"
                        >
                          <AnimatePresence initial={false} mode="popLayout">
                            {tables.map((table, index) => (
                              <motion.div
                                key={table.id}
                                layout="position"
                                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, x: -24, scale: 0.96 }}
                                transition={{ duration: 0.25, ease }}
                                className="grid flex-shrink-0 grid-cols-[24px_minmax(0,1fr)_32px] items-center gap-3 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-raised)] p-3"
                              >
                                <span className="font-mono text-xs font-bold text-[var(--accent)]">
                                  {String(index + 1).padStart(2, "0")}
                                </span>

                                <div className="grid min-w-0 grid-cols-2 gap-3 2xl:grid-cols-4">
                                  <Field
                                    animated={false}
                                    label="Table number"
                                    className="col-span-1"
                                  >
                                    <input
                                      value={table.table_number}
                                      onChange={(e) =>
                                        updateTable(
                                          table.id,
                                          "table_number",
                                          e.target.value,
                                        )
                                      }
                                      className="app-control"
                                    />
                                  </Field>

                                  <Field animated={false} label="Seats">
                                    <input
                                      type="number"
                                      min={1}
                                      step={1}
                                      value={table.capacity}
                                      onChange={(e) =>
                                        updateTable(
                                          table.id,
                                          "capacity",
                                          Number(e.target.value),
                                        )
                                      }
                                      className="app-control [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                    />
                                  </Field>

                                  <Field animated={false} label="Section">
                                    <SelectBox
                                      value={table.section}
                                      onChange={(e) =>
                                        updateTable(
                                          table.id,
                                          "section",
                                          e.target.value,
                                        )
                                      }

                                    >
                                      {TABLE_SECTIONS.map((section) => (
                                        <option key={section} value={section}>
                                          {section}
                                        </option>
                                      ))}
                                    </SelectBox>
                                  </Field>

                                  <Field animated={false} label="Shape">
                                    <SelectBox
                                      value={table.shape}
                                      onChange={(e) =>
                                        updateTable(
                                          table.id,
                                          "shape",
                                          e.target.value,
                                        )
                                      }

                                    >
                                      {TABLE_SHAPES.map((shape) => (
                                        <option key={shape} value={shape}>
                                          {shape.charAt(0).toUpperCase() +
                                            shape.slice(1)}
                                        </option>
                                      ))}
                                    </SelectBox>
                                  </Field>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => removeTable(table.id)}
                                  aria-label={`Remove ${table.table_number}`}
                                  className="app-icon-button text-[var(--muted)] hover:!text-[var(--err)]"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </motion.div>
                            ))}
                          </AnimatePresence>

                          {tables.length === 0 && (
                            <EmptyState
                              title="No tables added yet."
                              description="Add your first table to build your floor."
                              action="Add a table"
                              onClick={addTable}
                            />
                          )}
                        </div>
                      </>
                    )}

                    {/* STEP 5: MENU */}
                    {step === 4 && (
                      <>
                        <StepIntro
                          number="05"
                          title="Add your menu."
                          description="Set your categories, then add a few items. You can skip this and build your menu later."
                          action={
                            <button
                              type="button"
                              onClick={addMenuItem}
                              className="app-button app-button-sm app-button-secondary"
                            >
                              <Plus size={15} />
                              Add item
                            </button>
                          }
                        />

                        <ListHeading
                          left="MENU ITEMS"
                          right={`${menuItems.length} ITEMS ADDED`}
                        />

                        <div
                          ref={listRef}
                          className="relative flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-1 pr-1"
                        >
                          {/* CATEGORIES (menu_categories) */}
                          <div className="flex-shrink-0 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-raised)] p-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="mr-1 text-[9px] font-bold tracking-widest text-[var(--muted)]">
                                CATEGORIES
                              </span>

                              <AnimatePresence initial={false}>
                                {categories.map((category) => (
                                  <motion.span
                                    key={category.id}
                                    layout="position"
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    transition={{ duration: 0.18, ease }}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] py-1 pl-2.5 pr-1.5 text-xs text-[var(--ink-secondary)]"
                                  >
                                    {category.name}
                                    <button
                                      type="button"
                                      onClick={() => removeCategory(category.id)}
                                      aria-label={`Remove category ${category.name}`}
                                      className="grid h-4 w-4 place-items-center rounded text-[var(--muted)] hover:text-[var(--err)]"
                                    >
                                      <X size={11} />
                                    </button>
                                  </motion.span>
                                ))}
                              </AnimatePresence>
                            </div>

                            <div className="mt-2 flex gap-2">
                              <input
                                value={newCategory}
                                onChange={(e) => setNewCategory(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    addCategory();
                                  }
                                }}
                                placeholder="New category, e.g. Breads"
                                className="app-control"
                              />
                              <button
                                type="button"
                                onClick={addCategory}
                                className="app-button app-button-sm app-button-secondary flex-shrink-0"
                              >
                                <Plus size={15} />
                                Add
                              </button>
                            </div>
                          </div>

                          <AnimatePresence initial={false} mode="popLayout">
                            {menuItems.map((entry, index) => (
                              <motion.div
                                key={entry.id}
                                layout="position"
                                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, x: -24, scale: 0.96 }}
                                transition={{ duration: 0.25, ease }}
                                className="flex-shrink-0 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-raised)] p-4"
                              >
                                <div className="mb-3 flex items-center gap-3">
                                  <span className="font-mono text-xs font-bold text-[var(--accent)]">
                                    {String(index + 1).padStart(2, "0")}
                                  </span>

                                  <div className="min-w-0 flex-1">
                                    <strong className="block text-xs font-semibold">
                                      Menu item {index + 1}
                                    </strong>
                                    <span className="text-[10px] text-[var(--muted)]">
                                      Item details and pricing
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => removeMenuItem(entry.id)}
                                    className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--err)]"
                                  >
                                    Remove
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                  <Field
                                    animated={false}
                                    label="Item name"
                                    className="col-span-2 sm:col-span-1"
                                  >
                                    <input
                                      value={entry.name}
                                      onChange={(e) =>
                                        updateMenuItem(
                                          entry.id,
                                          "name",
                                          e.target.value,
                                        )
                                      }
                                      placeholder="Butter Chicken"
                                      className="app-control"
                                    />
                                  </Field>

                                  <Field
                                    animated={false}
                                    label="Category"
                                    className="col-span-2 sm:col-span-1"
                                  >
                                    <SelectBox
                                      value={entry.category}
                                      onChange={(e) =>
                                        updateMenuItem(
                                          entry.id,
                                          "category",
                                          e.target.value,
                                        )
                                      }

                                    >
                                      {categories.length === 0 && (
                                        <option value="">
                                          Add a category first
                                        </option>
                                      )}
                                      {categories.length > 0 &&
                                        entry.category === "" && (
                                          <option value="">
                                            Select a category
                                          </option>
                                        )}
                                      {categories.map((category) => (
                                        <option
                                          key={category.id}
                                          value={category.name}
                                        >
                                          {category.name}
                                        </option>
                                      ))}
                                    </SelectBox>
                                  </Field>

                                  <Field animated={false} label="Price">
                                    <input
                                      type="number"
                                      min={0}
                                      value={entry.price}
                                      onChange={(e) =>
                                        updateMenuItem(
                                          entry.id,
                                          "price",
                                          Number(e.target.value),
                                        )
                                      }
                                      className="app-control [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                    />
                                  </Field>

                                  <Field animated={false} label="Tax %">
                                    <input
                                      type="number"
                                      min={0}
                                      value={entry.tax}
                                      onChange={(e) =>
                                        updateMenuItem(
                                          entry.id,
                                          "tax",
                                          Number(e.target.value),
                                        )
                                      }
                                      className="app-control [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                    />
                                  </Field>

                                  <Field animated={false} label="Food type">
                                    <SelectBox
                                      value={entry.type}
                                      onChange={(e) =>
                                        updateMenuItem(
                                          entry.id,
                                          "type",
                                          e.target.value,
                                        )
                                      }

                                    >
                                      <option value="veg">Vegetarian</option>
                                      <option value="non_veg">
                                        Non-vegetarian
                                      </option>
                                      <option value="egg">Egg</option>
                                    </SelectBox>
                                  </Field>

                                  <Field animated={false} label="Description">
                                    <input
                                      value={entry.description}
                                      onChange={(e) =>
                                        updateMenuItem(
                                          entry.id,
                                          "description",
                                          e.target.value,
                                        )
                                      }
                                      placeholder="Short description"
                                      className="app-control"
                                    />
                                  </Field>
                                </div>

                                <label className="mt-3 flex cursor-pointer items-center gap-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-secondary)]">
                                  <input
                                    type="checkbox"
                                    checked={entry.available}
                                    onChange={(e) =>
                                      updateMenuItem(
                                        entry.id,
                                        "available",
                                        e.target.checked,
                                      )
                                    }
                                    className="h-4 w-4 accent-[var(--accent)]"
                                  />
                                  Available for orders
                                </label>
                              </motion.div>
                            ))}
                          </AnimatePresence>

                          {menuItems.length === 0 && (
                            <EmptyState
                              title="No menu items yet."
                              description="Add items now or create your menu later."
                              action="Add your first item"
                              onClick={addMenuItem}
                            />
                          )}
                        </div>
                      </>
                    )}

                    {/* STEP 6: COMPLETE
                        Outer box scrolls; the inner box uses m-auto so it is
                        centred when it fits and never clipped when it doesn't. */}
                    {step === 5 && (
                      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
                        <div className="m-auto flex w-full flex-col items-center py-2 text-center">
                          <motion.div
                            variants={item}
                            className="relative mb-4 grid h-12 w-12 flex-shrink-0 place-items-center"
                          >
                            {!reduceMotion && (
                              <motion.span
                                aria-hidden
                                className="absolute inset-0 rounded-full bg-[var(--accent)]"
                                initial={{ opacity: 0.3, scale: 1 }}
                                animate={{ opacity: 0, scale: 1.9 }}
                                transition={{
                                  duration: 2,
                                  repeat: Infinity,
                                  ease: "easeOut",
                                }}
                              />
                            )}
                            <motion.span
                              initial={{ scale: 0.6, rotate: -20 }}
                              animate={{ scale: 1, rotate: 0 }}
                              transition={{
                                type: "spring",
                                stiffness: 220,
                                damping: 14,
                                delay: 0.1,
                              }}
                              className="relative grid h-12 w-12 place-items-center rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)]"
                            >
                              <CheckCircle2 size={26} />
                            </motion.span>
                          </motion.div>

                          <motion.span
                            variants={item}
                            className="text-[9px] font-bold tracking-[0.2em] text-[var(--accent)]"
                          >
                            ONE LAST LOOK
                          </motion.span>

                          <motion.h3
                            variants={item}
                            className="mt-2 font-serif text-2xl font-medium leading-tight tracking-tight sm:text-3xl"
                          >
                            Your restaurant is
                            <br />
                            <em className="font-normal text-[var(--accent)]">
                              ready for Bombay Desk.
                            </em>
                          </motion.h3>

                          <motion.p
                            variants={item}
                            className="mt-2 max-w-md text-xs leading-6 text-[var(--muted)]"
                          >
                            Review your details before creating your
                            restaurant workspace.
                          </motion.p>

                          <motion.div
                            variants={item}
                            className="mt-4 flex w-full flex-shrink-0 items-center gap-3 rounded-[var(--radius-xl)] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3 text-left"
                          >
                            <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg bg-[var(--accent)]/10 text-[var(--accent)]">
                              <Sparkles size={17} />
                            </span>

                            <div className="min-w-0">
                              <span className="block text-[8px] font-bold tracking-widest text-[var(--accent)]">
                                FOUNDING 50 · LIMITED LAUNCH
                              </span>
                              <strong className="mt-1 block text-xs">
                                First 50 founders get 12 months free.
                              </strong>
                            </div>
                          </motion.div>

                          <div className="mt-3 grid w-full flex-shrink-0 grid-cols-2 gap-2 text-left">
                            <Summary
                              label="Restaurant"
                              value={restaurantName || "Not provided"}
                            />
                            <Summary
                              label="Location"
                              value={city || "Not provided"}
                            />
                            <Summary
                              label="Tables"
                              value={`${tables.length} tables`}
                            />
                            <Summary
                              label="Menu"
                              value={`${menuItems.length} items`}
                            />
                          </div>

                          <motion.button
                            variants={item}
                            type="button"
                            disabled={loading}
                            onClick={() => handleComplete()}
                            whileTap={{ scale: 0.98 }}
                            className="app-button app-button-primary group mt-4 min-h-11 w-full flex-shrink-0"
                          >
                            {loading ? (
                              <>
                                <LoaderCircle
                                  size={17}
                                  className="animate-spin"
                                />
                                Creating your restaurant...
                              </>
                            ) : (
                              <>
                                Create restaurant
                                <ArrowRight
                                  size={17}
                                  className="transition-transform duration-200 group-hover:translate-x-1"
                                />
                              </>
                            )}
                          </motion.button>

                          <motion.div
                            variants={item}
                            className="mt-3 flex flex-shrink-0 items-center justify-center gap-2 text-[9px] text-[var(--muted)]"
                          >
                            <ShieldCheck size={14} />
                            Your restaurant details will be submitted securely.
                          </motion.div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </motion.div>

              {/* NAVIGATION */}
              <motion.footer
                variants={item}
                className="mt-3 flex flex-shrink-0 items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={previousStep}
                  disabled={step === 0 || loading}
                  className="app-button app-button-secondary app-button-sm group"
                >
                  <ArrowLeft
                    size={15}
                    className="transition-transform duration-200 group-hover:-translate-x-0.5"
                  />
                  Back
                </button>

                <div className="flex items-center gap-3">
                  <span className="hidden items-center gap-2 text-[9px] text-[var(--muted)] sm:flex">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                    Setup details stay here as you continue
                  </span>

                  <AnimatePresence initial={false}>
                    {step < STEPS.length - 1 && (
                      <motion.button
                        key="continue"
                        type="button"
                        onClick={nextStep}
                        disabled={loading}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.2, ease }}
                        whileTap={{ scale: 0.97 }}
                        className="app-button app-button-primary app-button-sm group"
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.span
                            key={continueLabel}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.12 }}
                          >
                            {continueLabel}
                          </motion.span>
                        </AnimatePresence>
                        <ArrowRight
                          size={15}
                          className="transition-transform duration-200 group-hover:translate-x-0.5"
                        />
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>
              </motion.footer>

              <motion.footer
                variants={item}
                className={`mt-3 flex flex-shrink-0 justify-between text-[9px] text-[var(--muted)] lg:hidden ${VERY_SHORT}`}
              >
                <span>© Bombay Desk</span>
                <span>Restaurant operations, simplified.</span>
              </motion.footer>
            </motion.div>
          </section>
        </div>
      </main>
    </MotionConfig>
  );
}

/* ============================================================
   REUSABLE COMPONENTS
   ============================================================ */

/* counts up once on load */
function CountUp({ to, delay = 0.5 }: { to: number; delay?: number }) {
  const reduceMotion = useReducedMotion();
  const value = useMotionValue(reduceMotion ? to : 0);
  const rounded = useTransform(value, (latest) => Math.round(latest));

  useEffect(() => {
    if (reduceMotion) return;
    const controls = animate(value, to, {
      duration: 1.2,
      delay,
      ease: "easeOut",
    });
    return () => controls.stop();
  }, [value, to, delay, reduceMotion]);

  return <motion.span>{rounded}</motion.span>;
}

function StepIntro({
  number,
  title,
  description,
  action,
}: {
  number: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <motion.div
      variants={item}
      className="flex flex-shrink-0 items-start justify-between gap-3 border-b border-[var(--border)] pb-3"
    >
      <div className="flex min-w-0 gap-3">
        <span className="pt-1 font-mono text-[11px] font-bold text-[var(--accent)]">
          {number}
        </span>

        <div className="min-w-0">
          <h3 className="font-serif text-xl font-medium leading-tight tracking-tight sm:text-2xl">
            {title}
          </h3>

          <p className="mt-1 max-w-xl text-[11px] leading-5 text-[var(--muted)]">
            {description}
          </p>
        </div>
      </div>

      {action && <div className="flex-shrink-0">{action}</div>}
    </motion.div>
  );
}

function Field({
  label,
  required = false,
  className = "",
  animated = true,
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  /* false for fields that mount later (rows, GST box): they must not wait for a stagger signal */
  animated?: boolean;
  children: ReactNode;
}) {
  return (
    <motion.label
      variants={animated ? item : undefined}
      className={`app-field ${className}`}
    >
      <span className="app-label">
        {label}
        {required && <span className="ml-1 text-[var(--accent)]">*</span>}
      </span>
      {children}
    </motion.label>
  );
}

/* One dropdown for the whole app: native list, custom chevron with even spacing */
function SelectBox({ className = "", style, children, ...props }: ComponentProps<"select">) {
  return (
    <span className="relative block w-full min-w-0">
      <select
        {...props}
        className={`app-control w-full min-w-0 truncate [&>option]:bg-[var(--surface)] [&>option]:text-[var(--ink)] ${className}`}
        style={{
          appearance: "none",
          WebkitAppearance: "none",
          paddingRight: "2.5rem",
          ...style,
        }}
      >
        {children}
      </select>

      <ChevronDown
        size={16}
        aria-hidden
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
      />
    </span>
  );
}

function ListHeading({ left, right }: { left: string; right: string }) {
  return (
    <motion.div
      variants={item}
      className="mb-2 mt-3 flex flex-shrink-0 items-center justify-between gap-3 text-[9px] font-bold tracking-widest"
    >
      <span className="text-[var(--muted)]">{left}</span>
      <span className="text-[var(--accent)]">{right}</span>
    </motion.div>
  );
}

function EmptyState({
  title,
  description,
  action,
  onClick,
}: {
  title: string;
  description: string;
  action: string;
  onClick: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, ease }}
      className="flex min-h-36 flex-col items-center justify-center rounded-[var(--radius-xl)] border border-dashed border-[var(--border-strong)] bg-[var(--surface-raised)] p-6 text-center"
    >
      <span className="grid h-10 w-10 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
        <Plus size={18} />
      </span>

      <strong className="mt-3 font-serif text-lg font-medium">{title}</strong>

      <p className="mt-1 text-xs text-[var(--muted)]">{description}</p>

      <button
        type="button"
        onClick={onClick}
        className="mt-3 text-xs font-bold text-[var(--accent)] hover:text-[var(--accent-hover)]"
      >
        {action}
      </button>
    </motion.div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <motion.div
      variants={item}
      className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-raised)] p-3"
    >
      <span className="block text-[9px] font-bold uppercase tracking-wider text-[var(--muted)]">
        {label}
      </span>

      <strong className="mt-1 block truncate text-xs font-semibold">
        {value}
      </strong>
    </motion.div>
  );

}


