"use client";

import {
  ArrowRight,
  Check,
  ChefHat,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { registerUser } from "@/lib/auth/register";

export default function RegisterPage() {
  const router = useRouter();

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

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const email = form.email.trim();

    if (!firstName || !lastName) {
      setError("Please enter your first and last name.");
      return;
    }

    if (!email) {
      setError("Please enter your email address.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!form.agree) {
      setError(
        "Please accept the Terms of Service and Privacy Policy.",
      );
      return;
    }

    try {
      setLoading(true);

      const fullName = `${firstName} ${lastName}`.trim();

      const data = await registerUser({
        name: fullName,
        email,
        password: form.password,
      });

      if (!data.user) {
        throw new Error(
          "Account could not be created. Please try again.",
        );
      }

      /*
       * Supabase may require email verification depending
       * on your project settings.
       */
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

        return;
      }

      /*
       * User is already authenticated.
       *
       * For now we send them to onboarding.
       * Next we will connect onboarding to the
       * Fastify backend and create the restaurant.
       */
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

  return (
    <main className="min-h-screen bg-[#f7f5ee] text-[#073b2d]">
      <div className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">
        {/* LEFT — BRAND PANEL */}
        <section className="relative hidden overflow-hidden bg-[#063b2c] lg:flex">
          {/* Decorative shapes */}
          <div className="absolute -left-32 -top-32 h-[500px] w-[500px] rounded-full border border-[#d7eb91]/10" />

          <div className="absolute -left-20 -top-20 h-[340px] w-[340px] rounded-full border border-[#d7eb91]/10" />

          <div className="absolute -bottom-40 -right-40 h-[600px] w-[600px] rounded-full bg-[#507842]/20 blur-3xl" />

          <div className="relative z-10 flex w-full flex-col justify-between p-10 xl:p-14">
            {/* Logo */}
            <Link
              href="/"
              className="flex items-center gap-3"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#dff18e] text-[#063b2c]">
                <ChefHat
                  size={23}
                  strokeWidth={1.8}
                />
              </div>

              <div>
                <div className="font-serif text-[25px] font-semibold leading-none tracking-[-0.04em] text-white">
                  BOMBAY DESK
                </div>

                <div className="mt-1 text-[9px] font-medium uppercase tracking-[0.18em] text-white/45">
                  Restaurant Management Platform
                </div>
              </div>
            </Link>

            {/* Main message */}
            <div className="max-w-[520px]">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#dff18e]/15 bg-white/[0.06] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#dff18e]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#dff18e]" />

                Start your journey
              </div>

              <h1 className="font-serif text-5xl font-medium leading-[1.02] tracking-[-0.05em] text-white xl:text-6xl">
                Everything your
                <br />
                restaurant needs,
                <br />
                <span className="italic text-[#dff18e]">
                  in one place.
                </span>
              </h1>

              <p className="mt-7 max-w-[450px] text-sm leading-7 text-white/55">
                Create your BOMBAY DESK account and build a
                smarter way to manage your restaurant, from
                the first order to the final report.
              </p>

              {/* Benefits */}
              <div className="mt-9 space-y-4">
                {[
                  "Set up your restaurant in minutes",
                  "Manage POS, tables, kitchen and inventory",
                  "Track sales and performance in real time",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 text-sm text-white/70"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#dff18e]/10 text-[#dff18e]">
                      <Check size={13} />
                    </span>

                    {item}
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom */}
            <div className="flex items-center justify-between border-t border-white/10 pt-6 text-[10px] text-white/35">
              <span>
                © {new Date().getFullYear()} BOMBAY DESK
              </span>

              <span>
                Built for modern restaurants
              </span>
            </div>
          </div>
        </section>

        {/* RIGHT — REGISTER */}
        <section className="flex min-h-screen items-center justify-center px-6 py-10 sm:px-10 lg:px-16 xl:px-24">
          <div className="w-full max-w-[480px]">
            {/* Mobile logo */}
            <div className="mb-10 lg:hidden">
              <Link
                href="/"
                className="inline-flex items-center gap-3"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#063b2c] text-[#dff18e]">
                  <ChefHat size={20} />
                </div>

                <div>
                  <div className="font-serif text-2xl font-semibold leading-none">
                    BOMBAY DESK
                  </div>

                  <div className="mt-1 text-[8px] uppercase tracking-[0.16em] text-[#7f8c85]">
                    Restaurant Management Platform
                  </div>
                </div>
              </Link>
            </div>

            {/* Header */}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#66834f]">
                Create your account
              </p>

              <h2 className="mt-3 font-serif text-4xl font-medium tracking-[-0.045em] sm:text-5xl">
                Let&apos;s get
                <br />
                <span className="italic">
                  started.
                </span>
              </h2>

              <p className="mt-4 text-sm leading-6 text-[#6c7973]">
                Create your account first. We&apos;ll help you
                set up your restaurant next.
              </p>
            </div>

            {/* Launch offer */}
            <div className="mt-6 rounded-2xl border border-[#66834f]/15 bg-[#063b2c] p-4 text-white">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#dff18e]" />

                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#dff18e]">
                  Founding 50
                </p>
              </div>

              <p className="mt-2 text-sm font-semibold">
                First 50 restaurants get their first year free.
              </p>

              <p className="mt-1 text-xs leading-5 text-white/50">
                All features, free onboarding, menu setup and
                staff setup included.
              </p>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit}
              className="mt-7 space-y-5"
            >
              {/* Error */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700"
                >
                  {error}
                </div>
              )}

              {/* Success */}
              {success && (
                <div
                  role="status"
                  className="rounded-xl border border-[#66834f]/20 bg-[#edf3e4] px-4 py-3 text-sm leading-5 text-[#315c48]"
                >
                  {success}
                </div>
              )}

              {/* Name */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="firstName"
                    className="mb-2 block text-xs font-semibold text-[#334c43]"
                  >
                    First name
                  </label>

                  <div className="relative">
                    <User
                      size={17}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-[#98a29d]"
                    />

                    <input
                      id="firstName"
                      name="firstName"
                      type="text"
                      placeholder="John"
                      autoComplete="given-name"
                      required
                      disabled={loading}
                      value={form.firstName}
                      onChange={(e) =>
                        setForm((current) => ({
                          ...current,
                          firstName: e.target.value,
                        }))
                      }
                      className="h-12 w-full rounded-xl border border-[#073b2d]/10 bg-white pl-11 pr-4 text-sm outline-none transition placeholder:text-[#adb5b0] focus:border-[#073b2d]/30 focus:ring-4 focus:ring-[#073b2d]/5 disabled:cursor-not-allowed disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="lastName"
                    className="mb-2 block text-xs font-semibold text-[#334c43]"
                  >
                    Last name
                  </label>

                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    placeholder="Doe"
                    autoComplete="family-name"
                    required
                    disabled={loading}
                    value={form.lastName}
                    onChange={(e) =>
                      setForm((current) => ({
                        ...current,
                        lastName: e.target.value,
                      }))
                    }
                    className="h-12 w-full rounded-xl border border-[#073b2d]/10 bg-white px-4 text-sm outline-none transition placeholder:text-[#adb5b0] focus:border-[#073b2d]/30 focus:ring-4 focus:ring-[#073b2d]/5 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-xs font-semibold text-[#334c43]"
                >
                  Work email
                </label>

                <div className="relative">
                  <Mail
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#98a29d]"
                  />

                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@restaurant.com"
                    autoComplete="email"
                    required
                    disabled={loading}
                    value={form.email}
                    onChange={(e) =>
                      setForm((current) => ({
                        ...current,
                        email: e.target.value,
                      }))
                    }
                    className="h-12 w-full rounded-xl border border-[#073b2d]/10 bg-white pl-11 pr-4 text-sm outline-none transition placeholder:text-[#adb5b0] focus:border-[#073b2d]/30 focus:ring-4 focus:ring-[#073b2d]/5 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-xs font-semibold text-[#334c43]"
                >
                  Password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#98a29d]"
                  />

                  <input
                    id="password"
                    name="password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    disabled={loading}
                    value={form.password}
                    onChange={(e) =>
                      setForm((current) => ({
                        ...current,
                        password: e.target.value,
                      }))
                    }
                    className="h-12 w-full rounded-xl border border-[#073b2d]/10 bg-white pl-11 pr-12 text-sm outline-none transition placeholder:text-[#adb5b0] focus:border-[#073b2d]/30 focus:ring-4 focus:ring-[#073b2d]/5 disabled:cursor-not-allowed disabled:opacity-60"
                  />

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      setShowPassword(
                        (current) => !current,
                      )
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#89958f] transition hover:text-[#073b2d] disabled:opacity-50"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>

                <p className="mt-2 text-[10px] text-[#89958f]">
                  Minimum 8 characters
                </p>
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-xs font-semibold text-[#334c43]"
                >
                  Confirm password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#98a29d]"
                  />

                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Repeat your password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    disabled={loading}
                    value={form.confirmPassword}
                    onChange={(e) =>
                      setForm((current) => ({
                        ...current,
                        confirmPassword:
                          e.target.value,
                      }))
                    }
                    className="h-12 w-full rounded-xl border border-[#073b2d]/10 bg-white pl-11 pr-12 text-sm outline-none transition placeholder:text-[#adb5b0] focus:border-[#073b2d]/30 focus:ring-4 focus:ring-[#073b2d]/5 disabled:cursor-not-allowed disabled:opacity-60"
                  />

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      setShowConfirmPassword(
                        (current) => !current,
                      )
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#89958f] transition hover:text-[#073b2d] disabled:opacity-50"
                    aria-label={
                      showConfirmPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </div>

              {/* Terms */}
              <label className="flex cursor-pointer items-start gap-3 pt-1">
                <input
                  type="checkbox"
                  checked={form.agree}
                  disabled={loading}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      agree: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-[#073b2d]/20 accent-[#063b2c]"
                />

                <span className="text-xs leading-5 text-[#78847e]">
                  I agree to the{" "}
                  <a
                    href="#"
                    className="font-semibold text-[#315c48] hover:underline"
                  >
                    Terms of Service
                  </a>{" "}
                  and{" "}
                  <a
                    href="#"
                    className="font-semibold text-[#315c48] hover:underline"
                  >
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="group flex h-13 w-full items-center justify-center gap-3 rounded-xl bg-[#063b2c] px-6 text-sm font-bold text-white shadow-xl shadow-[#063b2c]/10 transition hover:-translate-y-0.5 hover:bg-[#0a4d3a] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
              >
                {loading
                  ? "Creating account..."
                  : "Create account"}

                {!loading && (
                  <ArrowRight
                    size={17}
                    className="transition-transform group-hover:translate-x-1"
                  />
                )}
              </button>
            </form>

            {/* Login */}
            <div className="mt-7 text-center">
              <p className="text-sm text-[#7c8882]">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-bold text-[#073b2d] hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </div>

            {/* Security note */}
            <div className="mt-8 flex items-center justify-center gap-2 text-[10px] text-[#9aa39e]">
              <LockKeyhole size={12} />
              Your account information is securely protected.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
