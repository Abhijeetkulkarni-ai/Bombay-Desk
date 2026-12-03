"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [rememberMe, setRememberMe] =
    useState(true);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");

    const cleanEmail = email.trim();

    if (!cleanEmail || !password) {
      setError(
        "Please enter your email and password.",
      );
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const {
        data,
        error: loginError,
      } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

      if (loginError) {
        setError(
          getLoginErrorMessage(
            loginError.message,
          ),
        );

        return;
      }

      if (!data.session) {
        setError(
          "Login succeeded, but no session was created. Please try again.",
        );

        return;
      }

      /*
       * Supabase has now created the authenticated
       * session in the browser.
       *
       * The dashboard can use this session to
       * authenticate requests to the Bombay Desk API.
       */

      router.replace("/dashboard");

      router.refresh();
    } catch (error) {
      console.error(
        "Login error:",
        error,
      );

      setError(
        "Something went wrong while signing in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();

      const {
        error: oauthError,
      } =
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo:
              `${window.location.origin}/auth/callback`,
          },
        });

      if (oauthError) {
        setError(
          getLoginErrorMessage(
            oauthError.message,
          ),
        );
        setLoading(false);
      }
    } catch (error) {
      console.error(
        "Google login error:",
        error,
      );

      setError(
        "Unable to continue with Google. Please try again.",
      );

      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#f5f3eb] text-[#063f32]">
      <div className="relative mx-auto flex min-h-screen w-full max-w-[1600px] flex-col px-5 py-5 sm:px-8 lg:px-10">
        {/* Soft background shapes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-[#c6df8f]/70 blur-[2px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-48 -right-28 h-[500px] w-[500px] rounded-full bg-[#0c5848]/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[42%] top-[42%] h-72 w-72 rounded-full bg-[#dcebc0]/40 blur-3xl"
        />

        {/* Header */}
        <header className="relative z-10 flex items-center justify-between border-b border-[#0b4a3c]/10 pb-5">
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#064b3c] text-white shadow-[0_8px_24px_rgba(6,75,60,0.18)] transition-transform duration-300 group-hover:scale-105">
              <svg
                width="23"
                height="23"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M7 10.5C7 7.46 9.24 5 12 5s5 2.46 5 5.5c0 1.87-.84 3.54-2.13 4.5H14v2.25c0 .69-.56 1.25-1.25 1.25h-1.5A1.25 1.25 0 0 1 10 17.25V15h-.87C7.84 14.04 7 12.37 7 10.5Z"
                  stroke="currentColor"
                  strokeWidth="1.55"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M8.5 8.3 6.8 6.6M15.5 8.3l1.7-1.7M12 5V2.9M5.5 11H3.2M20.8 11h-2.3"
                  stroke="currentColor"
                  strokeWidth="1.55"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div>
              <div className="font-serif text-[19px] font-bold tracking-[-0.04em] text-[#063f32]">
                BOMBAY DESK
              </div>
              <div className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.24em] text-[#718075]">
                Restaurant Management Platform
              </div>
            </div>
          </Link>

          <div className="hidden items-center gap-2 text-sm text-[#6d776f] sm:flex">
            <span>New restaurant?</span>
            <Link
              href="/register"
              className="font-semibold text-[#063f32] underline decoration-[#a8c970]/70 decoration-2 underline-offset-4 transition hover:decoration-[#063f32]"
            >
              Create account
            </Link>
          </div>
        </header>

        {/* Main */}
        <section className="relative z-10 flex flex-1 items-center py-10 sm:py-14 lg:py-16">
          <div className="mx-auto grid w-full max-w-[1180px] items-center gap-12 lg:grid-cols-[1fr_470px] lg:gap-20">
            {/* Brand / Hero */}
            <div className="relative">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#a8c970]/40 bg-[#edf5df] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#527039] shadow-sm">
                <span className="h-2 w-2 rounded-full bg-[#8ab64f] shadow-[0_0_0_4px_rgba(138,182,79,0.12)]" />
                Founding 50 · Limited launch
              </div>

              <h1 className="max-w-[700px] font-serif text-[clamp(3.6rem,7vw,6.5rem)] font-semibold leading-[0.86] tracking-[-0.065em] text-[#064b3c]">
                Welcome
                <br />
                <span className="italic font-normal">back</span> to a
                <br />
                better <span className="italic font-normal">desk.</span>
              </h1>

              <p className="mt-8 max-w-[560px] font-serif text-[17px] leading-8 text-[#66736b] sm:text-[19px]">
                One calm workspace for billing, tables, kitchen, inventory,
                staff and sales — built for restaurants that want to move
                faster without the chaos.
              </p>

              {/* Mini product proof */}
              <div className="mt-9 flex flex-wrap gap-3">
                {[
                  ["24/7", "Operations"],
                  ["1", "Unified dashboard"],
                  ["100%", "Cloud based"],
                ].map(([value, label]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-[#d8ddcf] bg-white/75 px-5 py-3 shadow-[0_10px_30px_rgba(25,54,42,0.05)] backdrop-blur-sm"
                  >
                    <div className="font-serif text-xl font-semibold text-[#064b3c]">
                      {value}
                    </div>
                    <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7b867e]">
                      {label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex items-center gap-3 text-xs text-[#728078]">
                <span className="flex -space-x-2">
                  {["A", "R", "S"].map((letter) => (
                    <span
                      key={letter}
                      className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f5f3eb] bg-[#dcebc0] font-semibold text-[#315a45]"
                    >
                      {letter}
                    </span>
                  ))}
                </span>
                <span>
                  Made for modern restaurant teams.
                  <span className="ml-1 font-semibold text-[#496357]">
                    Simple. Fast. Focused.
                  </span>
                </span>
              </div>
            </div>

            {/* Login */}
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-5 rounded-[34px] bg-white/40 blur-2xl"
              />

              <div className="relative rounded-[30px] border border-[#dfe3d8] bg-white/95 p-6 shadow-[0_30px_90px_rgba(25,54,42,0.14)] backdrop-blur-xl sm:p-8">
                <div className="mb-7 flex items-start justify-between">
                  <div>
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#edf5df] text-[#5b8437]">
                      <svg
                        width="21"
                        height="21"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M12 3L19 6V11.5C19 16.1 16.1 19.9 12 21C7.9 19.9 5 16.1 5 11.5V6L12 3Z"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M9 12L11 14L15.5 9.5"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>

                    <h2 className="font-serif text-[31px] font-semibold tracking-[-0.045em] text-[#063f32]">
                      Welcome back.
                    </h2>
                    <p className="mt-1.5 text-sm leading-6 text-[#7b847d]">
                      Sign in to your restaurant workspace.
                    </p>
                  </div>

                  <div className="hidden rounded-full bg-[#f2f6eb] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#65804b] sm:block">
                    Secure login
                  </div>
                </div>

                {/* Error */}
                {error && (
                  <div
                    role="alert"
                    className="mb-5 flex gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700"
                  >
                    <svg
                      className="mt-0.5 shrink-0"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="9"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      />
                      <path
                        d="M12 8V12"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      <circle cx="12" cy="16" r="1" fill="currentColor" />
                    </svg>
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Email */}
                  <div>
                    <label
                      htmlFor="email"
                      className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#526058]"
                    >
                      Email address
                    </label>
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
                      className="h-[54px] w-full rounded-2xl border border-[#dfe4dc] bg-[#fbfcf9] px-4 text-sm text-[#173e34] outline-none transition placeholder:text-[#a2aaa4] hover:border-[#c8d1c6] focus:border-[#6e9946] focus:bg-white focus:ring-4 focus:ring-[#a8c970]/15 disabled:cursor-not-allowed disabled:bg-[#f4f5f2]"
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label
                        htmlFor="password"
                        className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#526058]"
                      >
                        Password
                      </label>
                      <Link
                        href="/forgot-password"
                        className="text-xs font-semibold text-[#708078] transition hover:text-[#063f32] hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>

                    <div className="relative">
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
                        className="h-[54px] w-full rounded-2xl border border-[#dfe4dc] bg-[#fbfcf9] px-4 pr-12 text-sm text-[#173e34] outline-none transition placeholder:text-[#a2aaa4] hover:border-[#c8d1c6] focus:border-[#6e9946] focus:bg-white focus:ring-4 focus:ring-[#a8c970]/15 disabled:cursor-not-allowed disabled:bg-[#f4f5f2]"
                      />

                      <button
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword((value) => !value)}
                        disabled={loading}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-xl p-2.5 text-[#7c8780] transition hover:bg-[#edf3e7] hover:text-[#315a45] disabled:opacity-50"
                      >
                        {showPassword ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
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
                              d="M9.9 5.2C10.6 5.1 11.3 5 12 5C17.5 5 21 12 21 12C21 12 19.9 14.2 17.8 16"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                            />
                            <path
                              d="M6.2 6.2C3.9 8 3 12 3 12C3 12 6.5 19 12 19C13.3 19 14.5 18.7 15.5 18.3"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                            />
                          </svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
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

                  {/* Remember */}
                  <label className="flex cursor-pointer items-center gap-3 pt-0.5">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(event) => setRememberMe(event.target.checked)}
                      disabled={loading}
                      className="h-4 w-4 rounded border-[#cfd6cb] accent-[#0a4d3e]"
                    />
                    <span className="text-sm text-[#68736c]">Remember me</span>
                  </label>

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="group flex h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#064b3c] px-5 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(6,75,60,0.2)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#075642] hover:shadow-[0_16px_34px_rgba(6,75,60,0.25)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Signing in...
                      </span>
                    ) : (
                      <>
                        Sign in to dashboard
                        <svg
                          width="17"
                          height="17"
                          viewBox="0 0 24 24"
                          fill="none"
                          className="transition-transform duration-300 group-hover:translate-x-1"
                        >
                          <path
                            d="M5 12H19M13 6L19 12L13 18"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </>
                    )}
                  </button>
                </form>

                {/* Divider */}
                <div className="my-6 flex items-center gap-4">
                  <div className="h-px flex-1 bg-[#e8ebe5]" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a1aaa3]">
                    or
                  </span>
                  <div className="h-px flex-1 bg-[#e8ebe5]" />
                </div>

                {/* Google */}
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="flex h-[54px] w-full items-center justify-center gap-3 rounded-2xl border border-[#dfe4dc] bg-white px-5 text-sm font-semibold text-[#29443b] transition hover:-translate-y-0.5 hover:border-[#cbd4c8] hover:bg-[#fafbf8] hover:shadow-[0_8px_20px_rgba(25,54,42,0.07)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M21.35 12.23c0-.78-.07-1.53-.22-2.25H12v4.26h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.7 2.91-4.2 2.91-7.4Z" />
                    <path fill="#34A853" d="M12 21.9c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.58-1.98.93-3.31.93-2.54 0-4.7-1.72-5.47-4.03H3.29v2.53A9.75 9.75 0 0 0 12 21.9Z" />
                    <path fill="#FBBC05" d="M6.53 13.99A5.86 5.86 0 0 1 6.23 12c0-.69.12-1.36.3-1.99V7.48H3.29A9.75 9.75 0 0 0 2.25 12c0 1.57.38 3.05 1.04 4.52l3.24-2.53Z" />
                    <path fill="#EA4335" d="M12 5.98c1.43 0 2.71.49 3.72 1.45l2.79-2.79C16.84 3.06 14.63 2.1 12 2.1a9.75 9.75 0 0 0-8.71 5.38l3.24 2.53C7.3 7.7 9.46 5.98 12 5.98Z" />
                  </svg>
                  Continue with Google
                </button>

                <p className="mt-6 text-center text-sm text-[#7b847d] sm:hidden">
                  New restaurant?
                  <Link
                    href="/register"
                    className="ml-1 font-semibold text-[#063f32] underline underline-offset-4"
                  >
                    Create account
                  </Link>
                </p>

                <div className="mt-6 flex items-center justify-center gap-2 text-[10px] font-semibold uppercase tracking-[0.13em] text-[#9aa39d]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8ab64f]" />
                  Your data is protected
                </div>
              </div>

              <p className="mx-auto mt-5 max-w-[420px] text-center text-[10px] leading-5 text-[#89938d]">
                By continuing, you agree to the Bombay Desk{" "}
                <Link
                  href="/terms"
                  className="underline underline-offset-2 hover:text-[#315a45]"
                >
                  Terms
                </Link>{" "}
                and{" "}
                <Link
                  href="/privacy"
                  className="underline underline-offset-2 hover:text-[#315a45]"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </div>
        </section>

        {/* Bottom brand line */}
        <div className="relative z-10 hidden items-center justify-between border-t border-[#0b4a3c]/10 pt-4 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#8a958d] sm:flex">
          <span>Bombay Desk · Restaurant OS</span>
          <span>Built for the people behind the counter.</span>
        </div>
      </div>
    </main>
  );
}

function getLoginErrorMessage(
  message: string,
) {
  const normalized =
    message.toLowerCase();

  if (
    normalized.includes(
      "invalid login credentials",
    )
  ) {
    return "Incorrect email or password.";
  }

  if (
    normalized.includes(
      "email not confirmed",
    )
  ) {
    return "Please confirm your email before signing in.";
  }

  if (
    normalized.includes(
      "too many requests",
    ) ||
    normalized.includes(
      "rate limit",
    )
  ) {
    return "Too many login attempts. Please wait a moment and try again.";
  }

  if (
    normalized.includes(
      "network",
    )
  ) {
    return "Network error. Please check your connection and try again.";
  }

  return message;
}