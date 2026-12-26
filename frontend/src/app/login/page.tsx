
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";

import { createClient } from "@/lib/supabase/client";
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

export default function LoginPage() {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fadeUp = {
    hidden: shouldReduceMotion ? {} : { opacity: 0, y: 18 },
    visible: { opacity: 1, y: 0 },
  };

  const fadeTransition = {
    duration: shouldReduceMotion ? 0 : 0.55,
    ease: [0.22, 1, 0.36, 1] as const,
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const cleanEmail = email.trim();

    if (!cleanEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

      if (loginError) {
        setError(getLoginErrorMessage(loginError.message));
        return;
      }

      if (!data.session) {
        setError(
          "Login succeeded, but no session was created. Please try again.",
        );
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      console.error("Login error:", error);
      setError("Something went wrong while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { error: oauthError } =
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${window.location.origin}/auth/callback`,
          },
        });

      if (oauthError) {
        setError(getLoginErrorMessage(oauthError.message));
        setLoading(false);
      }
    } catch (error) {
      console.error("Google login error:", error);
      setError("Unable to continue with Google. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[100dvh] bg-[var(--bg)] text-[var(--ink)] lg:grid lg:grid-cols-[1fr_1fr] xl:h-[100dvh] xl:min-h-0 xl:overflow-hidden">

      {/* BRAND PANEL */}
      <motion.section
        initial={shouldReduceMotion ? false : { opacity: 0, x: -28 }}
        animate={{ opacity: 1, x: 0 }}
        transition={fadeTransition}
        className="relative hidden min-h-[100dvh] flex-col justify-between overflow-hidden border-r border-[var(--border)] bg-[var(--surface)] p-8 xl:flex xl:h-full xl:min-h-0 2xl:p-12"
      >
        {/* Background rings */}
        <motion.div
          initial={false}
          animate={
            shouldReduceMotion
              ? {}
              : { rotate: 360 }
          }
          transition={{
            duration: 90,
            repeat: Infinity,
            ease: "linear",
          }}
          className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full border border-[var(--border)]"
        />

        <motion.div
          initial={false}
          animate={
            shouldReduceMotion
              ? {}
              : { rotate: -360 }
          }
          transition={{
            duration: 110,
            repeat: Infinity,
            ease: "linear",
          }}
          className="pointer-events-none absolute -right-20 -top-20 h-[360px] w-[360px] rounded-full border border-[var(--border)]"
        />

        {/* Brand */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          transition={{ ...fadeTransition, delay: 0.15 }}
          className="relative z-10"
        >
          <Link href="/" className="flex w-fit items-center">
            <BombayDeskLogo />
          </Link>
        </motion.div>

        {/* Main brand message */}
        <div className="relative z-10 my-auto max-w-[540px] py-8">

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ ...fadeTransition, delay: 0.2 }}
            className="mb-6 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]"
          >
            <motion.span
              animate={
                shouldReduceMotion
                  ? {}
                  : { opacity: [1, 0.4, 1] }
              }
              transition={{
                duration: 2.2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
            />
            The restaurant operating system
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ ...fadeTransition, delay: 0.3 }}
            className="text-[clamp(3rem,5vw,5rem)] font-bold leading-[1.05] tracking-[-0.065em]"
          >
            Every table.
            <br />
            Every operation.
            <br />
            <span className="text-[var(--accent)]">One Desk.</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ ...fadeTransition, delay: 0.42 }}
            className="mt-6 max-w-[420px] text-[14px] leading-7 text-[var(--muted)]"
          >
            Run your restaurant from one connected workspace.
            Manage orders, billing, kitchen operations, inventory,
            staff and business performance without the operational chaos.
          </motion.p>

          {/* Feature list */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: {
                transition: {
                  staggerChildren: shouldReduceMotion ? 0 : 0.12,
                  delayChildren: shouldReduceMotion ? 0 : 0.5,
                },
              },
            }}
            className="mt-7 space-y-0 border-y border-[var(--border)]"
          >
            {features.map((item) => (
              <motion.div
                key={item.number}
                variants={{
                  hidden: shouldReduceMotion
                    ? {}
                    : { opacity: 0, x: -14 },
                  visible: {
                    opacity: 1,
                    x: 0,
                  },
                }}
                transition={fadeTransition}
                whileHover={
                  shouldReduceMotion
                    ? undefined
                    : { x: 5 }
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

                <motion.svg
                  className="ml-auto shrink-0 text-[var(--subtle)] transition-colors group-hover:text-[var(--accent)]"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  whileHover={
                    shouldReduceMotion
                      ? undefined
                      : { x: 4 }
                  }
                >
                  <path
                    d="M5 12H19M13 6L19 12L13 18"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.svg>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Footer */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...fadeTransition, delay: 0.65 }}
          className="relative z-10 flex items-center justify-between border-t border-[var(--border)] pt-4 text-[10px] text-[var(--muted)]"
        >
          <span>© {new Date().getFullYear()} Bombay Desk</span>
          <span>Built for better restaurant operations.</span>
        </motion.div>
      </motion.section>

      {/* LOGIN AREA */}
      <section className="relative flex min-h-[100dvh] flex-col justify-center px-5 py-5 sm:px-10 lg:px-12 xl:h-full xl:min-h-0 xl:overflow-y-auto xl:px-12 xl:py-4 2xl:px-20">
        {/* Desktop register link */}

        {/* Animated desktop register link */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="absolute right-12 top-8 z-20 hidden xl:block 2xl:right-20"
        >
          <motion.div
            whileHover={shouldReduceMotion ? undefined : { y: -2 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
          >
            <Link
              href="/register"
              className="group inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-[12px] font-medium text-[var(--muted)] transition-all duration-300 hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--ink)]"
            >
              New restaurant?

              <span className="font-semibold text-[var(--accent)]">
                Create account
              </span>

              <motion.svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                animate={
                  shouldReduceMotion
                    ? {}
                    : { x: [0, 3, 0] }
                }
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="text-[var(--accent)]"
              >
                <path
                  d="M5 12H19M13 6L19 12L13 18"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </motion.svg>
            </Link>
          </motion.div>
        </motion.div>

        {/* Mobile brand */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={fadeTransition}
          className="mx-auto mb-7 flex w-full max-w-[420px] items-center justify-between xl:hidden"
        >
          <Link href="/" className="flex items-center">
            <BombayDeskLogo />
          </Link>

          <Link
            href="/register"
            className="text-xs font-semibold text-[var(--accent)] transition hover:underline"
          >
            Create account
          </Link>
        </motion.div>

        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...fadeTransition, delay: 0.12 }}
          className="mx-auto w-full max-w-[400px]"
        >
          {/* Heading */}
          <motion.div
            variants={{
              hidden: shouldReduceMotion ? {} : { opacity: 0, y: 12 },
              visible: { opacity: 1, y: 0 },
            }}
            initial="hidden"
            animate="visible"
            transition={fadeTransition}
            className="mb-5"
          >
            <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
              <span className="h-px w-6 bg-[var(--accent)]" />
              Account access
            </div>

            <h2 className="text-[30px] font-bold tracking-[-0.045em] sm:text-[34px]">
              Welcome back
            </h2>

            <p className="mt-2 text-[13px] text-[var(--muted)]">
              Your restaurant operations, all in one place.
            </p>
          </motion.div>

          {/* Login card */}
          <motion.div
            initial={
              shouldReduceMotion
                ? false
                : { opacity: 0, y: 16, scale: 0.985 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              ...fadeTransition,
              delay: 0.18,
            }}
            className="rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_20px_70px_rgba(0,0,0,0.14)] sm:p-6"
          >
            {/* Card header */}
            <div className="mb-5 flex items-center justify-between">
              <div>
                <div className="text-[13px] font-semibold">Sign in</div>
                <div className="mt-1 text-[11px] text-[var(--muted)]">
                  Enter your account credentials
                </div>
              </div>

              <motion.div
                whileHover={
                  shouldReduceMotion
                    ? undefined
                    : { scale: 1.08, rotate: 5 }
                }
                className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--accent)]"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 3L19 6V11.5C19 16.1 16.1 19.9 12 21C7.9 19.9 5 16.1 5 11.5V6L12 3Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M9 12L11 14L15 10"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </motion.div>
            </div>

            {/* Error */}
            {error && (
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="mb-4 rounded-[var(--radius-control)] border border-[var(--err)]/30 bg-[var(--status-offline-bg)] px-3 py-3 text-[12px] text-[var(--err)]"
              >
                {error}
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className="text-[12px] font-semibold text-[var(--ink-secondary)]"
                >
                  Email address
                </label>

                <div className="relative">
                  <svg
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <rect
                      x="3"
                      y="5"
                      width="18"
                      height="14"
                      rx="3"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M4 7L12 13L20 7"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@restaurant.com"
                    disabled={loading}
                    required
                    className="h-[42px] w-full rounded-[var(--radius-input)] border border-[var(--border)] bg-[var(--bg)] pl-10 pr-3 text-[13px] text-[var(--ink)] outline-none transition placeholder:text-[var(--subtle)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15 disabled:opacity-50"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="text-[12px] font-semibold text-[var(--ink-secondary)]"
                  >
                    Password
                  </label>

                  <Link
                    href="/forgot-password"
                    className="text-[11px] font-semibold text-[var(--accent)] transition hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <div className="relative">
                  <svg
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <rect
                      x="4"
                      y="10"
                      width="16"
                      height="11"
                      rx="2.5"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M8 10V7A4 4 0 0 1 16 7V10"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M12 14V17"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    disabled={loading}
                    required
                    className="h-[42px] w-full rounded-[var(--radius-input)] border border-[var(--border)] bg-[var(--bg)] pl-10 pr-12 text-[13px] text-[var(--ink)] outline-none transition placeholder:text-[var(--subtle)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15 disabled:opacity-50"
                  />

                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((value) => !value)}
                    disabled={loading}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-[var(--muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] disabled:opacity-50"
                  >
                    {showPassword ? (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M3 3L21 21"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                        <path
                          d="M10.6 10.7C10.2 11.5 10.4 12.5 11.1 13.1C11.8 13.8 12.8 14 13.6 13.6"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                        <path
                          d="M9.9 5.2C10.6 5.1 11.3 5 12 5C17.5 5 21 12 21 12C21 12 19.9 14.2 17.8 16M6.2 6.2C3.9 8 3 12 3 12C3 12 6.5 19 12 19C13.3 19 14.5 18.7 15.5 18.3"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                      </svg>
                    ) : (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M3 12C3 12 6.5 5 12 5C17.5 5 21 12 21 12C21 12 17.5 19 12 19C6.5 19 3 12 3 12Z"
                          stroke="currentColor"
                          strokeWidth="1.7"
                        />
                        <circle
                          cx="12"
                          cy="12"
                          r="3"
                          stroke="currentColor"
                          strokeWidth="1.7"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Remember me */}
              <label className="flex cursor-pointer items-center gap-2.5 pt-1">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  disabled={loading}
                  className="h-3.5 w-3.5 rounded border-[var(--border-strong)] accent-[var(--accent)]"
                />
                <span className="text-[11px] text-[var(--muted)]">
                  Remember me
                </span>
              </label>

              {/* Submit */}
              <motion.button
                type="submit"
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
                className="flex h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-button)] border border-[var(--accent)] bg-[var(--accent)] text-[13px] font-semibold text-[var(--accent-foreground)] transition hover:border-[var(--accent-hover)] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in to workspace
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M5 12H19M13 6L19 12L13 18"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </>
                )}
              </motion.button>
            </form>

            {/* Divider */}
            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--border)]" />
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--subtle)]">
                Or
              </span>
              <div className="h-px flex-1 bg-[var(--border)]" />
            </div>

            {/* Google */}
            <motion.button
              type="button"
              onClick={handleGoogleLogin}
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
              className="flex h-[42px] w-full items-center justify-center gap-3 rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface-raised)] text-[12px] font-semibold text-[var(--ink-secondary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg width="17" height="17" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M21.35 12.23c0-.78-.07-1.53-.22-2.25H12v4.26h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.7 2.91-4.2 2.91-7.4Z" />
                <path fill="#34A853" d="M12 21.9c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.58-1.98.93-3.31.93-2.54 0-4.7-1.72-5.47-4.03H3.29v2.53A9.75 9.75 0 0 0 12 21.9Z" />
                <path fill="#FBBC05" d="M6.53 13.99A5.86 5.86 0 0 1 6.23 12c0-.69.12-1.36.3-1.99V7.48H3.29A9.75 9.75 0 0 0 2.25 12c0 1.57.38 3.05 1.04 4.52l3.24-2.53Z" />
                <path fill="#EA4335" d="M12 5.98c1.43 0 2.71.49 3.72 1.45l2.79-2.79C16.84 3.06 14.63 2.1 12 2.1a9.75 9.75 0 0 0-8.71 5.38l3.24 2.53C7.3 7.7 9.46 5.98 12 5.98Z" />
              </svg>
              Continue with Google
            </motion.button>
          </motion.div>
          {/* Cashier access */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...fadeTransition, delay: 0.35 }}
            className="mt-5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[12px] font-semibold text-[var(--ink)]">
                  Cashier access
                </p>
                <p className="mt-1 text-[11px] text-[var(--muted)]">
                  Set up your cashier account using your restaurant's invitation.
                </p>
              </div>

              <Link
                href="/cashier/activate"
                className="shrink-0 rounded-[var(--radius-button)] border border-[var(--accent)] px-3 py-2 text-[11px] font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-[var(--accent-foreground)]"
              >
                Activate account →
              </Link>
            </div>
          </motion.div>
          {/* Footer links */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ ...fadeTransition, delay: 0.4 }}
            className="mt-4 flex flex-col items-center gap-3"
          >
            <p className="text-[12px] text-[var(--muted)] xl:hidden">
              New restaurant?{" "}
              <Link
                href="/register"
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Create account
              </Link>
            </p>

            <p className="text-center text-[10px] leading-5 text-[var(--subtle)]">
              By continuing, you agree to our{" "}
              <Link
                href="/terms"
                className="text-[var(--muted)] underline underline-offset-2"
              >
                Terms
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                className="text-[var(--muted)] underline underline-offset-2"
              >
                Privacy Policy
              </Link>
              .
            </p>

            <div className="flex items-center gap-2 text-[10px] text-[var(--muted)]">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3L19 6V11.5C19 16.1 16.1 19.9 12 21C7.9 19.9 5 16.1 5 11.5V6L12 3Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
              Protected account access
            </div>
          </motion.div>
        </motion.div>
      </section>
    </main>
  );
}

function getLoginErrorMessage(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "Incorrect email or password.";
  }

  if (normalized.includes("email not confirmed")) {
    return "Please confirm your email before signing in.";
  }

  if (
    normalized.includes("too many requests") ||
    normalized.includes("rate limit")
  ) {
    return "Too many login attempts. Please wait a moment and try again.";
  }

  if (normalized.includes("network")) {
    return "Network error. Please check your connection and try again.";
  }

  return message;
}
