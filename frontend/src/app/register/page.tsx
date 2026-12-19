
"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { registerUser } from "@/lib/auth/register";
import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";

const features = [
  {
    number: "01",
    title: "Front of House",
    description: "Orders, tables, billing and payments",
  },
  {
    number: "02",
    title: "Kitchen Operations",
    description: "Kitchen workflow and order coordination",
  },
  {
    number: "03",
    title: "Business Management",
    description: "Inventory, staff and business insights",
  },
];

const steps = [
  { number: "01", title: "Your details" },
  { number: "02", title: "Secure account" },
  { number: "03", title: "Get started" },
];

export default function RegisterPage() {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  const [step, setStep] = useState(1);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    agree: false,
  });

  const fadeTransition = {
    duration: shouldReduceMotion ? 0 : 0.5,
    ease: [0.22, 1, 0.36, 1] as const,
  };

  const updateForm = (
    field: keyof typeof form,
    value: string | boolean,
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const validateStep = () => {
    setError("");

    if (step === 1) {
      if (!form.firstName.trim() || !form.lastName.trim()) {
        setError("Please enter your first and last name.");
        return false;
      }

      const email = form.email.trim();

      if (!email) {
        setError("Please enter your email address.");
        return false;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError("Please enter a valid email address.");
        return false;
      }
    }

    if (step === 2) {
      if (form.password.length < 8) {
        setError("Password must be at least 8 characters.");
        return false;
      }

      if (form.password !== form.confirmPassword) {
        setError("Passwords do not match.");
        return false;
      }
    }

    return true;
  };

  const handleNext = () => {
    if (!validateStep()) return;

    setError("");
    setStep((current) => Math.min(current + 1, 3));
  };

  const handleBack = () => {
    setError("");
    setStep((current) => Math.max(current - 1, 1));
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.agree) {
      setError("Please accept the Terms of Service and Privacy Policy.");
      return;
    }

    try {
      setLoading(true);

      const fullName =
        `${form.firstName.trim()} ${form.lastName.trim()}`.trim();

      const data = await registerUser({
        name: fullName,
        email: form.email.trim(),
        password: form.password,
      });

      if (!data.user) {
        throw new Error(
          "Account could not be created. Please try again.",
        );
      }

      if (!data.session) {
        setSuccess(
          "Account created successfully. Please check your email to verify your account.",
        );

        setForm({
          firstName: "",
          lastName: "",
          email: "",
          password: "",
          confirmPassword: "",
          agree: false,
        });

        setStep(1);
        return;
      }

      router.push("/onboarding");
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong while creating your account.";

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "h-[44px] w-full rounded-[var(--radius-input)] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] text-[var(--ink)] outline-none transition placeholder:text-[var(--subtle)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15 disabled:opacity-50";

  const labelClass =
    "text-[12px] font-semibold text-[var(--ink-secondary)]";

  return (
    <main className="h-[100dvh] overflow-hidden bg-[var(--bg)] text-[var(--ink)] lg:grid lg:grid-cols-[1fr_1fr]">

      {/* BRAND PANEL */}
      <motion.section
        initial={shouldReduceMotion ? false : { opacity: 0, x: -28 }}
        animate={{ opacity: 1, x: 0 }}
        transition={fadeTransition}
        className="relative hidden h-[100dvh] flex-col justify-between overflow-hidden border-r border-[var(--border)] bg-[var(--surface)] p-8 xl:flex 2xl:p-12"
      >
        {/* Background rings */}
        <motion.div
          animate={shouldReduceMotion ? {} : { rotate: 360 }}
          transition={{
            duration: 90,
            repeat: Infinity,
            ease: "linear",
          }}
          className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full border border-[var(--border)]"
        />

        <motion.div
          animate={shouldReduceMotion ? {} : { rotate: -360 }}
          transition={{
            duration: 110,
            repeat: Infinity,
            ease: "linear",
          }}
          className="pointer-events-none absolute -right-20 -top-20 h-[360px] w-[360px] rounded-full border border-[var(--border)]"
        />

        {/* Logo */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...fadeTransition, delay: 0.15 }}
          className="relative z-10"
        >
          <Link href="/" className="flex w-fit items-center">
            <BombayDeskLogo />
          </Link>
        </motion.div>

        {/* Brand content */}
        <div className="relative z-10 my-auto max-w-[540px] py-8">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...fadeTransition, delay: 0.2 }}
            className="mb-6 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            Start your journey
          </motion.div>

          <motion.h1
            initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...fadeTransition, delay: 0.3 }}
            className="text-[clamp(3rem,5vw,5rem)] font-bold leading-[1.05] tracking-[-0.065em]"
          >
            Everything
            <br />
            starts with
            <br />
            <span className="text-[var(--accent)]">One Desk.</span>
          </motion.h1>

          <motion.p
            initial={shouldReduceMotion ? false : { opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...fadeTransition, delay: 0.4 }}
            className="mt-6 max-w-[420px] text-[14px] leading-7 text-[var(--muted)]"
          >
            Create your Bombay Desk account and build a
            smarter way to manage your restaurant.
            From the first order to the final report,
            everything works together.
          </motion.p>

          {/* Features */}
          <motion.div className="mt-7 border-y border-[var(--border)]">
            {features.map((item, index) => (
              <motion.div
                key={item.number}
                initial={
                  shouldReduceMotion
                    ? false
                    : { opacity: 0, x: -14 }
                }
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  ...fadeTransition,
                  delay: shouldReduceMotion ? 0 : 0.45 + index * 0.12,
                }}
                whileHover={
                  shouldReduceMotion ? undefined : { x: 5 }
                }
                className="group flex items-center gap-5 border-b border-[var(--border)] py-3 last:border-b-0"
              >
                <span className="font-mono text-[11px] text-[var(--accent)]">
                  {item.number}
                </span>

                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
                    {item.title}
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--muted)]">
                    {item.description}
                  </div>
                </div>

                <ArrowRight
                  size={16}
                  className="ml-auto shrink-0 text-[var(--subtle)] transition group-hover:translate-x-1 group-hover:text-[var(--accent)]"
                />
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between border-t border-[var(--border)] pt-4 text-[10px] text-[var(--muted)]">
          <span>© {new Date().getFullYear()} Bombay Desk</span>
          <span>Built for better restaurant operations.</span>
        </div>
      </motion.section>

      {/* REGISTER AREA */}
      <section className="relative flex h-[100dvh] min-h-0 flex-col justify-center overflow-hidden px-5 py-4 sm:px-10 lg:px-12 xl:px-12 2xl:px-20">

        {/* Desktop login link */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...fadeTransition, delay: 0.25 }}
          className="absolute right-6 top-6 z-20 hidden xl:block 2xl:right-20"
        >
          <motion.div
            whileHover={shouldReduceMotion ? undefined : { y: -2 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
          >
            <Link
              href="/login"
              className="group inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-[12px] font-medium text-[var(--muted)] transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
            >
              Already registered?
              <span className="font-semibold text-[var(--accent)]">
                Sign in
              </span>
              <ArrowRight
                size={14}
                className="text-[var(--accent)] transition-transform group-hover:translate-x-1"
              />
            </Link>
          </motion.div>
        </motion.div>

        {/* Mobile logo */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={fadeTransition}
          className="mx-auto mb-4 flex w-full max-w-[440px] items-center justify-between xl:hidden"
        >
          <Link href="/" className="flex items-center">
            <BombayDeskLogo />
          </Link>

          <Link
            href="/login"
            className="text-xs font-semibold text-[var(--accent)]"
          >
            Sign in
          </Link>
        </motion.div>

        {/* Main content */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...fadeTransition, delay: 0.12 }}
          className="mx-auto w-full max-w-[440px]"
        >

          {/* Heading */}
          <div className="mb-5">
            <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
              <span className="h-px w-6 bg-[var(--accent)]" />
              Create your account
            </div>

            <h2 className="text-[28px] font-bold tracking-[-0.045em] sm:text-[32px]">
              Let's get started.
            </h2>

            <p className="mt-1 text-[12px] text-[var(--muted)]">
              Three quick steps to your restaurant workspace.
            </p>
          </div>

          {/* Step indicator */}
          <div className="mb-5">
            <div className="mb-3 flex items-center justify-between">
              {steps.map((item, index) => {
                const active = step === index + 1;
                const completed = step > index + 1;

                return (
                  <div
                    key={item.number}
                    className="flex items-center gap-2"
                  >
                    <motion.div
                      animate={{
                        scale: active ? 1.08 : 1,
                        backgroundColor:
                          completed || active
                            ? "var(--accent)"
                            : "var(--surface-raised)",
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] text-[10px] font-bold"
                      style={{
                        color:
                          completed || active
                            ? "var(--accent-foreground)"
                            : "var(--muted)",
                      }}
                    >
                      {completed ? <Check size={13} /> : item.number}
                    </motion.div>

                    <span
                      className={`hidden text-[10px] font-semibold sm:block ${
                        active
                          ? "text-[var(--ink)]"
                          : "text-[var(--muted)]"
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="h-1 overflow-hidden rounded-full bg-[var(--surface-raised)]">
              <motion.div
                className="h-full rounded-full bg-[var(--accent)]"
                animate={{ width: `${(step / 3) * 100}%` }}
                transition={{ duration: 0.45, ease: "easeInOut" }}
              />
            </div>
          </div>

          {/* Registration card */}
          <div className="rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[0_20px_70px_rgba(0,0,0,0.14)] sm:p-5">

            {/* Card header */}
            <div className="mb-4 flex items-center justify-between">
              <div>
                <div className="text-[13px] font-semibold">
                  {steps[step - 1].title}
                </div>
                <div className="mt-1 text-[11px] text-[var(--muted)]">
                  Step {step} of 3
                </div>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--accent)]">
                {step === 1 && <User size={17} />}
                {step === 2 && <LockKeyhole size={17} />}
                {step === 3 && <Check size={17} />}
              </div>
            </div>

            {/* Error */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  key="error"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  role="alert"
                  className="mb-4 rounded-[var(--radius-control)] border border-[var(--err)]/30 bg-[var(--status-offline-bg)] px-3 py-2.5 text-[11px] leading-5 text-[var(--err)]"
                >
                  {error}
                </motion.div>
              )}

              {success && (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="status"
                  className="mb-4 rounded-[var(--radius-control)] border border-[var(--ok)]/30 bg-[var(--surface-raised)] px-3 py-3 text-[12px] leading-5 text-[var(--ok)]"
                >
                  {success}
                </motion.div>
              )}
            </AnimatePresence>

            <form
              onSubmit={handleSubmit}
              className="flex flex-col"
            >
              {/* STEP CONTENT */}
              <div className="relative min-h-[285px] sm:min-h-[290px]">
                <AnimatePresence mode="wait" initial={false}>
                  {step === 1 && (
                    <motion.div
                      key="step-one"
                      initial={
                        shouldReduceMotion
                          ? false
                          : { opacity: 0, x: 24 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      exit={
                        shouldReduceMotion
                          ? {}
                          : { opacity: 0, x: -24 }
                      }
                      transition={fadeTransition}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <label htmlFor="firstName" className={labelClass}>
                            First name
                          </label>
                          <div className="relative">
                            <User
                              size={15}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                            />
                            <input
                              id="firstName"
                              type="text"
                              autoComplete="given-name"
                              placeholder="John"
                              disabled={loading}
                              value={form.firstName}
                              onChange={(e) =>
                                updateForm("firstName", e.target.value)
                              }
                              className={`${inputClass} pl-9`}
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label htmlFor="lastName" className={labelClass}>
                            Last name
                          </label>
                          <input
                            id="lastName"
                            type="text"
                            autoComplete="family-name"
                            placeholder="Doe"
                            disabled={loading}
                            value={form.lastName}
                            onChange={(e) =>
                              updateForm("lastName", e.target.value)
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label htmlFor="email" className={labelClass}>
                          Work email
                        </label>
                        <div className="relative">
                          <Mail
                            size={16}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                          />
                          <input
                            id="email"
                            type="email"
                            autoComplete="email"
                            placeholder="you@restaurant.com"
                            disabled={loading}
                            value={form.email}
                            onChange={(e) =>
                              updateForm("email", e.target.value)
                            }
                            className={`${inputClass} pl-10`}
                          />
                        </div>
                      </div>

                      <div className="rounded-[var(--radius-control)] border border-[var(--accent)]/20 bg-[var(--accent-soft)] p-3">
                        <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--accent)]">
                          Founding 50
                        </p>
                        <p className="mt-1 text-[12px] font-semibold text-[var(--ink)]">
                          First 50 restaurants get their first year free.
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {step === 2 && (
                    <motion.div
                      key="step-two"
                      initial={
                        shouldReduceMotion
                          ? false
                          : { opacity: 0, x: 24 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      exit={
                        shouldReduceMotion
                          ? {}
                          : { opacity: 0, x: -24 }
                      }
                      transition={fadeTransition}
                      className="space-y-4"
                    >
                      <div className="space-y-2">
                        <label htmlFor="password" className={labelClass}>
                          Create password
                        </label>

                        <div className="relative">
                          <LockKeyhole
                            size={16}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                          />

                          <input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            placeholder="Create a strong password"
                            disabled={loading}
                            value={form.password}
                            onChange={(e) =>
                              updateForm("password", e.target.value)
                            }
                            className={`${inputClass} pl-10 pr-12`}
                          />

                          <button
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              setShowPassword((current) => !current)
                            }
                            aria-label={
                              showPassword ? "Hide password" : "Show password"
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
                          >
                            {showPassword ? (
                              <EyeOff size={16} />
                            ) : (
                              <Eye size={16} />
                            )}
                          </button>
                        </div>

                        <p className="text-[10px] text-[var(--muted)]">
                          Minimum 8 characters.
                        </p>
                      </div>

                      <div className="space-y-2">
                        <label
                          htmlFor="confirmPassword"
                          className={labelClass}
                        >
                          Confirm password
                        </label>

                        <div className="relative">
                          <LockKeyhole
                            size={16}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                          />

                          <input
                            id="confirmPassword"
                            type={
                              showConfirmPassword ? "text" : "password"
                            }
                            autoComplete="new-password"
                            placeholder="Repeat your password"
                            disabled={loading}
                            value={form.confirmPassword}
                            onChange={(e) =>
                              updateForm(
                                "confirmPassword",
                                e.target.value,
                              )
                            }
                            className={`${inputClass} pl-10 pr-12`}
                          />

                          <button
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              setShowConfirmPassword(
                                (current) => !current,
                              )
                            }
                            aria-label={
                              showConfirmPassword
                                ? "Hide password"
                                : "Show password"
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
                          >
                            {showConfirmPassword ? (
                              <EyeOff size={16} />
                            ) : (
                              <Eye size={16} />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] p-3">
                        <LockKeyhole
                          size={15}
                          className="shrink-0 text-[var(--accent)]"
                        />
                        <p className="text-[10px] leading-5 text-[var(--muted)]">
                          Your password is securely handled by your account authentication provider.
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {step === 3 && (
                    <motion.div
                      key="step-three"
                      initial={
                        shouldReduceMotion
                          ? false
                          : { opacity: 0, x: 24 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      exit={
                        shouldReduceMotion
                          ? {}
                          : { opacity: 0, x: -24 }
                      }
                      transition={fadeTransition}
                      className="space-y-4"
                    >
                      <div className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] p-4">
                        <div className="mb-3 flex items-center gap-2">
                          <Check
                            size={16}
                            className="text-[var(--accent)]"
                          />
                          <span className="text-[12px] font-semibold">
                            Review your details
                          </span>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <p className="text-[10px] text-[var(--muted)]">
                              Full name
                            </p>
                            <p className="mt-1 text-[13px] font-medium">
                              {form.firstName.trim()} {form.lastName.trim()}
                            </p>
                          </div>

                          <div>
                            <p className="text-[10px] text-[var(--muted)]">
                              Email address
                            </p>
                            <p className="mt-1 break-all text-[13px] font-medium">
                              {form.email.trim()}
                            </p>
                          </div>

                          <div>
                            <p className="text-[10px] text-[var(--muted)]">
                              Password
                            </p>
                            <p className="mt-1 text-[13px] font-medium">
                              ••••••••••••
                            </p>
                          </div>
                        </div>
                      </div>

                      <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-control)] border border-[var(--border)] p-3">
                        <input
                          type="checkbox"
                          checked={form.agree}
                          disabled={loading}
                          onChange={(e) =>
                            updateForm("agree", e.target.checked)
                          }
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-[var(--border-strong)] accent-[var(--accent)]"
                        />

                        <span className="text-[11px] leading-5 text-[var(--muted)]">
                          I agree to the{" "}
                          <Link
                            href="/terms"
                            target="_blank"
                            className="font-semibold text-[var(--accent)] underline-offset-2 hover:underline"
                          >
                            Terms of Service
                          </Link>{" "}
                          and{" "}
                          <Link
                            href="/privacy"
                            target="_blank"
                            className="font-semibold text-[var(--accent)] underline-offset-2 hover:underline"
                          >
                            Privacy Policy
                          </Link>
                          .
                        </span>
                      </label>

                      <div className="flex items-center gap-2 text-[10px] text-[var(--muted)]">
                        <LockKeyhole
                          size={13}
                          className="text-[var(--accent)]"
                        />
                        Your account information is securely protected.
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Navigation buttons */}
              <div className="mt-4 flex items-center gap-3 border-t border-[var(--border)] pt-4">
                {step > 1 && (
                  <motion.button
                    type="button"
                    onClick={handleBack}
                    disabled={loading}
                    whileHover={
                      shouldReduceMotion ? undefined : { x: -2 }
                    }
                    whileTap={
                      shouldReduceMotion ? undefined : { scale: 0.97 }
                    }
                    className="flex h-[44px] items-center justify-center gap-2 rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface-raised)] px-4 text-[12px] font-semibold text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] disabled:opacity-50"
                  >
                    <ArrowLeft size={15} />
                    Back
                  </motion.button>
                )}

                <motion.button
                  type={step === 3 ? "submit" : "button"}
                  onClick={step === 3 ? undefined : handleNext}
                  disabled={loading}
                  whileHover={
                    shouldReduceMotion || loading
                      ? undefined
                      : { y: -1 }
                  }
                  whileTap={
                    shouldReduceMotion || loading
                      ? undefined
                      : { scale: 0.985 }
                  }
                  className="flex h-[44px] flex-1 items-center justify-center gap-2 rounded-[var(--radius-button)] border border-[var(--accent)] bg-[var(--accent)] text-[13px] font-semibold text-[var(--accent-foreground)] transition hover:border-[var(--accent-hover)] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Creating account...
                    </>
                  ) : step === 3 ? (
                    <>
                      Create account
                      <Check size={16} />
                    </>
                  ) : (
                    <>
                      Continue
                      <ArrowRight size={16} />
                    </>
                  )}
                </motion.button>
              </div>
            </form>
          </div>

          {/* Footer */}
          <div className="mt-4 flex items-center justify-center">
            <p className="text-[11px] text-[var(--muted)]">
              {step === 3
                ? "You're almost ready to get started."
                : "Your restaurant operations, all in one place."}
            </p>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
